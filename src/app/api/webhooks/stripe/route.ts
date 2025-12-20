/**
 * Stripe Webhook Handler
 * Handles Stripe subscription events
 */

import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { adminDb } from '@/firebase/admin';

// Initialize Stripe Helper
const getStripe = () => {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) return null;
    return new Stripe(key, {
        apiVersion: '2025-12-15.clover',
    });
};

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

// Event handlers
async function handleSubscriptionCreated(subscription: Stripe.Subscription) {
    const userId = subscription.metadata.userId;
    if (!userId) {
        console.error('No userId in subscription metadata');
        return;
    }

    const db = adminDb;
    const now = new Date();

    // Map Stripe price ID to tier ID
    const tierId = mapPriceToTierId(subscription.items.data[0]?.price.id);

    await db.collection('subscriptions').doc(userId).set({
        userId,
        tierId,
        tierName: getTierName(tierId),
        status: subscription.status,
        billingCycle: subscription.items.data[0]?.price.recurring?.interval === 'year' ? 'yearly' : 'monthly',
        gateway: 'stripe',
        gatewayCustomerId: subscription.customer as string,
        gatewaySubscriptionId: subscription.id,
        currentPeriodStart: new Date((subscription as any).current_period_start * 1000),
        currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
        amount: subscription.items.data[0]?.price.unit_amount || 0,
        currency: subscription.currency.toUpperCase(),
        createdAt: now,
        updatedAt: now,
    }, { merge: true });

    // Update user document
    await db.collection('users').doc(userId).update({
        subscriptionTier: tierId,
        subscriptionStatus: subscription.status,
        updatedAt: now,
    });

    console.log(`Subscription created for user ${userId}: ${subscription.id}`);
}

async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
    const userId = subscription.metadata.userId;
    if (!userId) {
        console.error('No userId in subscription metadata');
        return;
    }

    const db = adminDb;
    const now = new Date();

    const tierId = mapPriceToTierId(subscription.items.data[0]?.price.id);

    await db.collection('subscriptions').doc(userId).update({
        tierId,
        tierName: getTierName(tierId),
        status: subscription.status,
        currentPeriodStart: new Date((subscription as any).current_period_start * 1000),
        currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
        amount: subscription.items.data[0]?.price.unit_amount || 0,
        updatedAt: now,
    });

    // Update user document
    await db.collection('users').doc(userId).update({
        subscriptionTier: tierId,
        subscriptionStatus: subscription.status,
        updatedAt: now,
    });

    console.log(`Subscription updated for user ${userId}: ${subscription.id}`);
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
    const userId = subscription.metadata.userId;
    if (!userId) {
        console.error('No userId in subscription metadata');
        return;
    }

    const db = adminDb;
    const now = new Date();

    await db.collection('subscriptions').doc(userId).update({
        status: 'canceled',
        canceledAt: now,
        updatedAt: now,
    });

    // Downgrade user to free tier
    await db.collection('users').doc(userId).update({
        subscriptionTier: 'seed',
        subscriptionStatus: 'canceled',
        updatedAt: now,
    });

    console.log(`Subscription canceled for user ${userId}: ${subscription.id}`);
}

async function handleInvoicePaid(invoice: Stripe.Invoice) {
    if (!(invoice as any).subscription) return;

    const stripe = getStripe();
    if (!stripe) return;

    const db = adminDb;
    const now = new Date();

    // Get subscription to find userId
    const subscription = await stripe.subscriptions.retrieve((invoice as any).subscription as string);
    const userId = subscription.metadata.userId;

    if (!userId) return;

    // Save invoice record
    await db.collection('invoices').doc(invoice.id).set({
        id: invoice.id,
        subscriptionId: (invoice as any).subscription,
        userId,
        amount: invoice.amount_paid,
        currency: invoice.currency.toUpperCase(),
        status: 'paid',
        gateway: 'stripe',
        gatewayInvoiceId: invoice.id,
        paidAt: now,
        createdAt: new Date(invoice.created * 1000),
        pdfUrl: invoice.invoice_pdf,
    });

    console.log(`Invoice paid for user ${userId}: ${invoice.id}`);
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
    if (!(invoice as any).subscription) return;

    const stripe = getStripe();
    if (!stripe) return;

    const db = adminDb;
    const now = new Date();

    const subscription = await stripe.subscriptions.retrieve((invoice as any).subscription as string);
    const userId = subscription.metadata.userId;

    if (!userId) return;

    // Update subscription status
    await db.collection('subscriptions').doc(userId).update({
        status: 'past_due',
        updatedAt: now,
    });

    // Save failed invoice
    await db.collection('invoices').doc(invoice.id).set({
        id: invoice.id,
        subscriptionId: (invoice as any).subscription,
        userId,
        amount: invoice.amount_due,
        currency: invoice.currency.toUpperCase(),
        status: 'failed',
        gateway: 'stripe',
        gatewayInvoiceId: invoice.id,
        createdAt: new Date(invoice.created * 1000),
    });

    console.log(`Invoice payment failed for user ${userId}: ${invoice.id}`);
}

// Helper functions
function mapPriceToTierId(priceId: string | undefined): string {
    // Map Stripe price IDs to tier IDs
    // Update these with your actual Stripe price IDs
    const priceMap: Record<string, string> = {
        'price_sprout_monthly': 'sprout',
        'price_sprout_yearly': 'sprout',
        'price_bloom_monthly': 'bloom',
        'price_bloom_yearly': 'bloom',
        'price_harvest_monthly': 'harvest',
        'price_harvest_yearly': 'harvest',
    };
    return priceMap[priceId || ''] || 'seed';
}

function getTierName(tierId: string): string {
    const names: Record<string, string> = {
        seed: 'Seed',
        sprout: 'Sprout',
        bloom: 'Bloom',
        harvest: 'Harvest',
    };
    return names[tierId] || 'Free';
}

// POST handler
export async function POST(request: NextRequest) {
    const stripe = getStripe();
    if (!stripe || !webhookSecret) {
        console.warn('Stripe not configured (missing key or webhook secret), skipping event processing');
        return NextResponse.json({ status: 'skipped', reason: 'Stripe not configured' });
    }

    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
        return NextResponse.json({ error: 'No signature' }, { status: 400 });
    }

    let event: Stripe.Event;

    try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err: any) {
        console.error('Webhook signature verification failed:', err.message);
        return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    console.log(`Received Stripe event: ${event.type}`);

    try {
        switch (event.type) {
            case 'customer.subscription.created':
                await handleSubscriptionCreated(event.data.object as Stripe.Subscription);
                break;

            case 'customer.subscription.updated':
                await handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
                break;

            case 'customer.subscription.deleted':
                await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
                break;

            case 'invoice.paid':
                await handleInvoicePaid(event.data.object as Stripe.Invoice);
                break;

            case 'invoice.payment_failed':
                await handleInvoicePaymentFailed(event.data.object as Stripe.Invoice);
                break;

            default:
                console.log(`Unhandled event type: ${event.type}`);
        }

        return NextResponse.json({ received: true });
    } catch (error: any) {
        console.error('Error processing webhook:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// GET handler for verification
export async function GET() {
    return NextResponse.json({
        status: 'Stripe webhook endpoint active',
        events: [
            'customer.subscription.created',
            'customer.subscription.updated',
            'customer.subscription.deleted',
            'invoice.paid',
            'invoice.payment_failed',
        ]
    });
}
