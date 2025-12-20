'use server';

/**
 * Subscription Server Actions
 * Handles subscription CRUD operations with dual gateway support
 */

import {
    PaymentConfig,
    PaymentGateway,
    SubscriptionRecord,
    CreateSubscriptionPayload,
    SubscriptionResult,
    DEFAULT_PAYMENT_CONFIG,
    getTierPricing,
    BillingCycle,
} from '@/types/payment-config';
import { SubscriptionTierId, SUBSCRIPTION_TIERS } from '@/types/subscription';
import { getGatewayHandler } from '@/lib/payments/gateway-router';
import { adminDb } from '@/firebase/admin';
import { revalidatePath } from 'next/cache';

// ============================================
// Payment Configuration Actions
// ============================================

/**
 * Get the current payment configuration
 */
export async function getPaymentConfigAction(): Promise<PaymentConfig> {
    try {
        const db = adminDb;
        const configDoc = await db.collection('settings').doc('payment-config').get();

        if (!configDoc.exists) {
            // Create default config if doesn't exist
            await db.collection('settings').doc('payment-config').set({
                ...DEFAULT_PAYMENT_CONFIG,
                updatedAt: new Date(),
            });
            return DEFAULT_PAYMENT_CONFIG;
        }

        const data = configDoc.data();
        return {
            activeGateway: data?.activeGateway || 'nmi',
            stripe: data?.stripe || DEFAULT_PAYMENT_CONFIG.stripe,
            nmi: data?.nmi || DEFAULT_PAYMENT_CONFIG.nmi,
            updatedAt: data?.updatedAt?.toDate() || new Date(),
            updatedBy: data?.updatedBy || 'system',
        };
    } catch (error) {
        console.error('Failed to get payment config:', error);
        return DEFAULT_PAYMENT_CONFIG;
    }
}

/**
 * Set the active payment gateway (Admin only)
 */
