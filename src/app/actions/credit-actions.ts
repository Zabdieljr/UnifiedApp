'use server';

import { adminDb } from '@/firebase/admin';
import { CreditWallet, CreditTransaction, ConsultationStats, PaymentMethod, CreditPackage, CREDIT_PACKAGES } from '@/types/credits';
import { FieldValue } from 'firebase-admin/firestore';
import { requireUser } from '@/lib/security/require-auth';

// ============================================
// Wallet Actions
// ============================================

export async function getWalletAction(idToken: string): Promise<CreditWallet | null> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return null;
    const userId = caller.uid;
    if (!userId) return null;

    try {
        const docRef = adminDb.doc(`users/${userId}/wallet/default`);
        const snapshot = await docRef.get();

        if (snapshot.exists) {
            const data = snapshot.data() as any;
            return {
                ...data,
                expiringDate: data.expiringDate?.toDate(),
                lastTopUp: data.lastTopUp?.toDate(),
                createdAt: data.createdAt?.toDate(),
                updatedAt: data.updatedAt?.toDate(),
            } as CreditWallet;
        }

        // Return default empty wallet if none exists
        return {
            userId,
            balance: 0,
            lifetimeEarned: 0,
            lifetimeSpent: 0,
            bonusCredits: 0,
            expiringCredits: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
        };
    } catch (error) {
        console.error('[getWalletAction] Error:', error);
        return null; // Handle error gracefully
    }
}

export async function getTransactionsAction(idToken: string): Promise<CreditTransaction[]> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return [];
    const userId = caller.uid;
    if (!userId) return [];

    try {
        const snapshot = await adminDb
            .collection(`users/${userId}/credit_transactions`)
            .orderBy('createdAt', 'desc')
            .limit(50)
            .get();

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt?.toDate(),
            } as CreditTransaction;
        });
    } catch (error) {
        console.error('[getTransactionsAction] Error:', error);
        return [];
    }
}

export async function getConsultationStatsAction(idToken: string): Promise<ConsultationStats | null> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return null;
    const userId = caller.uid;
    if (!userId) return null;

    try {
        // In a real app, this might be aggregated from a 'consultations' collection query
        // For now, we'll store stats in a summary document or calculate on fly
        // Let's assume a summary doc for performance
        const docRef = adminDb.doc(`users/${userId}/stats/consultations`);
        const snapshot = await docRef.get();

        if (snapshot.exists) {
            const data = snapshot.data() as any;
            // Process dates in achievements if necessary
            return data as ConsultationStats;
        }

        return {
            totalConsultations: 0,
            totalMinutes: 0,
            thisMonthConsultations: 0,
            averageRating: 0,
            topConsultants: [],
            streak: 0,
            achievements: [],
        };
    } catch (error) {
        console.error('[getConsultationStatsAction] Error:', error);
        return null;
    }
}

/**
 * Helper to get gateway customer ID from subscription/user record
 */
async function getGatewayCustomerId(userId: string): Promise<string | undefined> {
    try {
        // Check subscription first
        const subDoc = await adminDb.collection('subscriptions').doc(userId).get();
        if (subDoc.exists) {
            return subDoc.data()?.gatewayCustomerId;
        }

        // Check user document as fallback (if we store it there in future)
        const userDoc = await adminDb.collection('users').doc(userId).get();
        return userDoc.data()?.stripeCustomerId || userDoc.data()?.gatewayCustomerId;
    } catch (error) {
        console.error('Error fetching gateway customer ID:', error);
        return undefined;
    }
}

export async function getPaymentMethodsAction(idToken: string): Promise<PaymentMethod[]> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return [];
    const userId = caller.uid;
    if (!userId) return [];

    try {
        const customerId = await getGatewayCustomerId(userId);
        if (!customerId) return [];

        // Import gateway router dynamically
        const { getGatewayHandler } = await import('@/lib/payments/gateway-router');
        const { getPaymentConfigAction } = await import('@/app/actions/subscription-actions');

        const config = await getPaymentConfigAction();
        const gateway = await getGatewayHandler(config.activeGateway);

        const methods = await gateway.getPaymentMethods(customerId);

        // Map to internal PaymentMethod type
        return methods.map(m => ({
            id: m.id,
            type: 'card',
            brand: m.brand,
            last4: m.last4,
            expiryMonth: m.expMonth,
            expiryYear: m.expYear,
            isDefault: m.isDefault || false
        }));

    } catch (error) {
        console.error('[getPaymentMethodsAction] Error:', error);
        return [];
    }
}

// ============================================
// Credit Purchase Actions
// ============================================



export interface PurchaseCreditsPayload {
    /** Firebase ID token of the buyer. The user id and gateway customer are derived server-side. */
    idToken: string;
    packageId: string;
    paymentToken?: string; // For new card payments, or a saved payment method id
}

