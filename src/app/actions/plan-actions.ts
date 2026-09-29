'use server';

import { adminDb } from '@/firebase/admin';
import { revalidatePath, revalidateTag } from 'next/cache';
import { SubscriptionTier, PlanFeature, SUBSCRIPTION_TIERS, SubscriptionTierId } from '@/types/subscription';
import { requireRole } from '@/lib/security/require-auth';

// ============================================
// Plan Types
// ============================================

export interface PlanRecord extends Omit<SubscriptionTier, 'id'> {
    id: string;
    isActive: boolean;
    subscriberCount: number;
    createdAt: Date;
    updatedAt: Date;
    sortOrder: number;
    pauseLimit?: number; // Pauses allowed per year
}

// ============================================
// Plan CRUD Actions
// ============================================

/**
 * Get all subscription plans
 */
export async function getPlansAction(): Promise<PlanRecord[]> {


    try {
        const db = adminDb;
        const snapshot = await db
            .collection('subscriptionPlans')
            .orderBy('sortOrder', 'asc')
            .get();

        if (snapshot.empty) {
            // Return seeded defaults if no plans exist
            return SUBSCRIPTION_TIERS.map((tier, index) => ({
                ...tier,
                isActive: true,
                subscriberCount: 0,
                createdAt: new Date(),
                updatedAt: new Date(),
                sortOrder: index,
                pauseLimit: tier.id === 'harvest' ? 4 : tier.id === 'bloom' ? 3 : 2,
            }));
        }

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name,
                tagline: data.tagline || '',
                icon: data.icon || '📦',
                monthlyPrice: data.monthlyPrice || 0,
                yearlyPrice: data.yearlyPrice || 0,
                features: data.features || [],
                recommended: data.recommended || false,
                gradient: data.gradient,
                badge: data.badge,
                isActive: data.isActive !== false,
                subscriberCount: data.subscriberCount || 0,
                createdAt: data.createdAt?.toDate() || new Date(),
                updatedAt: data.updatedAt?.toDate() || new Date(),
                sortOrder: data.sortOrder ?? 0,
                pauseLimit: data.pauseLimit ?? 2,
            } as PlanRecord;
        });
    } catch (error) {
        console.error('Get plans error:', error);
        return [];
    }
}

/**
 * Get single plan by ID
 */
export async function getPlanAction(planId: string): Promise<PlanRecord | null> {


    try {
        const db = adminDb;
        const doc = await db.collection('subscriptionPlans').doc(planId).get();

        if (!doc.exists) {
            return null;
        }

        const data = doc.data()!;
        return {
            id: doc.id,
            name: data.name,
            tagline: data.tagline || '',
            icon: data.icon || '📦',
            monthlyPrice: data.monthlyPrice || 0,
            yearlyPrice: data.yearlyPrice || 0,
            features: data.features || [],
            recommended: data.recommended || false,
            gradient: data.gradient,
            badge: data.badge,
            isActive: data.isActive !== false,
            subscriberCount: data.subscriberCount || 0,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
            sortOrder: data.sortOrder ?? 0,
            pauseLimit: data.pauseLimit ?? 2,
        };
    } catch (error) {
        console.error('Get plan error:', error);
        return null;
    }
}

/**
 * Create a new subscription plan
 */
