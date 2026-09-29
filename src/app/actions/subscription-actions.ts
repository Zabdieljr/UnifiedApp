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
import { SubscriptionTierId } from '@/types/subscription';
import { getPlanById, getTierLimits } from '@/lib/subscription/plan-helpers';
import { getGatewayHandler } from '@/lib/payments/gateway-router';
import { adminDb } from '@/firebase/admin';
import { revalidatePath } from 'next/cache';
import { requireUser, requireRole } from '@/lib/security/require-auth';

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
            upgradesEnabled: data?.upgradesEnabled ?? true,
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
    idToken: string,
    gateway: PaymentGateway
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    const adminUserId = caller.uid;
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
    idToken: string,
    gateway: PaymentGateway,
    enabled: boolean
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    const adminUserId = caller.uid;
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

/**
 * Toggle subscription upgrades availability (Admin only)
 * When disabled, all upgrade buttons are hidden from users
 */
export async function setUpgradesEnabledAction(
    idToken: string,
    enabled: boolean
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    const adminUserId = caller.uid;
    try {
        const db = adminDb;

        await db.collection('settings').doc('payment-config').update({
            upgradesEnabled: enabled,
            updatedAt: new Date(),
            updatedBy: adminUserId,
        });

        revalidatePath('/subscription');
        revalidatePath('/subscription/checkout');
        revalidatePath('/pricing');
        revalidatePath('/admin/settings');

        return { success: true };
    } catch (error: any) {
        console.error('Failed to toggle upgrades:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// Subscription Actions
// ============================================

/**
 * Ensure a user has a free subscription (seed tier)
 * Creates one if it doesn't exist. Called when user loads subscription page.
 */
export async function ensureFreeSubscriptionAction(
    idToken: string
): Promise<{ success: boolean; existed: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, existed: false, error: caller.error };
    const userId = caller.uid;
    try {
        const db = adminDb;

        // Check if subscription already exists
        const existingDoc = await db.collection('subscriptions').doc(userId).get();
        if (existingDoc.exists) {
            return { success: true, existed: true };
        }

        // Create free subscription
        const now = new Date();
        const periodEnd = new Date();
        periodEnd.setFullYear(periodEnd.getFullYear() + 10); // Free tier never expires

        await db.collection('subscriptions').doc(userId).set({
            userId,
            tierId: 'seed',
            tierName: 'Seed (Free)',
            status: 'active',
            billingCycle: 'monthly',
            amount: 0,
            currency: 'USD',
            currentPeriodStart: now,
            currentPeriodEnd: periodEnd,
            cancelAtPeriodEnd: false,
            gateway: 'none',
            createdAt: now,
            updatedAt: now,
        });

        // Update user document
        await db.collection('users').doc(userId).update({
            subscriptionTier: 'seed',
            subscriptionStatus: 'active',
            updatedAt: now,
        }).catch(() => {
            // User doc might not exist yet, try set instead
            return db.collection('users').doc(userId).set({
                subscriptionTier: 'seed',
                subscriptionStatus: 'active',
                updatedAt: now,
            }, { merge: true });
        });

        revalidatePath('/subscription');

        return { success: true, existed: false };
    } catch (error: any) {
        console.error('Ensure free subscription error:', error);
        return { success: false, existed: false, error: error.message };
    }
}

/**
 * Create a new subscription
 * SECURITY: All subscription creations are logged to the audit trail
 */
export async function createSubscriptionAction(
    payload: CreateSubscriptionPayload
): Promise<SubscriptionResult> {
    const caller = await requireUser(payload.idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    const { logSecurityEvent } = await import('@/lib/security/security-logger');

    try {
        const db = adminDb;
        const config = await getPaymentConfigAction();
        const gateway = config.activeGateway;

        // Get tier info from Firestore (with constant fallback)
        const tier = await getPlanById(payload.tierId);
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
        const existingSubDoc = await db.collection('subscriptions').doc(userId).get();
        if (existingSubDoc.exists) {
            const existingSub = existingSubDoc.data() as SubscriptionRecord;
            // Allow upgrade from 'seed' tier (free tier is considered active but upgradable)
            if (existingSub.status === 'active' && existingSub.tierId !== 'seed') {
                return {
                    success: false,
                    error: 'You already have an active paid subscription. Please manage your plan to change tiers.'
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
            userId: userId,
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
            userId: userId,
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

        await db.collection('subscriptions').doc(userId).set(subscriptionRecord);

        // Update user document with subscription tier
        await db.collection('users').doc(userId).update({
            subscriptionTier: payload.tierId,
            subscriptionStatus: 'active',
            updatedAt: now,
        });

        // Create initial billing invoice record
        await db.collection('users').doc(userId).collection('invoices').add({
            date: now,
            amount: amount,
            status: 'paid',
            plan: tier.name,
            invoiceUrl: '', // To be updated via webhook later if needed
            createdAt: now
        });

        revalidatePath('/subscription');
        revalidatePath('/settings');

        // SECURITY: Log successful subscription creation
        await logSecurityEvent({
            category: 'DATA',
            severity: 'INFO',
            action: 'SUBSCRIPTION_CREATED',
            userId: userId,
            metadata: { tierId: payload.tierId, gateway, amount, billingCycle: payload.billingCycle },
            success: true,
        });

        return {
            success: true,
            subscriptionId: result.subscriptionId
        };
    } catch (error: any) {
        // SECURITY: Log subscription failure
        await logSecurityEvent({
            category: 'DATA',
            severity: 'WARNING',
            action: 'SUBSCRIPTION_FAILED',
            userId: userId,
            metadata: { tierId: payload.tierId, error: error.message },
            success: false,
        });
        console.error('Create subscription error:', error);
        return { success: false, error: error.message || 'Failed to create subscription' };
    }
}

/**
 * Cancel a subscription
 */
export async function cancelSubscriptionAction(
    idToken: string,
    reason?: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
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
    idToken: string
): Promise<SubscriptionRecord | null> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return null;
    const userId = caller.uid;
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
    idToken: string,
    newTierId: SubscriptionTierId
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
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

        // Get new tier pricing from Firestore (with constant fallback)
        const newTier = await getPlanById(newTierId);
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
    idToken: string,
    limit: number = 50
): Promise<SubscriptionRecord[]> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return [];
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
export async function getSubscriptionStatsAction(idToken: string): Promise<{
    totalActive: number;
    totalCanceled: number;
    monthlyRevenue: number;
    avgRevenuePerUser: number;
    churnRate: number;
    byTier: Record<string, number>;
    byGateway: Record<string, number>;
}> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) throw new Error(caller.error);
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

        const totalUsers = totalActive + totalCanceled;
        const avgRevenuePerUser = totalActive > 0 ? monthlyRevenue / totalActive : 0;
        const churnRate = totalUsers > 0 ? (totalCanceled / totalUsers) * 100 : 0;

        return {
            totalActive,
            totalCanceled,
            monthlyRevenue: Math.round(monthlyRevenue), // in cents
            avgRevenuePerUser: Math.round(avgRevenuePerUser), // in cents
            churnRate: Number(churnRate.toFixed(1)),
            byTier,
            byGateway,
        };
    } catch (error) {
        console.error('Get subscription stats error:', error);
        return {
            totalActive: 0,
            totalCanceled: 0,
            monthlyRevenue: 0,
            avgRevenuePerUser: 0,
            churnRate: 0,
            byTier: {},
            byGateway: {},
        };
    }
}

// ============================================
// Usage and Billing History Actions
// ============================================

export interface UserUsage {
    creditsUsed: number;
    creditsLimit: number;
    streamsCreated: number;
    streamsLimit: number;
    coursesAccessed: number;
    coursesLimit: number;
}

/**
 * Get user's usage data for the current billing period
 */
export async function getUserUsageAction(idToken: string): Promise<UserUsage> {
    const caller = await requireUser(idToken);
    if ('error' in caller) throw new Error(caller.error);
    const userId = caller.uid;
    try {
        const db = adminDb;

        const subDoc = await db.collection('subscriptions').doc(userId).get();
        const subscription = subDoc.exists ? subDoc.data() : null;
        const tierId = subscription?.tierId || 'seed';

        const usageDoc = await db.collection('users').doc(userId).collection('usage').doc('current').get();
        const usage = usageDoc.exists ? usageDoc.data() : {};

        // Get tier limits from Firestore (with constant fallback)
        const limits = await getTierLimits(tierId as SubscriptionTierId);

        return {
            creditsUsed: usage?.creditsUsed || 0,
            creditsLimit: limits.credits,
            streamsCreated: usage?.streamsCreated || 0,
            streamsLimit: limits.streams,
            coursesAccessed: usage?.coursesAccessed || 0,
            coursesLimit: limits.courses,
        };
    } catch (error) {
        console.error('Get user usage error:', error);
        return { creditsUsed: 0, creditsLimit: 100, streamsCreated: 0, streamsLimit: 1, coursesAccessed: 0, coursesLimit: 3 };
    }
}

export interface BillingInvoice {
    id: string;
    date: Date;
    amount: number;
    status: 'paid' | 'pending' | 'failed';
    plan: string;
    invoiceUrl?: string;
}

/**
 * Get user's billing history
 */
export async function getBillingHistoryAction(idToken: string, limit: number = 10): Promise<BillingInvoice[]> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return [];
    const userId = caller.uid;
    try {
        const db = adminDb;

        const snapshot = await db
            .collection('users')
            .doc(userId)
            .collection('invoices')
            .orderBy('date', 'desc')
            .limit(limit)
            .get();

        if (snapshot.empty) return [];

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                date: data.date?.toDate() || new Date(),
                amount: data.amount || 0,
                status: data.status || 'paid',
                plan: data.plan || 'Unknown',
                invoiceUrl: data.invoiceUrl,
            };
        });
    } catch (error) {
        console.error('Get billing history error:', error);
        return [];
    }
}

