'use server';

import { adminDb } from '@/firebase/admin';
import { CreditWallet, CreditTransaction, ConsultationStats, PaymentMethod } from '@/types/credits';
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

    // In production, fetch from Stripe/NMI
    // returning empty for now as we don't have the payment provider strictly wired in this file
    return [];
}
