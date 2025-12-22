/**
 * Stripe Payment Gateway Handler
 * Handles Stripe subscriptions and customer management
 */

import Stripe from 'stripe';
import { GatewayHandler } from './gateway-router';

// Initialize Stripe (only on server-side)
let stripe: Stripe | null = null;

function getStripe(): Stripe {
    if (!stripe) {
        const secretKey = process.env.STRIPE_SECRET_KEY;
        if (!secretKey) {
            throw new Error('STRIPE_SECRET_KEY not configured');
        }
        stripe = new Stripe(secretKey, {
            apiVersion: '2025-12-15.clover', // Use latest or compatible version
            typescript: true,
        });
    }
    return stripe;
}

export class StripeHandler implements GatewayHandler {
    name = 'stripe' as const;

    /**
     * Create a new subscription
     */
    async createSubscription(params: {
        customerId?: string;
        paymentToken: string; // This is the Stripe Payment Method ID
        planId: string; // This is the Stripe Price ID
        amount: number;
        userId: string;
        userEmail: string;
    }): Promise<{
        success: boolean;
        subscriptionId?: string;
        customerId?: string;
        error?: string;
        requiresAction?: boolean;
        clientSecret?: string;
    }> {
        try {
            const stripe = getStripe();

            // Step 1: Create or get customer
            let customerId = params.customerId;
            if (!customerId) {
                const customer = await stripe.customers.create({
                    email: params.userEmail,
                    metadata: {
                        userId: params.userId,
                    },
                });
                customerId = customer.id;
            }

            // Step 2: Attach payment method to customer
            await stripe.paymentMethods.attach(params.paymentToken, {
                customer: customerId,
            });

            // Step 3: Set as default payment method
            await stripe.customers.update(customerId, {
                invoice_settings: {
                    default_payment_method: params.paymentToken,
                },
            });

            // Step 4: Create the subscription
            // Verify price exists, create if missing (for test mode compatibility)
            let finalPriceId = params.planId;
            try {
                await stripe.prices.retrieve(finalPriceId);
            } catch (err: any) {
                if (err.code === 'resource_missing') {
                    console.log(`Price ${finalPriceId} missing, creating it...`);
                    // Infer interval from ID or default to month
                    const interval = finalPriceId.includes('yearly') ? 'year' : 'month';

                    // Create product placeholder
                    const product = await stripe.products.create({
                        name: 'Unified App Subscription (' + interval + ')',
                    });

                    // Create price
                    const price = await stripe.prices.create({
                        product: product.id,
                        unit_amount: Math.round(params.amount * 100), // Amount is in dollars, convert to cents
                        currency: 'usd',
                        recurring: { interval: interval as any },
                    });
                    finalPriceId = price.id;
                } else {
                    throw err;
                }
            }

            const subscription = await stripe.subscriptions.create({
                customer: customerId,
                items: [{ price: finalPriceId }],
                default_payment_method: params.paymentToken, // Explicitly set PM
                payment_behavior: 'default_incomplete',
                payment_settings: {
                    save_default_payment_method: 'on_subscription',
                },
                expand: ['latest_invoice.payment_intent'],
                metadata: {
                    userId: params.userId,
                },
            });

            // Ensure we have the full invoice and payment intent
            let invoice = subscription.latest_invoice as Stripe.Invoice;
            let paymentIntent = (invoice as any)?.payment_intent as Stripe.PaymentIntent | string | undefined;

            // If invoice is open, force pay it
            if (invoice?.status === 'open') {
                console.log('Invoice is open, attempting to force pay...', invoice.id);
                try {
                    invoice = await stripe.invoices.pay(typeof invoice === 'string' ? invoice : invoice.id, {
                        payment_method: params.paymentToken,
                        expand: ['payment_intent']
                    });
                    paymentIntent = (invoice as any)?.payment_intent;
                } catch (payErr: any) {
                    console.error('Force pay failed:', payErr);
                }
            }

            // Re-fetch fallback if still missing explicit objects
            if (typeof invoice === 'string' || typeof paymentIntent === 'string' || !paymentIntent) {
                const invoiceId = typeof invoice === 'string' ? invoice : invoice.id;
                console.log('Re-fetching invoice to ensure expansion:', invoiceId);

                invoice = await stripe.invoices.retrieve(invoiceId, {
                    expand: ['payment_intent']
                });
                paymentIntent = (invoice as any).payment_intent as Stripe.PaymentIntent;
            }

            console.log('Stripe Create Subscription Result (Final):', {
                subId: subscription.id,
                status: subscription.status,
                invoiceStatus: invoice?.status,
                paymentIntentId: typeof paymentIntent === 'object' ? paymentIntent?.id : paymentIntent,
                paymentIntentStatus: typeof paymentIntent === 'object' ? paymentIntent?.status : 'string/undefined'
            });

            if (typeof paymentIntent === 'object' && paymentIntent?.status === 'requires_action') {
                return {
                    success: true,
                    subscriptionId: subscription.id,
                    customerId,
                    requiresAction: true,
                    clientSecret: paymentIntent.client_secret!,
                };
            }

            // Handle cases where payment succeeded but status is explicitly 'incomplete' (race condition or eventual consistency)
            // Or if invoice is paid (regardless of PI status check)
            if ((subscription.status === 'incomplete' && typeof paymentIntent === 'object' && paymentIntent?.status === 'succeeded') ||
                invoice?.status === 'paid') {
                return {
                    success: true,
                    subscriptionId: subscription.id,
                    customerId,
                };
            }

            if (subscription.status === 'active' || subscription.status === 'trialing') {
                return {
                    success: true,
                    subscriptionId: subscription.id,
                    customerId,
                };
            }

            // If we're here, payment likely failed or requires a new method
            const failureReason = (paymentIntent && typeof paymentIntent === 'object' ? paymentIntent.last_payment_error?.message : null) ||
                (paymentIntent && typeof paymentIntent === 'object' ? paymentIntent.status : null) ||
                invoice?.status ||
                'unknown_error (PI missing)';

            return {
                success: false,
                error: `Subscription incomplete. Status: ${subscription.status}, Payment: ${failureReason}`,
            };
        } catch (error: any) {
            console.error('Stripe createSubscription error:', error);
            return {
                success: false,
                error: error.message || 'Subscription creation failed'
            };
        }
    }