// ============================================
// Billing Cycle and Promo Actions
// ============================================

/**
 * Change subscription billing cycle (monthly <-> yearly)
 */
export async function changeBillingCycleAction(
    idToken: string,
    newCycle: 'monthly' | 'yearly'
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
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

        if (subscription.billingCycle === newCycle) {
            return { success: true }; // No change needed
        }

        // Get tier pricing from Firestore (with constant fallback)
        const tier = await getPlanById(subscription.tierId as SubscriptionTierId);
        if (!tier) {
            return { success: false, error: 'Invalid subscription tier' };
        }

        // Calculate new amount
        const newAmount = newCycle === 'yearly'
            ? (tier.yearlyPrice || tier.monthlyPrice * 10) * 100
            : tier.monthlyPrice * 100;

        // Update with payment gateway
        const handler = await getGatewayHandler(subscription.gateway);
        const pricing = getTierPricing(subscription.tierId);

        if (!pricing) {
            return { success: false, error: 'Pricing not configured' };
        }

        // Get new plan ID based on gateway and cycle
        let newPlanId: string;
        if (subscription.gateway === 'stripe' && pricing.stripe) {
            newPlanId = newCycle === 'yearly'
                ? pricing.stripe.yearlyPriceId
                : pricing.stripe.monthlyPriceId;
        } else if (pricing.nmi) {
            newPlanId = pricing.nmi.planId;
        } else {
            return { success: false, error: 'Gateway pricing not configured' };
        }

        const result = await handler.updateSubscription(
            subscription.gatewaySubscriptionId,
            newPlanId
        );

        if (!result.success) {
            return { success: false, error: result.error };
        }

        // Calculate new period end
        const now = new Date();
        const newPeriodEnd = new Date(now);
        if (newCycle === 'yearly') {
            newPeriodEnd.setFullYear(newPeriodEnd.getFullYear() + 1);
        } else {
            newPeriodEnd.setMonth(newPeriodEnd.getMonth() + 1);
        }

        // Update subscription record
        await db.collection('subscriptions').doc(userId).update({
            billingCycle: newCycle,
            amount: newAmount,
            currentPeriodEnd: newPeriodEnd,
            updatedAt: new Date(),
        });

        revalidatePath('/subscription');

        return { success: true };
    } catch (error: any) {
        console.error('Change billing cycle error:', error);
        return { success: false, error: error.message };
    }
}

export interface PromoCode {
    id: string;
    code: string;
    discountPercent: number;
    discountAmount?: number;
    description: string;
    validUntil: Date;
    maxUses: number;
    currentUses: number;
    applicableTiers: SubscriptionTierId[];
}

/**
 * Validate and apply a promo code
 */