export async function createPlanAction(
    idToken: string,
    plan: Omit<PlanRecord, 'id' | 'subscriberCount' | 'createdAt' | 'updatedAt'>
): Promise<{ success: boolean; planId?: string; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };


    try {
        const db = adminDb;
        const now = new Date();

        const docRef = await db.collection('subscriptionPlans').add({
            ...plan,
            subscriberCount: 0,
            createdAt: now,
            updatedAt: now,
        });

        revalidatePath('/subscription/studio');
        revalidatePath('/upgrade');
        revalidateTag('plans', 'default'); // Invalidate plan cache for subscription-actions

        return { success: true, planId: docRef.id };
    } catch (error: any) {
        console.error('Create plan error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Update an existing subscription plan
 */
export async function updatePlanAction(
    idToken: string,
    planId: string,
    updates: Partial<PlanRecord>
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    return writePlanUpdate(planId, updates);
}

async function writePlanUpdate(
    planId: string,
    updates: Partial<PlanRecord>
): Promise<{ success: boolean; error?: string }> {
    try {
        const db = adminDb;

        // Remove fields that shouldn't be updated directly
        const { id, createdAt, subscriberCount, ...safeUpdates } = updates as any;

        await db.collection('subscriptionPlans').doc(planId).update({
            ...safeUpdates,
            updatedAt: new Date(),
        });

        revalidatePath('/subscription/studio');
        revalidatePath('/upgrade');
        revalidatePath('/subscription');
        revalidateTag('plans', 'default'); // Invalidate plan cache for subscription-actions

        return { success: true };
    } catch (error: any) {
        console.error('Update plan error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Delete a subscription plan (only if no subscribers)
 */
export async function deletePlanAction(idToken: string, planId: string): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };


    try {
        const db = adminDb;

        // Check if plan has subscribers
        const planDoc = await db.collection('subscriptionPlans').doc(planId).get();
        if (!planDoc.exists) {
            return { success: false, error: 'Plan not found' };
        }

        const planData = planDoc.data();
        if (planData?.subscriberCount > 0) {
            return { success: false, error: 'Cannot delete plan with active subscribers' };
        }

        await db.collection('subscriptionPlans').doc(planId).delete();

        revalidatePath('/subscription/studio');
        revalidatePath('/upgrade');
        revalidateTag('plans', 'default'); // Invalidate plan cache for subscription-actions

        return { success: true };
    } catch (error: any) {
        console.error('Delete plan error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Toggle plan active status
 */
export async function togglePlanStatusAction(
    idToken: string,
    planId: string,
    isActive: boolean
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    return writePlanUpdate(planId, { isActive });
}

/**
 * Update plan features
 */
export async function updatePlanFeaturesAction(
    idToken: string,
    planId: string,
    features: PlanFeature[]
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    return writePlanUpdate(planId, { features });
}

/**
 * Reorder plans
 */
export async function reorderPlansAction(
    idToken: string,
    planOrder: { id: string; sortOrder: number }[]
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };


    try {
        const db = adminDb;
        const batch = db.batch();

        for (const item of planOrder) {
            const ref = db.collection('subscriptionPlans').doc(item.id);
            batch.update(ref, {
                sortOrder: item.sortOrder,
                updatedAt: new Date(),
            });
        }

        await batch.commit();

        revalidatePath('/subscription/studio');
        revalidatePath('/upgrade');
        revalidateTag('plans', 'default'); // Invalidate plan cache for subscription-actions

        return { success: true };
    } catch (error: any) {
        console.error('Reorder plans error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Seed default plans from SUBSCRIPTION_TIERS
 */
export async function seedDefaultPlansAction(idToken: string): Promise<{ success: boolean; seeded: number; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, seeded: 0, error: caller.error };


    try {
        const db = adminDb;
        const batch = db.batch();
        const now = new Date();
        let seeded = 0;

        for (let i = 0; i < SUBSCRIPTION_TIERS.length; i++) {
            const tier = SUBSCRIPTION_TIERS[i];
            const planRef = db.collection('subscriptionPlans').doc(tier.id);

            // Check if already exists
            const existing = await planRef.get();
            if (!existing.exists) {
                batch.set(planRef, {
                    ...tier,
                    isActive: true,
                    subscriberCount: 0,
                    sortOrder: i,
                    pauseLimit: tier.id === 'harvest' ? 4 : tier.id === 'bloom' ? 3 : 2,
                    createdAt: now,
                    updatedAt: now,
                });
                seeded++;
            }
        }

        await batch.commit();

        revalidatePath('/subscription/studio');
        revalidatePath('/upgrade');
        revalidateTag('plans', 'default'); // Invalidate plan cache for subscription-actions

        return { success: true, seeded };
    } catch (error: any) {
        console.error('Seed plans error:', error);
        return { success: false, seeded: 0, error: error.message };
    }
}

/**
 * Get plan subscriber counts
 */
export async function getPlanSubscriberCountsAction(idToken: string): Promise<Record<string, number>> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return {};


    try {
        const db = adminDb;
        const snapshot = await db.collection('subscriptions').where('status', '==', 'active').get();

        const counts: Record<string, number> = {};
        snapshot.docs.forEach(doc => {
            const tierId = doc.data().tierId;
            counts[tierId] = (counts[tierId] || 0) + 1;
        });

        return counts;
    } catch (error) {
        console.error('Get subscriber counts error:', error);
        return {};
    }
}

/**
 * Update plan with subscriber count (called after subscription changes)
 */
export async function syncPlanSubscriberCountAction(idToken: string, planId: string): Promise<void> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return;


    try {
        const db = adminDb;
        const snapshot = await db
            .collection('subscriptions')
            .where('tierId', '==', planId)
            .where('status', '==', 'active')
            .get();

        await db.collection('subscriptionPlans').doc(planId).update({
            subscriberCount: snapshot.size,
            updatedAt: new Date(),
        });
    } catch (error) {
        console.error('Sync subscriber count error:', error);
    }
}