export async function setActiveGatewayAction(
    gateway: PaymentGateway,
    adminUserId: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const db = adminDb;

        // Verify the gateway is enabled
        const config = await getPaymentConfigAction();
        const gatewayEnabled = gateway === 'stripe'
            ? config.stripe.enabled
            : config.nmi.enabled;

        if (!gatewayEnabled) {
            return {
                success: false,
                error: `${gateway.toUpperCase()} gateway is not enabled. Enable it first.`
            };
        }

        await db.collection('settings').doc('payment-config').update({
            activeGateway: gateway,
            updatedAt: new Date(),
            updatedBy: adminUserId,
        });

        revalidatePath('/subscription/studio');

        return { success: true };
    } catch (error: any) {
        console.error('Failed to set active gateway:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Toggle a gateway's enabled status (Admin only)
 * Only one gateway can be enabled at a time - enabling one disables the other
 */
export async function toggleGatewayAction(
    gateway: PaymentGateway,
    enabled: boolean,
    adminUserId: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const db = adminDb;

        const updateData: Record<string, any> = {
            updatedAt: new Date(),
            updatedBy: adminUserId,
        };

        if (enabled) {
            // When enabling a gateway, disable the other and set this as active
            if (gateway === 'stripe') {
                updateData['stripe.enabled'] = true;
                updateData['nmi.enabled'] = false;
                updateData['activeGateway'] = 'stripe';
            } else {
                updateData['nmi.enabled'] = true;
                updateData['stripe.enabled'] = false;
                updateData['activeGateway'] = 'nmi';
            }
        } else {
            // When disabling a gateway, just disable it
            // Note: Can't disable the active gateway - you must enable another first
            const config = await getPaymentConfigAction();
            if (config.activeGateway === gateway) {
                return {
                    success: false,
                    error: 'Cannot disable the active gateway. Enable the other gateway first.'
                };
            }
            if (gateway === 'stripe') {
                updateData['stripe.enabled'] = false;
            } else {
                updateData['nmi.enabled'] = false;
            }
        }

        await db.collection('settings').doc('payment-config').update(updateData);
        revalidatePath('/subscription/studio');
        revalidatePath('/subscription/studio/settings');

        return { success: true };
    } catch (error: any) {
        console.error('Failed to toggle gateway:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// Subscription Actions
// ============================================

/**
 * Create a new subscription
 */
export async function createSubscriptionAction(
    payload: CreateSubscriptionPayload
): Promise<SubscriptionResult> {
    try {
        const db = adminDb;
        const config = await getPaymentConfigAction();
        const gateway = config.activeGateway;

        // Get tier info
        const tier = SUBSCRIPTION_TIERS.find(t => t.id === payload.tierId);
        if (!tier) {
            return { success: false, error: 'Invalid subscription tier' };
        }

        // Get pricing for the gateway
        const pricing = getTierPricing(payload.tierId);
        if (!pricing) {
            return { success: false, error: 'Pricing not configured for this tier' };
        }

        // Determine plan ID and amount based on gateway
        let planId: string;
        let amount: number;

        if (gateway === 'stripe') {
            if (!pricing.stripe) {
                return { success: false, error: 'Stripe pricing not configured for this tier' };
            }
            planId = payload.billingCycle === 'yearly'
                ? pricing.stripe.yearlyPriceId
                : pricing.stripe.monthlyPriceId;
            amount = payload.billingCycle === 'yearly'
                ? (tier.yearlyPrice || tier.monthlyPrice * 10) * 100
                : tier.monthlyPrice * 100;
        } else {
            if (!pricing.nmi) {
                return { success: false, error: 'NMI pricing not configured for this tier' };
            }
            planId = pricing.nmi.planId;
            amount = payload.billingCycle === 'yearly'
                ? pricing.nmi.yearlyAmount
                : pricing.nmi.monthlyAmount;
        }

        // Check if user already has an active subscription
        const existingSubDoc = await db.collection('subscriptions').doc(payload.userId).get();
        if (existingSubDoc.exists) {
            const existingSub = existingSubDoc.data() as SubscriptionRecord;
            if (existingSub.status === 'active') {
                return {
                    success: false,
                    error: 'You already have an active subscription. Please cancel it first or upgrade.'
                };
            }
        }

        // Get the appropriate gateway handler
        const handler = await getGatewayHandler(gateway);

        // Create subscription with gateway
        const result = await handler.createSubscription({
            paymentToken: payload.paymentToken,
            planId,
            amount,
            userId: payload.userId,
            userEmail: payload.userEmail,
        });

        if (!result.success) {
            return { success: false, error: result.error };
        }

        // If requires 3D Secure action
        if (result.requiresAction) {
            return {
                success: true,
                requiresAction: true,
                clientSecret: result.clientSecret,
            };
        }

        // Calculate billing period
        const now = new Date();
        const periodEnd = new Date(now);
        if (payload.billingCycle === 'yearly') {
            periodEnd.setFullYear(periodEnd.getFullYear() + 1);
        } else {
            periodEnd.setMonth(periodEnd.getMonth() + 1);
        }

        // Save subscription record to Firestore
        const subscriptionRecord: SubscriptionRecord = {
            userId: payload.userId,
            userEmail: payload.userEmail,
            tierId: payload.tierId,
            tierName: tier.name,
            status: 'active',
            billingCycle: payload.billingCycle,
            gateway,
            gatewayCustomerId: result.customerId || '',
            gatewaySubscriptionId: result.subscriptionId || '',
            currentPeriodStart: now,
            currentPeriodEnd: periodEnd,
            amount,
            currency: 'USD',
            createdAt: now,
            updatedAt: now,
        };

        await db.collection('subscriptions').doc(payload.userId).set(subscriptionRecord);

        // Update user document with subscription tier
        await db.collection('users').doc(payload.userId).update({
            subscriptionTier: payload.tierId,
            subscriptionStatus: 'active',
            updatedAt: now,
        });

        revalidatePath('/subscription');
        revalidatePath('/settings');

        return {
            success: true,
            subscriptionId: result.subscriptionId
        };
    } catch (error: any) {
        console.error('Create subscription error:', error);
        return { success: false, error: error.message || 'Failed to create subscription' };
    }
}

/**
 * Cancel a subscription
 */
export async function cancelSubscriptionAction(
    userId: string,
    reason?: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const db = adminDb;

        // Get current subscription
        const subDoc = await db.collection('subscriptions').doc(userId).get();
        if (!subDoc.exists) {
            return { success: false, error: 'No subscription found' };
        }

        const subscription = subDoc.data() as SubscriptionRecord;

        if (subscription.status !== 'active') {
            return { success: false, error: 'Subscription is not active' };
        }

        // Cancel with gateway
        const handler = await getGatewayHandler(subscription.gateway);
        const result = await handler.cancelSubscription(subscription.gatewaySubscriptionId);

        if (!result.success) {
            return { success: false, error: result.error };
        }

        // Update subscription record
        await db.collection('subscriptions').doc(userId).update({
            status: 'canceled',
            canceledAt: new Date(),
            cancelReason: reason || 'User requested cancellation',
            updatedAt: new Date(),
        });

        // Note: Don't downgrade user tier immediately
        // They keep access until currentPeriodEnd
        // A scheduled function should handle this

        revalidatePath('/subscription');
        revalidatePath('/settings');

        return { success: true };
    } catch (error: any) {
        console.error('Cancel subscription error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Get user's current subscription
 */
export async function getSubscriptionAction(
    userId: string
): Promise<SubscriptionRecord | null> {
    try {
        const db = adminDb;
        const subDoc = await db.collection('subscriptions').doc(userId).get();

        if (!subDoc.exists) {
            return null;
        }

        const data = subDoc.data();
        return {
            ...data,
            currentPeriodStart: data?.currentPeriodStart?.toDate(),
            currentPeriodEnd: data?.currentPeriodEnd?.toDate(),
            createdAt: data?.createdAt?.toDate(),
            updatedAt: data?.updatedAt?.toDate(),
            canceledAt: data?.canceledAt?.toDate(),
        } as SubscriptionRecord;
    } catch (error) {
        console.error('Get subscription error:', error);
        return null;
    }
}

/**
 * Upgrade or downgrade subscription
 */
export async function changeSubscriptionTierAction(
    userId: string,
    newTierId: SubscriptionTierId
): Promise<{ success: boolean; error?: string }> {
    try {
        const db = adminDb;

        // Get current subscription
        const subDoc = await db.collection('subscriptions').doc(userId).get();
        if (!subDoc.exists) {
            return { success: false, error: 'No subscription found' };
        }

        const subscription = subDoc.data() as SubscriptionRecord;

        if (subscription.status !== 'active') {
            return { success: false, error: 'Subscription is not active' };
        }

        // Get new tier pricing
        const newTier = SUBSCRIPTION_TIERS.find(t => t.id === newTierId);
        const pricing = getTierPricing(newTierId);

        if (!newTier || !pricing) {
            return { success: false, error: 'Invalid tier' };
        }

        // Get plan ID for the gateway
        let newPlanId: string;
        if (subscription.gateway === 'stripe') {
            if (!pricing.stripe) {
                return { success: false, error: 'Stripe pricing not configured' };
            }
            newPlanId = subscription.billingCycle === 'yearly'
                ? pricing.stripe.yearlyPriceId
                : pricing.stripe.monthlyPriceId;
        } else {
            if (!pricing.nmi) {
                return { success: false, error: 'NMI pricing not configured' };
            }
            newPlanId = pricing.nmi.planId;
        }

        // Update with gateway
        const handler = await getGatewayHandler(subscription.gateway);
        const result = await handler.updateSubscription(
            subscription.gatewaySubscriptionId,
            newPlanId
        );

        if (!result.success) {
            return { success: false, error: result.error };
        }

        // Update Firestore
        await db.collection('subscriptions').doc(userId).update({
            tierId: newTierId,
            tierName: newTier.name,
            amount: subscription.billingCycle === 'yearly'
                ? (newTier.yearlyPrice || newTier.monthlyPrice * 10) * 100
                : newTier.monthlyPrice * 100,
            updatedAt: new Date(),
        });

        // Update user document
        await db.collection('users').doc(userId).update({
            subscriptionTier: newTierId,
            updatedAt: new Date(),
        });

        revalidatePath('/subscription');
        revalidatePath('/settings');

        return { success: true };
    } catch (error: any) {
        console.error('Change subscription tier error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Get all subscriptions (Admin)
 */
export async function getAllSubscriptionsAction(
    limit: number = 50
): Promise<SubscriptionRecord[]> {
    try {
        const db = adminDb;
        const snapshot = await db
            .collection('subscriptions')
            .orderBy('createdAt', 'desc')
            .limit(limit)
            .get();

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                ...data,
                currentPeriodStart: data.currentPeriodStart?.toDate(),
                currentPeriodEnd: data.currentPeriodEnd?.toDate(),
                createdAt: data.createdAt?.toDate(),
                updatedAt: data.updatedAt?.toDate(),
                canceledAt: data.canceledAt?.toDate(),
            } as SubscriptionRecord;
        });
    } catch (error) {
        console.error('Get all subscriptions error:', error);
        return [];
    }
}

/**
 * Get subscription statistics (Admin)
 */
export async function getSubscriptionStatsAction(): Promise<{
    totalActive: number;
    totalCanceled: number;
    monthlyRevenue: number;
    byTier: Record<string, number>;
    byGateway: Record<string, number>;
}> {
    try {
        const db = adminDb;
        const snapshot = await db.collection('subscriptions').get();

        let totalActive = 0;
        let totalCanceled = 0;
        let monthlyRevenue = 0;
        const byTier: Record<string, number> = {};
        const byGateway: Record<string, number> = {};

        snapshot.docs.forEach(doc => {
            const sub = doc.data() as SubscriptionRecord;

            if (sub.status === 'active') {
                totalActive++;

                // Calculate monthly equivalent revenue
                const monthlyAmount = sub.billingCycle === 'yearly'
                    ? sub.amount / 12
                    : sub.amount;
                monthlyRevenue += monthlyAmount;

                // Count by tier
                byTier[sub.tierId] = (byTier[sub.tierId] || 0) + 1;

                // Count by gateway
                byGateway[sub.gateway] = (byGateway[sub.gateway] || 0) + 1;
            } else if (sub.status === 'canceled') {
                totalCanceled++;
            }
        });

        return {
            totalActive,
            totalCanceled,
            monthlyRevenue: Math.round(monthlyRevenue), // in cents
            byTier,
            byGateway,
        };
    } catch (error) {
        console.error('Get subscription stats error:', error);
        return {
            totalActive: 0,
            totalCanceled: 0,
            monthlyRevenue: 0,
            byTier: {},
            byGateway: {},
        };
    }
}