export async function applyPromoCodeAction(
    idToken: string,
    code: string
): Promise<{ success: boolean; error?: string; promo?: PromoCode }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const db = adminDb;
        const upperCode = code.toUpperCase().trim();

        // Find active promo code
        const promoSnapshot = await db
            .collection('promoCodes')
            .where('code', '==', upperCode)
            .limit(1)
            .get();

        if (promoSnapshot.empty) {
            return { success: false, error: 'Invalid promo code' };
        }

        const promoDoc = promoSnapshot.docs[0];
        const promoData = promoDoc.data();

        // Validate promo
        const validUntil = promoData.validUntil?.toDate();
        if (validUntil && validUntil < new Date()) {
            return { success: false, error: 'Promo code has expired' };
        }

        if (promoData.maxUses > 0 && promoData.currentUses >= promoData.maxUses) {
            return { success: false, error: 'Promo code usage limit reached' };
        }

        // Check if user already used this code
        const usageCheck = await db
            .collection('users')
            .doc(userId)
            .collection('usedPromoCodes')
            .doc(promoDoc.id)
            .get();

        if (usageCheck.exists) {
            return { success: false, error: 'You have already used this promo code' };
        }

        const promo: PromoCode = {
            id: promoDoc.id,
            code: promoData.code,
            discountPercent: promoData.discountPercent || 0,
            discountAmount: promoData.discountAmount,
            description: promoData.description || '',
            validUntil: validUntil || new Date(),
            maxUses: promoData.maxUses || -1,
            currentUses: promoData.currentUses || 0,
            applicableTiers: promoData.applicableTiers || [],
        };

        // Record usage
        await db
            .collection('users')
            .doc(userId)
            .collection('usedPromoCodes')
            .doc(promoDoc.id)
            .set({
                codeId: promoDoc.id,
                code: upperCode,
                appliedAt: new Date(),
            });

        // Increment usage count
        await promoDoc.ref.update({
            currentUses: (promoData.currentUses || 0) + 1,
        });

        // Store active promo on user for checkout
        await db.collection('users').doc(userId).update({
            activePromoCode: promo,
            updatedAt: new Date(),
        });

        revalidatePath('/subscription');

        return { success: true, promo };
    } catch (error: any) {
        console.error('Apply promo code error:', error);
        return { success: false, error: error.message };
    }
}

export interface PaymentMethod {
    id: string;
    type: 'card' | 'bank';
    brand: string;
    lastFour: string;
    expiryMonth: number;
    expiryYear: number;
    isDefault: boolean;
}

/**
 * Get user's saved payment methods
 */
export async function getPaymentMethodAction(
    idToken: string
): Promise<PaymentMethod | null> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return null;
    const userId = caller.uid;
    try {
        const db = adminDb;

        // Get subscription to find gateway customer ID
        const subDoc = await db.collection('subscriptions').doc(userId).get();
        if (!subDoc.exists) {
            return null;
        }

        const subscription = subDoc.data() as SubscriptionRecord;

        // Try to get from stored payment methods
        const paymentDoc = await db
            .collection('users')
            .doc(userId)
            .collection('paymentMethods')
            .where('isDefault', '==', true)
            .limit(1)
            .get();

        if (!paymentDoc.empty) {
            const data = paymentDoc.docs[0].data();
            return {
                id: paymentDoc.docs[0].id,
                type: data.type || 'card',
                brand: data.brand || 'Unknown',
                lastFour: data.lastFour || '****',
                expiryMonth: data.expiryMonth || 12,
                expiryYear: data.expiryYear || 2025,
                isDefault: true,
            };
        }

        // Fallback: try to get from gateway
        if (subscription.gatewayCustomerId) {
            const handler = await getGatewayHandler(subscription.gateway);
            // Gateway-specific implementation would go here
            // For now return null if not found locally
        }

        return null;
    } catch (error) {
        console.error('Get payment method error:', error);
        return null;
    }
}

/**
 * Validate a promo code without applying it
 */
export async function validatePromoCodeAction(
    code: string
): Promise<{ valid: boolean; error?: string; discount?: number; description?: string }> {
    try {
        const db = adminDb;
        const upperCode = code.toUpperCase().trim();

        const promoSnapshot = await db
            .collection('promoCodes')
            .where('code', '==', upperCode)
            .limit(1)
            .get();

        if (promoSnapshot.empty) {
            return { valid: false, error: 'Invalid promo code' };
        }

        const promoData = promoSnapshot.docs[0].data();

        const validUntil = promoData.validUntil?.toDate();
        if (validUntil && validUntil < new Date()) {
            return { valid: false, error: 'Promo code has expired' };
        }

        if (promoData.maxUses > 0 && promoData.currentUses >= promoData.maxUses) {
            return { valid: false, error: 'Promo code usage limit reached' };
        }

        return {
            valid: true,
            discount: promoData.discountPercent || 0,
            description: promoData.description || `${promoData.discountPercent}% discount`,
        };
    } catch (error) {
        console.error('Validate promo code error:', error);
        return { valid: false, error: 'Failed to validate code' };
    }
}

// ============================================
// Pause/Resume Subscription Actions
// ============================================

// Pause feature limits per tier
const PAUSE_LIMITS_PER_TIER: Record<SubscriptionTierId, number> = {
    seed: 2,
    sprout: 2,
    bloom: 3,
    harvest: 4,
};

export interface PauseFeatureSettings {
    enabled: boolean;
    updatedAt: Date;
    updatedBy: string;
}

/**
 * Get pause feature settings (admin configurable)
 */
export async function getPauseFeatureSettingsAction(): Promise<PauseFeatureSettings> {
    try {
        const db = adminDb;
        const doc = await db.collection('settings').doc('pause-feature').get();

        if (!doc.exists) {
            // Default: enabled
            return { enabled: true, updatedAt: new Date(), updatedBy: 'system' };
        }

        const data = doc.data();
        return {
            enabled: data?.enabled !== false,
            updatedAt: data?.updatedAt?.toDate() || new Date(),
            updatedBy: data?.updatedBy || 'system',
        };
    } catch (error) {
        console.error('Get pause settings error:', error);
        return { enabled: true, updatedAt: new Date(), updatedBy: 'system' };
    }
}

/**
 * Toggle pause feature (Admin only)
 */
export async function togglePauseFeatureAction(
    idToken: string,
    enabled: boolean
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    const adminUserId = caller.uid;
    try {
        const db = adminDb;

        await db.collection('settings').doc('pause-feature').set({
            enabled,
            updatedAt: new Date(),
            updatedBy: adminUserId,
        });

        revalidatePath('/subscription');
        revalidatePath('/admin/settings');

        return { success: true };
    } catch (error: any) {
        console.error('Toggle pause feature error:', error);
        return { success: false, error: error.message };
    }
}