    /**
     * Cancel a subscription
     */
    async cancelSubscription(subscriptionId: string): Promise<{
        success: boolean;
        error?: string;
    }> {
        try {
            const stripe = getStripe();

            // Cancel at period end (user keeps access until end of billing period)
            await stripe.subscriptions.update(subscriptionId, {
                cancel_at_period_end: true,
            });

            return { success: true };
        } catch (error: any) {
            console.error('Stripe cancelSubscription error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Immediately cancel a subscription
     */
    async cancelSubscriptionImmediately(subscriptionId: string): Promise<{
        success: boolean;
        error?: string;
    }> {
        try {
            const stripe = getStripe();
            await stripe.subscriptions.cancel(subscriptionId);
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Update subscription (change plan)
     */
    async updateSubscription(subscriptionId: string, newPriceId: string): Promise<{
        success: boolean;
        error?: string;
    }> {
        try {
            const stripe = getStripe();

            // Get current subscription
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);

            // Update the subscription item with new price
            await stripe.subscriptions.update(subscriptionId, {
                items: [{
                    id: subscription.items.data[0].id,
                    price: newPriceId,
                }],
                proration_behavior: 'create_prorations',
            });

            return { success: true };
        } catch (error: any) {
            console.error('Stripe updateSubscription error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get subscription details
     */
    async getSubscription(subscriptionId: string): Promise<{
        status: string;
        currentPeriodEnd: Date;
        cancelAtPeriodEnd: boolean;
    } | null> {
        try {
            const stripe = getStripe();
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);

            return {
                status: subscription.status,
                currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
                cancelAtPeriodEnd: subscription.cancel_at_period_end,
            };
        } catch (error: any) {
            console.error('Stripe getSubscription error:', error);
            return null;
        }
    }

    /**
     * Pause a subscription (pause collection)
     */
    async pauseSubscription(subscriptionId: string): Promise<{
        success: boolean;
        error?: string;
    }> {
        try {
            const stripe = getStripe();
            await stripe.subscriptions.update(subscriptionId, {
                pause_collection: {
                    behavior: 'mark_uncollectible',
                },
            });
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Resume a paused subscription
     */
    async resumeSubscription(subscriptionId: string): Promise<{
        success: boolean;
        error?: string;
    }> {
        try {
            const stripe = getStripe();
            await stripe.subscriptions.update(subscriptionId, {
                pause_collection: null as any,
            });
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Get customer's payment methods
     */
    async getPaymentMethods(customerId: string): Promise<{
        id: string;
        brand: string;
        last4: string;
        expMonth: number;
        expYear: number;
        type: string;
    }[]> {
        try {
            const stripe = getStripe();
            const paymentMethods = await stripe.paymentMethods.list({
                customer: customerId,
                type: 'card',
            });

            return paymentMethods.data.map(pm => ({
                id: pm.id,
                brand: pm.card?.brand || 'unknown',
                last4: pm.card?.last4 || '****',
                expMonth: pm.card?.exp_month || 0,
                expYear: pm.card?.exp_year || 0,
                type: 'card',
            }));
        } catch (error) {
            return [];
        }
    }

    /**
     * Create a customer portal session (for self-service billing management)
     */
    async createPortalSession(customerId: string, returnUrl: string): Promise<{
        url: string;
    } | null> {
        try {
            const stripe = getStripe();
            const session = await stripe.billingPortal.sessions.create({
                customer: customerId,
                return_url: returnUrl,
            });
            return { url: session.url };
        } catch (error) {
            console.error('Failed to create portal session:', error);
            return null;
        }
    }

    /**
     * Process a one-time payment (for course purchases)
     */
    async chargeOneTime(params: {
        amount: number;
        currency: string;
        description: string;
        customerId: string;
        paymentToken?: string;
        metadata?: Record<string, any>;
    }): Promise<{
        success: boolean;
        transactionId?: string;
        error?: string;
        requiresAction?: boolean;
        clientSecret?: string;
    }> {
        try {
            const stripe = getStripe();

            // Create a payment intent
            // Create a payment intent
            const paymentIntent = await stripe.paymentIntents.create({
                amount: params.amount,
                currency: params.currency.toLowerCase(),
                description: params.description,
                metadata: params.metadata || {},
                customer: params.customerId || undefined, // Add customer ID (handle empty string)
                // If we have a payment token (saved card), use it
                ...(params.paymentToken && {
                    payment_method: params.paymentToken,
                    confirm: true,
                    return_url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
                }),
            });

            // Check if action is required
            if (paymentIntent.status === 'requires_action' || paymentIntent.status === 'requires_payment_method') {
                return {
                    success: false,
                    requiresAction: true,
                    clientSecret: paymentIntent.client_secret!,
                };
            }

            if (paymentIntent.status === 'succeeded') {
                return {
                    success: true,
                    transactionId: paymentIntent.id,
                };
            }

            return {
                success: false,
                error: `Payment status: ${paymentIntent.status}`,
            };
        } catch (error: any) {
            console.error('Stripe chargeOneTime error:', error);
            return {
                success: false,
                error: error.message || 'Payment failed',
            };
        }
    }
}

/**
 * Create a Stripe checkout session for subscription
 * Alternative to embedded payment form
 */
export async function createCheckoutSession(params: {
    priceId: string;
    userId: string;
    userEmail: string;
    successUrl: string;
    cancelUrl: string;
}): Promise<{ sessionId: string; url: string } | null> {
    try {
        const stripe = getStripe();

        const session = await stripe.checkout.sessions.create({
            mode: 'subscription',
            payment_method_types: ['card'],
            line_items: [{ price: params.priceId, quantity: 1 }],
            success_url: params.successUrl,
            cancel_url: params.cancelUrl,
            customer_email: params.userEmail,
            metadata: {
                userId: params.userId,
            },
            subscription_data: {
                metadata: {
                    userId: params.userId,
                },
            },
        });

        return {
            sessionId: session.id,
            url: session.url!
        };
    } catch (error) {
        console.error('Failed to create checkout session:', error);
        return null;
    }
}
