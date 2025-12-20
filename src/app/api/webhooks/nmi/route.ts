/**
 * NMI Webhook Handler
 * Handles NMI recurring billing notifications
 * 
 * NMI sends Silent Post / Webhook notifications for recurring transactions.
 * Configure the webhook URL in your NMI merchant portal.
 */

import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/firebase/admin';
import { createHash, createHmac } from 'crypto';

// NMI sends webhooks as form-urlencoded POST requests
export async function POST(request: NextRequest) {
    try {
        const contentType = request.headers.get('content-type') || '';
        let data: Record<string, string>;

        // Parse the request body
        if (contentType.includes('application/x-www-form-urlencoded')) {
            const text = await request.text();
            data = Object.fromEntries(new URLSearchParams(text));
        } else if (contentType.includes('application/json')) {
            data = await request.json();
        } else {
            // Try form-urlencoded as default (NMI typical behavior)
            const text = await request.text();
            data = Object.fromEntries(new URLSearchParams(text));
        }

        console.log('NMI Webhook received:', JSON.stringify(data, null, 2));

        // Validate the webhook (if signature is provided)
        const isValid = validateNMIWebhook(data);
        if (!isValid) {
            console.warn('NMI webhook signature validation failed or not configured');
            // Continue processing - NMI doesn't always send signatures
        }

        // Determine event type from the data
        const eventType = determineEventType(data);
        console.log(`NMI Event Type: ${eventType}`);

        // Route to appropriate handler
        switch (eventType) {
            case 'recurring_payment_success':
                await handleRecurringPaymentSuccess(data);
                break;

            case 'recurring_payment_failed':
                await handleRecurringPaymentFailed(data);
                break;

            case 'subscription_created':
                await handleSubscriptionCreated(data);
                break;

            case 'subscription_canceled':
                await handleSubscriptionCanceled(data);
                break;

            default:
                console.log(`Unhandled NMI event type: ${eventType}`);
        }

        return NextResponse.json({ received: true, eventType });
    } catch (error: any) {
        console.error('NMI webhook error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// Validate NMI webhook signature (if configured)
function validateNMIWebhook(data: Record<string, string>): boolean {
    const webhookSecret = process.env.NMI_WEBHOOK_SECRET;
    if (!webhookSecret) {
        // No secret configured, skip validation
        return true;
    }

    // NMI uses various validation methods depending on configuration
    // This is a common approach using HMAC
    const signature = data['signature'] || data['hash'];
    if (!signature) {
        return true; // No signature provided by NMI
    }

    // Create expected hash
    const orderid = data['orderid'] || '';
    const amount = data['amount'] || '';
    const response = data['response'] || '';
    const expectedHash = createHmac('sha256', webhookSecret)
        .update(`${orderid}|${amount}|${response}`)
        .digest('hex');

    return signature === expectedHash;
}

// Determine event type from NMI data
function determineEventType(data: Record<string, string>): string {
    const response = data['response'] || '';
    const responseCode = data['response_code'] || '';
    const transactionType = data['type'] || data['action'] || '';
    const recurring = data['recurring'] || '';

    // Check for recurring transaction
    if (recurring || transactionType === 'recurring') {
        if (response === '1' || responseCode === '100') {
            return 'recurring_payment_success';
        } else if (response === '2' || response === '3') {
            return 'recurring_payment_failed';
        }
    }

    // Check for subscription events
    if (transactionType === 'add_subscription') {
        return 'subscription_created';
    }
    if (transactionType === 'delete_subscription') {
        return 'subscription_canceled';
    }

    // Default to generic transaction
    if (response === '1') {
        return 'recurring_payment_success';
    } else if (response === '2' || response === '3') {
        return 'recurring_payment_failed';
    }

    return 'unknown';
}

// Handle successful recurring payment
async function handleRecurringPaymentSuccess(data: Record<string, string>) {
    const subscriptionId = data['subscription_id'] || data['original_subscription_id'];
    const transactionId = data['transactionid'] || data['transaction_id'];
    const amount = parseFloat(data['amount'] || '0') * 100; // Convert to cents

    if (!subscriptionId) {
        console.error('No subscription_id in NMI webhook');
        return;
    }

    const db = await adminDb();
    const now = new Date();

    // Find subscription by gateway subscription ID
    const subQuery = await db.collection('subscriptions')
        .where('gatewaySubscriptionId', '==', subscriptionId)
        .where('gateway', '==', 'nmi')
        .limit(1)
        .get();

    if (subQuery.empty) {
        console.error(`No subscription found for NMI subscription_id: ${subscriptionId}`);
        return;
    }

    const subDoc = subQuery.docs[0];
    const subscription = subDoc.data();
    const userId = subscription.userId;

    // Calculate next billing period
    const billingCycle = subscription.billingCycle || 'monthly';
    const nextPeriodEnd = new Date(now);
    if (billingCycle === 'yearly') {
        nextPeriodEnd.setFullYear(nextPeriodEnd.getFullYear() + 1);
    } else {
        nextPeriodEnd.setMonth(nextPeriodEnd.getMonth() + 1);
    }

    // Update subscription
    await subDoc.ref.update({
        status: 'active',
        currentPeriodStart: now,
        currentPeriodEnd: nextPeriodEnd,
        updatedAt: now,
    });

    // Create invoice record
    const invoiceId = `nmi_${transactionId || Date.now()}`;
    await db.collection('invoices').doc(invoiceId).set({
        id: invoiceId,
        subscriptionId: subDoc.id,
        userId,
        amount: Math.round(amount),
        currency: 'USD',
        status: 'paid',
        gateway: 'nmi',
        gatewayInvoiceId: transactionId,
        paidAt: now,
        createdAt: now,
    });

    // Update user
    await db.collection('users').doc(userId).update({
        subscriptionStatus: 'active',
        updatedAt: now,
    });

    console.log(`Recurring payment success for user ${userId}, transaction: ${transactionId}`);
}

// Handle failed recurring payment
async function handleRecurringPaymentFailed(data: Record<string, string>) {
    const subscriptionId = data['subscription_id'] || data['original_subscription_id'];
    const responseText = data['responsetext'] || 'Payment failed';

    if (!subscriptionId) {
        console.error('No subscription_id in NMI webhook');
        return;
    }

    const db = await adminDb();
    const now = new Date();

    // Find subscription
    const subQuery = await db.collection('subscriptions')
        .where('gatewaySubscriptionId', '==', subscriptionId)
        .where('gateway', '==', 'nmi')
        .limit(1)
        .get();

    if (subQuery.empty) {
        console.error(`No subscription found for NMI subscription_id: ${subscriptionId}`);
        return;
    }

    const subDoc = subQuery.docs[0];
    const subscription = subDoc.data();
    const userId = subscription.userId;

    // Update subscription status
    await subDoc.ref.update({
        status: 'past_due',
        updatedAt: now,
    });

    // Update user
    await db.collection('users').doc(userId).update({
        subscriptionStatus: 'past_due',
        updatedAt: now,
    });

    console.log(`Recurring payment failed for user ${userId}: ${responseText}`);
}

// Handle subscription created
async function handleSubscriptionCreated(data: Record<string, string>) {
    // This is typically handled in the initial subscription flow
    // but can be triggered from NMI admin actions
    console.log('Subscription created via NMI:', data['subscription_id']);
}

// Handle subscription canceled
async function handleSubscriptionCanceled(data: Record<string, string>) {
    const subscriptionId = data['subscription_id'];

    if (!subscriptionId) {
        console.error('No subscription_id in NMI webhook');
        return;
    }

    const db = await adminDb();
    const now = new Date();

    // Find subscription
    const subQuery = await db.collection('subscriptions')
        .where('gatewaySubscriptionId', '==', subscriptionId)
        .where('gateway', '==', 'nmi')
        .limit(1)
        .get();

    if (subQuery.empty) {
        console.error(`No subscription found for NMI subscription_id: ${subscriptionId}`);
        return;
    }

    const subDoc = subQuery.docs[0];
    const subscription = subDoc.data();
    const userId = subscription.userId;

    // Update subscription
    await subDoc.ref.update({
        status: 'canceled',
        canceledAt: now,
        updatedAt: now,
    });

    // Downgrade user
    await db.collection('users').doc(userId).update({
        subscriptionTier: 'seed',
        subscriptionStatus: 'canceled',
        updatedAt: now,
    });

    console.log(`Subscription canceled for user ${userId}: ${subscriptionId}`);
}

// GET handler for verification and health check
export async function GET() {
    return NextResponse.json({
        status: 'NMI webhook endpoint active',
        events: [
            'recurring_payment_success',
            'recurring_payment_failed',
            'subscription_created',
            'subscription_canceled',
        ],
        note: 'Configure this URL in your NMI merchant portal under Settings > Silent Post / Webhook'
    });
}