export interface PurchaseCreditsResult {
    success: boolean;
    newBalance?: number;
    transactionId?: string;
    error?: string;
    requiresAction?: boolean;
    clientSecret?: string;
}

/**
 * Purchase credits using a payment gateway
 * SECURITY: All payment attempts are logged to the immutable audit trail
 * SECURITY: Rate limited to prevent abuse
 */
export async function purchaseCreditsAction(
    payload: PurchaseCreditsPayload
): Promise<PurchaseCreditsResult> {
    const { logSecurityEvent } = await import('@/lib/security/security-logger');
    const { enforceRateLimit } = await import('@/lib/security/rate-limiter');

    // SECURITY: the buyer is the verified caller; never a client-sent user or customer id
    const caller = await requireUser(payload.idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;

    try {
        const customerId = undefined as string | undefined;

        // SECURITY: Rate limit payment attempts
        await enforceRateLimit(userId, 'payment');

        const { packageId, paymentToken } = payload;

        // Find the credit package
        const creditPackage = CREDIT_PACKAGES.find(p => p.id === packageId);
        if (!creditPackage) {
            return { success: false, error: 'Invalid credit package' };
        }

        // Import gateway router dynamically to avoid circular deps
        const { getGatewayHandler } = await import('@/lib/payments/gateway-router');
        const { getPaymentConfigAction } = await import('@/app/actions/subscription-actions');

        const config = await getPaymentConfigAction();
        const gateway = await getGatewayHandler(config.activeGateway);

        // Process payment
        // Process payment (convert dollars to cents)
        const priceInCents = Math.round(creditPackage.price * 100);

        const paymentResult = await gateway.chargeOneTime({
            amount: priceInCents,
            currency: 'USD',
            description: `${creditPackage.credits + creditPackage.bonusCredits} Credits`,
            customerId: customerId || await getGatewayCustomerId(userId) || '', // Pass empty string if no customer found, let gateway handle it (guest checkout)
            paymentToken,
            metadata: {
                userId,
                packageId,
                credits: creditPackage.credits,
                bonus: creditPackage.bonusCredits,
            },
        });

        if (!paymentResult.success) {
            if (paymentResult.requiresAction) {
                return {
                    success: false,
                    requiresAction: true,
                    clientSecret: paymentResult.clientSecret,
                };
            }
            return { success: false, error: paymentResult.error || 'Payment failed' };
        }

        // Payment successful - add credits to user
        const totalCredits = creditPackage.credits + creditPackage.bonusCredits;
        const now = new Date();

        // Update user credits (atomic increment)
        const userRef = adminDb.collection('users').doc(userId);
        await userRef.update({
            credits: FieldValue.increment(totalCredits),
            updatedAt: now,
        });

        // Update wallet document
        const walletRef = adminDb.doc(`users/${userId}/wallet/default`);
        await walletRef.set({
            userId,
            balance: FieldValue.increment(totalCredits),
            lifetimeEarned: FieldValue.increment(totalCredits),
            bonusCredits: FieldValue.increment(creditPackage.bonusCredits),
            lastTopUp: now,
            updatedAt: now,
        }, { merge: true });

        // Create transaction record
        const transactionRef = adminDb.collection(`users/${userId}/credit_transactions`).doc();

        // Get updated balance
        const updatedUser = await userRef.get();
        const newBalance = updatedUser.data()?.credits || totalCredits;

        await transactionRef.set({
            type: 'purchase',
            amount: totalCredits,
            balance: newBalance,
            description: `Purchased ${creditPackage.credits} credits` +
                (creditPackage.bonusCredits > 0 ? ` (+${creditPackage.bonusCredits} bonus)` : ''),
            reference: paymentResult.transactionId,
            gateway: config.activeGateway,
            packageId,
            createdAt: now,
        });

        // SECURITY: Log successful payment
        await logSecurityEvent({
            category: 'DATA',
            severity: 'INFO',
            action: 'CREDIT_PURCHASE_SUCCESS',
            userId,
            metadata: { packageId, credits: totalCredits, transactionId: paymentResult.transactionId },
            success: true,
        });

        return {
            success: true,
            newBalance,
            transactionId: paymentResult.transactionId,
        };

    } catch (error: any) {
        // SECURITY: Log payment failure
        await logSecurityEvent({
            category: 'DATA',
            severity: 'WARNING',
            action: 'CREDIT_PURCHASE_FAILED',
            userId: userId,
            metadata: { packageId: payload.packageId, error: error.message },
            success: false,
        });
        console.error('[purchaseCreditsAction] Error:', error);
        return { success: false, error: error.message || 'Purchase failed' };
    }
}

/**
 * Get available credit packages
 */
export async function getCreditPackagesAction(): Promise<CreditPackage[]> {
    // Could be fetched from Firestore for dynamic pricing
    return CREDIT_PACKAGES;
}