export interface PauseUsageInfo {
    pausesUsedThisYear: number;
    pausesAllowed: number;
    remainingPauses: number;
    canPause: boolean;
    featureEnabled: boolean;
    lastPauseDate?: Date;
}

/**
 * Get user's pause usage for the year
 */
export async function getPauseUsageAction(idToken: string): Promise<PauseUsageInfo> {
    const caller = await requireUser(idToken);
    if ('error' in caller) throw new Error(caller.error);
    const userId = caller.uid;
    try {
        const db = adminDb;

        // Check if feature is enabled
        const settings = await getPauseFeatureSettingsAction();

        // Get subscription to determine tier
        const subDoc = await db.collection('subscriptions').doc(userId).get();
        const subscription = subDoc.exists ? subDoc.data() as SubscriptionRecord : null;
        const tierId: SubscriptionTierId = subscription?.tierId || 'seed';

        // Get pause usage for current year
        const currentYear = new Date().getFullYear();
        const usageDoc = await db
            .collection('users')
            .doc(userId)
            .collection('pauseHistory')
            .doc(String(currentYear))
            .get();

        const usageData = usageDoc.exists ? usageDoc.data() : null;
        const pausesUsedThisYear = usageData?.count || 0;
        const pausesAllowed = PAUSE_LIMITS_PER_TIER[tierId];
        const remainingPauses = Math.max(0, pausesAllowed - pausesUsedThisYear);

        return {
            pausesUsedThisYear,
            pausesAllowed,
            remainingPauses,
            canPause: settings.enabled && remainingPauses > 0 && subscription?.status === 'active',
            featureEnabled: settings.enabled,
            lastPauseDate: usageData?.lastPauseDate?.toDate(),
        };
    } catch (error) {
        console.error('Get pause usage error:', error);
        return {
            pausesUsedThisYear: 0,
            pausesAllowed: 2,
            remainingPauses: 2,
            canPause: false,
            featureEnabled: true,
        };
    }
}

/**
 * Pause a subscription (temporary hold) with tier-based limits
 */
