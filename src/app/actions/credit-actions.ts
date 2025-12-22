'use server';

import { adminDb } from '@/firebase/admin';
import { CreditWallet, CreditTransaction, ConsultationStats, PaymentMethod, CreditPackage, CREDIT_PACKAGES } from '@/types/credits';
import { FieldValue } from 'firebase-admin/firestore';

// ============================================
// Wallet Actions
// ============================================

export async function getWalletAction(userId: string): Promise<CreditWallet | null> {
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

export async function getTransactionsAction(userId: string): Promise<CreditTransaction[]> {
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

export async function getConsultationStatsAction(userId: string): Promise<ConsultationStats | null> {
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

export async function getPaymentMethodsAction(userId: string): Promise<PaymentMethod[]> {
    if (!userId) return [];

    // TODO: Integrate with active gateway (Stripe/NMI)
    // For now, return mock data for demo purposes
    return [
        { id: 'pm_mock_1', type: 'card', brand: 'visa', last4: '4242', expiryMonth: 12, expiryYear: 2025, isDefault: true },
        { id: 'pm_mock_2', type: 'card', brand: 'mastercard', last4: '8888', expiryMonth: 5, expiryYear: 2026, isDefault: false }
    ];
}

// ============================================
// Credit Purchase Actions
// ============================================



export interface PurchaseCreditsPayload {
    userId: string;
    packageId: string;
    paymentToken?: string; // For new card payments
    customerId?: string;   // For saved payment method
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
 */
export async function purchaseCreditsAction(
    payload: PurchaseCreditsPayload
): Promise<PurchaseCreditsResult> {
    try {
        const { userId, packageId, paymentToken, customerId } = payload;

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
            customerId: customerId || userId,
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
        await transactionRef.set({
            type: 'purchase',
            amount: totalCredits,
            balance: 0, // Will be calculated on read
            description: `Purchased ${creditPackage.credits} credits` +
                (creditPackage.bonusCredits > 0 ? ` (+${creditPackage.bonusCredits} bonus)` : ''),
            reference: paymentResult.transactionId,
            gateway: config.activeGateway,
            packageId,
            createdAt: now,
        });

        // Get updated balance
        const updatedUser = await userRef.get();
        const newBalance = updatedUser.data()?.credits || totalCredits;

        return {
            success: true,
            newBalance,
            transactionId: paymentResult.transactionId,
        };

    } catch (error: any) {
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