export async function pauseSubscriptionAction(
    idToken: string,
    pauseUntil?: Date
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const db = adminDb;

        // Check if feature is enabled
        const settings = await getPauseFeatureSettingsAction();
        if (!settings.enabled) {
            return { success: false, error: 'Subscription pausing is currently disabled.' };
        }

        const subDoc = await db.collection('subscriptions').doc(userId).get();
        if (!subDoc.exists) {
            return { success: false, error: 'No subscription found' };
        }

        const subscription = subDoc.data() as SubscriptionRecord;

        if (subscription.status !== 'active') {
            return { success: false, error: 'Only active subscriptions can be paused' };
        }

        // Check pause limit for tier
        const currentYear = new Date().getFullYear();
        const usageRef = db.collection('users').doc(userId).collection('pauseHistory').doc(String(currentYear));
        const usageDoc = await usageRef.get();

        const pausesUsed = usageDoc.exists ? (usageDoc.data()?.count || 0) : 0;
        const pauseLimit = PAUSE_LIMITS_PER_TIER[subscription.tierId] || 2;

        if (pausesUsed >= pauseLimit) {
            return {
                success: false,
                error: `You have used all ${pauseLimit} pauses for this year. Upgrade your plan for more pauses.`
            };
        }

        // Calculate pause end date (default: 30 days)
        const pauseEndDate = pauseUntil || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

        // Update with gateway (if supported)
        const handler = await getGatewayHandler(subscription.gateway);

        try {
            await handler.cancelSubscription(subscription.gatewaySubscriptionId);
        } catch (e) {
            // Gateway may not support pause, continue with local status update
        }

        // Update subscription record
        await db.collection('subscriptions').doc(userId).update({
            status: 'paused',
            pausedAt: new Date(),
            pauseUntil: pauseEndDate,
            updatedAt: new Date(),
        });

        // Track pause usage
        await usageRef.set({
            count: pausesUsed + 1,
            lastPauseDate: new Date(),
            year: currentYear,
            updatedAt: new Date(),
        }, { merge: true });

        revalidatePath('/subscription');

        return { success: true };
    } catch (error: any) {
        console.error('Pause subscription error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Resume a paused subscription
 */
export async function resumeSubscriptionAction(
    idToken: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const db = adminDb;

        const subDoc = await db.collection('subscriptions').doc(userId).get();
        if (!subDoc.exists) {
            return { success: false, error: 'No subscription found' };
        }

        const subscription = subDoc.data() as SubscriptionRecord;

        if (subscription.status !== 'paused') {
            return { success: false, error: 'Subscription is not paused' };
        }
        // Try to resume with gateway if supported
        const handler = await getGatewayHandler(subscription.gateway);

        // Check if gateway supports native resume
        if (handler.resumeSubscription && subscription.gatewaySubscriptionId) {
            try {
                await handler.resumeSubscription(subscription.gatewaySubscriptionId);
            } catch (e) {
                // Fall back to status update only
                console.warn('Gateway resume failed, updating local status only');
            }
        }

        // Calculate new period end
        const now = new Date();
        const newPeriodEnd = new Date(now);
        if (subscription.billingCycle === 'yearly') {
            newPeriodEnd.setFullYear(newPeriodEnd.getFullYear() + 1);
        } else {
            newPeriodEnd.setMonth(newPeriodEnd.getMonth() + 1);
        }

        // Update subscription record
        await db.collection('subscriptions').doc(userId).update({
            status: 'active',
            pausedAt: null,
            pauseUntil: null,
            currentPeriodStart: now,
            currentPeriodEnd: newPeriodEnd,
            updatedAt: new Date(),
        });

        revalidatePath('/subscription');

        return { success: true };
    } catch (error: any) {
        console.error('Resume subscription error:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// Referral System Actions
// ============================================

export interface ReferralStats {
    referralCode: string;
    totalReferrals: number;
    successfulReferrals: number;
    pendingReferrals: number;
    creditsEarned: number;
    rewardsTier: 'bronze' | 'silver' | 'gold';
}

/**
 * Get user's referral statistics
 */
export async function getReferralStatsAction(
    idToken: string
): Promise<ReferralStats | null> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return null;
    const userId = caller.uid;
    try {
        const db = adminDb;

        // Get or create referral code
        const userDoc = await db.collection('users').doc(userId).get();
        if (!userDoc.exists) return null;

        const userData = userDoc.data();
        let referralCode = userData?.referralCode;

        // Generate referral code if doesn't exist
        if (!referralCode) {
            referralCode = generateReferralCode(userId);
            await db.collection('users').doc(userId).update({
                referralCode,
                updatedAt: new Date(),
            });
        }

        // Count referrals
        const referralsSnapshot = await db
            .collection('referrals')
            .where('referrerId', '==', userId)
            .get();

        let successfulReferrals = 0;
        let pendingReferrals = 0;

        referralsSnapshot.docs.forEach(doc => {
            const data = doc.data();
            if (data.status === 'converted') {
                successfulReferrals++;
            } else if (data.status === 'pending') {
                pendingReferrals++;
            }
        });

        // Calculate rewards tier
        let rewardsTier: 'bronze' | 'silver' | 'gold' = 'bronze';
        if (successfulReferrals >= 10) rewardsTier = 'gold';
        else if (successfulReferrals >= 5) rewardsTier = 'silver';

        // Credits earned (10 credits per referral)
        const creditsEarned = successfulReferrals * 10;

        return {
            referralCode,
            totalReferrals: referralsSnapshot.size,
            successfulReferrals,
            pendingReferrals,
            creditsEarned,
            rewardsTier,
        };
    } catch (error) {
        console.error('Get referral stats error:', error);
        return null;
    }
}

/**
 * Generate a unique referral code
 */
function generateReferralCode(userId: string): string {
    const shortId = userId.slice(-6).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `REF-${shortId}-${random}`;
}

/**
 * Track a referral signup
 */
export async function trackReferralAction(
    idToken: string,
    referralCode: string
): Promise<{ success: boolean; error?: string }> {
    // The referred user is always the verified caller
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const newUserId = caller.uid;
    try {
        const db = adminDb;

        // Find referrer by code
        const referrerSnapshot = await db
            .collection('users')
            .where('referralCode', '==', referralCode)
            .limit(1)
            .get();

        if (referrerSnapshot.empty) {
            return { success: false, error: 'Invalid referral code' };
        }

        const referrerId = referrerSnapshot.docs[0].id;

        // Prevent self-referral
        if (referrerId === newUserId) {
            return { success: false, error: 'Cannot refer yourself' };
        }

        // Create referral record
        await db.collection('referrals').add({
            referrerId,
            referredUserId: newUserId,
            referralCode,
            status: 'pending',
            createdAt: new Date(),
        });

        // Store on new user
        await db.collection('users').doc(newUserId).update({
            referredBy: referrerId,
            referralCode: referralCode,
            updatedAt: new Date(),
        });

        return { success: true };
    } catch (error: any) {
        console.error('Track referral error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Convert a referral when user subscribes
 */
export async function convertReferralAction(
    idToken: string,
    userId: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        const db = adminDb;

        // Find pending referral for this user
        const referralSnapshot = await db
            .collection('referrals')
            .where('referredUserId', '==', userId)
            .where('status', '==', 'pending')
            .limit(1)
            .get();

        if (referralSnapshot.empty) {
            return { success: true }; // No referral to convert
        }

        const referralDoc = referralSnapshot.docs[0];
        const referralData = referralDoc.data();

        // Update referral status
        await referralDoc.ref.update({
            status: 'converted',
            convertedAt: new Date(),
        });

        // Award credits to referrer
        const referrerRef = db.collection('users').doc(referralData.referrerId);
        const usageRef = referrerRef.collection('usage').doc('current');

        const usageDoc = await usageRef.get();
        const currentCredits = usageDoc.exists ? (usageDoc.data()?.creditsBonus || 0) : 0;

        await usageRef.set({
            creditsBonus: currentCredits + 10,
            updatedAt: new Date(),
        }, { merge: true });

        return { success: true };
    } catch (error: any) {
        console.error('Convert referral error:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// Promotions Actions (for Studio)
// ============================================

export interface Promotion {
    id: string;
    code: string;
    discount: number;
    type: 'percentage' | 'fixed';
    validUntil: Date;
    usageCount: number;
    maxUses: number;
    isActive: boolean;
    firstTimeOnly?: boolean;
    description?: string;
    applicableTiers?: SubscriptionTierId[];
    createdAt?: Date;
    updatedAt?: Date;
}

/**
 * Get all promotions/promo codes
 */
export async function getPromotionsAction(idToken: string): Promise<Promotion[]> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return [];
    try {
        const db = adminDb;
        const snapshot = await db
            .collection('promoCodes')
            .orderBy('createdAt', 'desc')
            .get();

        if (snapshot.empty) {
            return [];
        }

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                code: data.code || '',
                discount: data.discountPercent || data.discountAmount || 0,
                type: data.discountPercent ? 'percentage' : 'fixed',
                validUntil: data.validUntil?.toDate() || new Date(),
                usageCount: data.currentUses || 0,
                maxUses: data.maxUses || 999,
                isActive: data.isActive !== false,
                firstTimeOnly: data.firstTimeOnly || false,
                description: data.description || '',
                applicableTiers: data.applicableTiers || [],
                createdAt: data.createdAt?.toDate(),
                updatedAt: data.updatedAt?.toDate(),
            };
        });
    } catch (error) {
        console.error('Get promotions error:', error);
        return [];
    }
}

/**
 * Create a new promotion
 */
export async function createPromotionAction(
    idToken: string,
    promo: Omit<Promotion, 'id' | 'usageCount' | 'createdAt' | 'updatedAt'>
): Promise<{ success: boolean; promoId?: string; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        const db = adminDb;

        // Check for duplicate code
        const existing = await db
            .collection('promoCodes')
            .where('code', '==', promo.code.toUpperCase())
            .get();

        if (!existing.empty) {
            return { success: false, error: 'Promo code already exists' };
        }

        const now = new Date();
        const docRef = await db.collection('promoCodes').add({
            code: promo.code.toUpperCase(),
            discountPercent: promo.type === 'percentage' ? promo.discount : null,
            discountAmount: promo.type === 'fixed' ? promo.discount : null,
            description: promo.description || '',
            validUntil: promo.validUntil,
            maxUses: promo.maxUses,
            currentUses: 0,
            applicableTiers: promo.applicableTiers || [],
            isActive: promo.isActive,
            firstTimeOnly: promo.firstTimeOnly || false,
            createdAt: now,
            updatedAt: now,
        });

        revalidatePath('/subscription/studio');
        return { success: true, promoId: docRef.id };
    } catch (error: any) {
        console.error('Create promotion error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Toggle promotion active status
 */
export async function togglePromotionAction(
    idToken: string,
    promoId: string,
    isActive: boolean
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        const db = adminDb;
        await db.collection('promoCodes').doc(promoId).update({
            isActive,
            updatedAt: new Date(),
        });

        revalidatePath('/subscription/studio');
        return { success: true };
    } catch (error: any) {
        console.error('Toggle promotion error:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// Recent Subscribers (for Studio)
// ============================================

export interface RecentSubscriber {
    id: string;
    name: string;
    email: string;
    tier: string;
    date: Date;
}

/**
 * Get recent subscribers for Studio dashboard
 */
export async function getRecentSubscribersAction(idToken: string, limit: number = 10): Promise<RecentSubscriber[]> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return [];
    try {
        const db = adminDb;

        // Get recent subscriptions
        const subsSnapshot = await db
            .collection('subscriptions')
            .orderBy('createdAt', 'desc')
            .limit(limit)
            .get();

        if (subsSnapshot.empty) {
            return [];
        }

        // Get user details for each subscription
        const subscribers: RecentSubscriber[] = [];

        for (const doc of subsSnapshot.docs) {
            const subData = doc.data();
            const userId = subData.userId;

            // Get user info
            const userDoc = await db.collection('users').doc(userId).get();
            const userData = userDoc.exists ? userDoc.data() : null;

            subscribers.push({
                id: doc.id,
                name: userData?.displayName || userData?.name || 'Unknown User',
                email: userData?.email || 'No email',
                tier: subData.tierId || 'Unknown',
                date: subData.createdAt?.toDate() || new Date(),
            });
        }

        return subscribers;
    } catch (error) {
        console.error('Get recent subscribers error:', error);
        return [];
    }
}

// ============================================
// Course Purchase Actions
// ============================================

export interface CoursePurchasePayload {
    idToken: string;
    courseId: string;
    currency?: string;
    promoCode?: string;
    paymentMethodId?: string;
}

/** Purchase details resolved on the server: buyer from the ID token, name/price from `courses/{id}`. */
interface ResolvedCoursePurchase {
    userId: string;
    courseId: string;
    courseName: string;
    price: number;
    currency?: string;
    promoCode?: string;
    paymentMethodId?: string;
}

export interface CoursePurchaseResult {
    success: boolean;
    purchaseId?: string;
    error?: string;
    requiresAction?: boolean;
    clientSecret?: string;
}

/**
 * Purchase a course (one-time payment)
 */
export async function purchaseCourseAction(
    input: CoursePurchasePayload
): Promise<CoursePurchaseResult> {
    const caller = await requireUser(input.idToken);
    if ('error' in caller) return { success: false, error: caller.error };

    try {
        const db = adminDb;

        // SECURITY: never trust a client-sent price or name. Charge what the course costs.
        const courseSnap = await db.collection('courses').doc(input.courseId).get();
        if (!courseSnap.exists) {
            return { success: false, error: 'Course not found' };
        }
        const course = courseSnap.data()!;
        const payload: ResolvedCoursePurchase = {
            userId: caller.uid,
            courseId: input.courseId,
            courseName: course.title || 'Course',
            price: Number(course.price) || 0,
            currency: input.currency,
            promoCode: input.promoCode,
            paymentMethodId: input.paymentMethodId,
        };

        const config = await getPaymentConfigAction();
        const gateway = config.activeGateway;

        // Check if already purchased
        const existingPurchase = await db
            .collection('users')
            .doc(payload.userId)
            .collection('purchases')
            .doc(payload.courseId)
            .get();

        if (existingPurchase.exists) {
            return { success: false, error: 'Course already purchased' };
        }

        let finalPrice = payload.price;
        let appliedPromo: string | null = null;

        // Apply promo code if provided
        if (payload.promoCode) {
            const promoResult = await validatePromoCodeAction(payload.promoCode);
            if (promoResult.valid && promoResult.discount) {
                finalPrice = payload.price * (1 - promoResult.discount / 100);
                appliedPromo = payload.promoCode;
            }
        }

        // If price is 0 (free with promo), skip payment
        if (finalPrice <= 0) {
            const purchaseId = await createCoursePurchaseRecord(db, payload, 0, appliedPromo);
            return { success: true, purchaseId };
        }

        // Process payment through gateway
        const gatewayHandler = await getGatewayHandler(gateway);

        // Convert to cents for payment processing
        const amountInCents = Math.round(finalPrice * 100);

        const paymentResult = await gatewayHandler.chargeOneTime({
            amount: amountInCents,
            currency: payload.currency || 'USD',
            description: `Course purchase: ${payload.courseName}`,
            customerId: payload.userId,
            metadata: {
                courseId: payload.courseId,
                courseName: payload.courseName,
                userId: payload.userId,
                promoCode: appliedPromo,
            },
        });

        if (!paymentResult.success) {
            return {
                success: false,
                error: paymentResult.error || 'Payment failed',
                requiresAction: paymentResult.requiresAction,
                clientSecret: paymentResult.clientSecret,
            };
        }

        // Create purchase record
        const purchaseId = await createCoursePurchaseRecord(
            db,
            payload,
            finalPrice,
            appliedPromo,
            paymentResult.transactionId,
            gateway
        );

        // Create enrollment
        const enrollmentRef = db
            .collection('users')
            .doc(payload.userId)
            .collection('enrollments')
            .doc(payload.courseId);

        await enrollmentRef.set({
            userId: payload.userId,
            courseId: payload.courseId,
            progress: 0,
            completedLessons: [],
            enrolledAt: new Date(),
            lastAccessedAt: new Date(),
            isCompleted: false,
            purchaseId,
        });

        revalidatePath('/academy');
        revalidatePath(`/academy/${payload.courseId}`);

        return { success: true, purchaseId };
    } catch (error: any) {
        console.error('Course purchase error:', error);
        return { success: false, error: error.message || 'Purchase failed' };
    }
}

/**
 * Helper to create purchase record
 */
async function createCoursePurchaseRecord(
    db: FirebaseFirestore.Firestore,
    payload: ResolvedCoursePurchase,
    finalPrice: number,
    promoCode: string | null,
    transactionId?: string,
    gateway?: string
): Promise<string> {
    const now = new Date();
    const purchaseRef = db
        .collection('users')
        .doc(payload.userId)
        .collection('purchases')
        .doc(payload.courseId);

    await purchaseRef.set({
        courseId: payload.courseId,
        courseName: payload.courseName,
        amount: finalPrice,
        originalPrice: payload.price,
        currency: payload.currency || 'USD',
        promoCode,
        transactionId,
        gateway: gateway || 'none',
        status: 'completed',
        purchasedAt: now,
    });

    // Also add to invoices
    await db
        .collection('users')
        .doc(payload.userId)
        .collection('invoices')
        .add({
            type: 'course_purchase',
            courseId: payload.courseId,
            courseName: payload.courseName,
            amount: finalPrice,
            status: 'paid',
            date: now,
            plan: `Course: ${payload.courseName}`,
        });

    return purchaseRef.id;
}

/**
 * Check if user has purchased a course
 */
export async function hasCoursePurchaseAction(
    idToken: string,
    courseId: string
): Promise<boolean> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return false;
    const userId = caller.uid;
    try {
        const db = adminDb;
        const purchaseDoc = await db
            .collection('users')
            .doc(userId)
            .collection('purchases')
            .doc(courseId)
            .get();

        return purchaseDoc.exists;
    } catch (error) {
        console.error('Check course purchase error:', error);
        return false;
    }
}

/**
 * Get user's purchased courses
 */
export async function getUserPurchasesAction(
    idToken: string
): Promise<{ courseId: string; courseName: string; purchasedAt: Date; amount: number }[]> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return [];
    const userId = caller.uid;
    try {
        const db = adminDb;
        const snapshot = await db
            .collection('users')
            .doc(userId)
            .collection('purchases')
            .orderBy('purchasedAt', 'desc')
            .get();

        if (snapshot.empty) return [];

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                courseId: doc.id,
                courseName: data.courseName || 'Unknown Course',
                purchasedAt: data.purchasedAt?.toDate() || new Date(),
                amount: data.amount || 0,
            };
        });
    } catch (error) {
        console.error('Get user purchases error:', error);
        return [];
    }
}

// ============================================
// Advanced Analytics Actions (Real Data)
// ============================================

export interface ConversionFunnelData {
    stage: string;
    count: number;
    percent: number;
}

/**
 * Get real conversion funnel data
 * Tracks: Total Users → Free Tier → Trial → Paid Subscribers
 */
export async function getConversionFunnelAction(idToken: string): Promise<ConversionFunnelData[]> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return [];
    try {
        const db = adminDb;

        // Get total registered users
        const usersSnapshot = await db.collection('users').count().get();
        const totalUsers = usersSnapshot.data().count;

        // Get subscriptions by status and tier
        const subsSnapshot = await db.collection('subscriptions').get();

        let freeUsers = 0;
        let trialUsers = 0;
        let paidUsers = 0;

        subsSnapshot.docs.forEach(doc => {
            const sub = doc.data();
            if (sub.tierId === 'seed' || sub.status === 'free') {
                freeUsers++;
            } else if (sub.status === 'trialing') {
                trialUsers++;
            } else if (sub.status === 'active' && sub.tierId !== 'seed') {
                paidUsers++;
            }
        });

        // Calculate percentages based on total users
        const funnel: ConversionFunnelData[] = [
            {
                stage: 'Total Users',
                count: totalUsers,
                percent: 100
            },
            {
                stage: 'Free Sign-ups',
                count: freeUsers,
                percent: totalUsers > 0 ? Math.round((freeUsers / totalUsers) * 100) : 0
            },
            {
                stage: 'Trial Started',
                count: trialUsers,
                percent: totalUsers > 0 ? Math.round((trialUsers / totalUsers) * 100) : 0
            },
            {
                stage: 'Converted to Paid',
                count: paidUsers,
                percent: totalUsers > 0 ? Math.round((paidUsers / totalUsers) * 100) : 0
            },
        ];

        return funnel;
    } catch (error) {
        console.error('Get conversion funnel error:', error);
        return [
            { stage: 'Total Users', count: 0, percent: 100 },
            { stage: 'Free Sign-ups', count: 0, percent: 0 },
            { stage: 'Trial Started', count: 0, percent: 0 },
            { stage: 'Converted to Paid', count: 0, percent: 0 },
        ];
    }
}

export interface RevenueTrendData {
    period: string;
    revenue: number;
    subscriptions: number;
}

/**
 * Get revenue trends over time
 */
export async function getRevenueTrendAction(
    idToken: string,
    days: number = 30
): Promise<RevenueTrendData[]> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return [];
    try {
        const db = adminDb;
        const now = new Date();
        const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

        // Get billing history for the period
        const billingSnapshot = await db
            .collectionGroup('billing_history')
            .where('date', '>=', startDate)
            .orderBy('date', 'asc')
            .get();

        // Group by week
        const weeklyData: Map<string, { revenue: number; count: number }> = new Map();

        billingSnapshot.docs.forEach(doc => {
            const data = doc.data();
            const date = data.date?.toDate() || new Date();
            const weekStart = new Date(date);
            weekStart.setDate(date.getDate() - date.getDay());
            const weekKey = weekStart.toISOString().split('T')[0];

            const existing = weeklyData.get(weekKey) || { revenue: 0, count: 0 };
            existing.revenue += (data.amount || 0);
            existing.count += 1;
            weeklyData.set(weekKey, existing);
        });

        // Convert to array
        const trends: RevenueTrendData[] = [];
        weeklyData.forEach((value, key) => {
            trends.push({
                period: key,
                revenue: value.revenue,
                subscriptions: value.count,
            });
        });

        return trends.sort((a, b) => a.period.localeCompare(b.period));
    } catch (error) {
        console.error('Get revenue trend error:', error);
        return [];
    }
}

export interface SubscriberGrowthData {
    date: string;
    newSubscribers: number;
    churned: number;
    net: number;
}

/**
 * Get subscriber growth data over time
 */
export async function getSubscriberGrowthAction(
    idToken: string,
    days: number = 30
): Promise<SubscriberGrowthData[]> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return [];
    try {
        const db = adminDb;
        const now = new Date();
        const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

        // Get subscriptions created in period
        const newSubsSnapshot = await db
            .collection('subscriptions')
            .where('createdAt', '>=', startDate)
            .orderBy('createdAt', 'asc')
            .get();

        // Get cancellations in period
        const canceledSnapshot = await db
            .collection('subscriptions')
            .where('canceledAt', '>=', startDate)
            .orderBy('canceledAt', 'asc')
            .get();

        // Group by day
        const dailyData: Map<string, { new: number; churned: number }> = new Map();

        // Initialize all days
        for (let i = 0; i < days; i++) {
            const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
            const dateKey = date.toISOString().split('T')[0];
            dailyData.set(dateKey, { new: 0, churned: 0 });
        }

        // Count new subscribers
        newSubsSnapshot.docs.forEach(doc => {
            const data = doc.data();
            const date = data.createdAt?.toDate();
            if (date) {
                const dateKey = date.toISOString().split('T')[0];
                const existing = dailyData.get(dateKey) || { new: 0, churned: 0 };
                existing.new += 1;
                dailyData.set(dateKey, existing);
            }
        });

        // Count churned subscribers
        canceledSnapshot.docs.forEach(doc => {
            const data = doc.data();
            const date = data.canceledAt?.toDate();
            if (date) {
                const dateKey = date.toISOString().split('T')[0];
                const existing = dailyData.get(dateKey) || { new: 0, churned: 0 };
                existing.churned += 1;
                dailyData.set(dateKey, existing);
            }
        });

        // Convert to array
        const growth: SubscriberGrowthData[] = [];
        dailyData.forEach((value, date) => {
            growth.push({
                date,
                newSubscribers: value.new,
                churned: value.churned,
                net: value.new - value.churned,
            });
        });

        return growth.sort((a, b) => a.date.localeCompare(b.date));
    } catch (error) {
        console.error('Get subscriber growth error:', error);
        return [];
    }
}

export interface TrendComparison {
    current: number;
    previous: number;
    change: number;
    changePercent: string;
    trend: 'up' | 'down' | 'flat';
}

/**
 * Get subscription stats with trend comparison (current vs previous period)
 */
export async function getSubscriptionStatsWithTrendsAction(idToken: string): Promise<{
    activeSubscribers: TrendComparison;
    monthlyRevenue: TrendComparison;
    avgRevenuePerUser: TrendComparison;
    churnRate: TrendComparison;
}> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) throw new Error(caller.error);
    try {
        const db = adminDb;
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

        // Get ALL subscriptions and filter in code for flexibility
        const allSubsSnapshot = await db.collection('subscriptions').get();

        // Get plan prices to calculate revenue
        const plansSnapshot = await db.collection('subscription_plans').get();
        const planPrices: Record<string, { monthly: number; yearly: number }> = {};
        plansSnapshot.docs.forEach(doc => {
            const plan = doc.data();
            planPrices[doc.id] = {
                monthly: plan.monthlyPrice || 0,
                yearly: plan.yearlyPrice || 0,
            };
        });

        let currentActive = 0;
        let currentRevenue = 0;

        console.log('[STATS DEBUG] Total subscriptions found:', allSubsSnapshot.docs.length);
        console.log('[STATS DEBUG] Plan prices:', JSON.stringify(planPrices));

        allSubsSnapshot.docs.forEach((doc, idx) => {
            const sub = doc.data();
            const tierId = sub.tierId || sub.planId || '';
            const status = sub.status || '';

            console.log(`[STATS DEBUG] Sub ${idx}: docId=${doc.id}, tierId=${tierId}, status=${status}, amount=${sub.amount}`);

            // Match EXACT logic from conversion funnel for consistency:
            // Paid = status is 'active' AND tierId is NOT 'seed'
            const isPaid = status === 'active' && tierId !== 'seed' && tierId !== '' && tierId !== 'free';
            console.log(`[STATS DEBUG] Sub ${idx}: isPaid=${isPaid}`);

            if (isPaid) {
                currentActive++;

                // Calculate revenue - use stored amount or lookup from plan
                const billingCycle = sub.billingCycle || 'monthly';
                let monthlyAmount = sub.amount || 0;

                // If no amount, try to get from plan prices
                if (!monthlyAmount && planPrices[tierId]) {
                    monthlyAmount = billingCycle === 'yearly'
                        ? planPrices[tierId].yearly / 12
                        : planPrices[tierId].monthly;
                }

                // Convert to cents if it's in dollars (< 100 means dollars)
                if (monthlyAmount > 0 && monthlyAmount < 100) {
                    monthlyAmount = monthlyAmount * 100;
                }

                currentRevenue += monthlyAmount;
            }
        });

        // Get subscriptions created in last 30 days for growth comparison
        const recentSubsCount = allSubsSnapshot.docs.filter(doc => {
            const createdAt = doc.data().createdAt?.toDate?.();
            return createdAt && createdAt >= thirtyDaysAgo;
        }).length;

        // Estimate previous period based on recent growth
        const previousActive = Math.max(0, currentActive - recentSubsCount);
        const previousRevenue = previousActive > 0 ? (currentRevenue / currentActive) * previousActive : 0;

        const createTrendComparison = (current: number, previous: number): TrendComparison => {
            const change = current - previous;
            const changePercent = previous > 0 ? ((change / previous) * 100).toFixed(1) : '0';
            return {
                current,
                previous,
                change,
                changePercent: `${change >= 0 ? '+' : ''}${changePercent}%`,
                trend: change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
            };
        };

        const currentArpu = currentActive > 0 ? currentRevenue / currentActive : 0;
        const previousArpu = previousActive > 0 ? previousRevenue / previousActive : 0;

        // Get churn data
        const currentChurned = await db
            .collection('subscriptions')
            .where('status', '==', 'canceled')
            .where('canceledAt', '>=', thirtyDaysAgo)
            .count()
            .get();

        const previousChurned = await db
            .collection('subscriptions')
            .where('status', '==', 'canceled')
            .where('canceledAt', '>=', sixtyDaysAgo)
            .where('canceledAt', '<', thirtyDaysAgo)
            .count()
            .get();

        const currentChurnRate = (currentActive + currentChurned.data().count) > 0
            ? (currentChurned.data().count / (currentActive + currentChurned.data().count)) * 100
            : 0;
        const previousChurnRate = (previousActive + previousChurned.data().count) > 0
            ? (previousChurned.data().count / (previousActive + previousChurned.data().count)) * 100
            : 0;

        return {
            activeSubscribers: createTrendComparison(currentActive, previousActive),
            monthlyRevenue: createTrendComparison(Math.round(currentRevenue), Math.round(previousRevenue)),
            avgRevenuePerUser: createTrendComparison(Math.round(currentArpu), Math.round(previousArpu)),
            churnRate: createTrendComparison(
                Number(currentChurnRate.toFixed(1)),
                Number(previousChurnRate.toFixed(1))
            ),
        };
    } catch (error) {
        console.error('Get subscription stats with trends error:', error);
        const emptyTrend: TrendComparison = {
            current: 0,
            previous: 0,
            change: 0,
            changePercent: '+0%',
            trend: 'flat',
        };
        return {
            activeSubscribers: emptyTrend,
            monthlyRevenue: emptyTrend,
            avgRevenuePerUser: emptyTrend,
            churnRate: emptyTrend,
        };
    }
}
