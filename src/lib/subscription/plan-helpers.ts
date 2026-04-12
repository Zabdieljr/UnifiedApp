/**
 * Unified Plan Data Access Layer
 *
 * This module provides a single source of truth for subscription plan data.
 * It reads from Firestore `subscriptionPlans` collection first, falling back
 * to SUBSCRIPTION_TIERS constants only if the collection is empty.
 *
 * This fixes the critical fragmentation where admin changes to plans via Sub Studio
 * were being ignored by checkout/billing which read from hardcoded constants.
 */

import { adminDb } from '@/firebase/admin';
import { SUBSCRIPTION_TIERS, SubscriptionTier, SubscriptionTierId } from '@/types/subscription';
import { unstable_cache } from 'next/cache';

/**
 * Resolved plan type that bridges Firestore PlanRecord with SubscriptionTier
 * Extends SubscriptionTier with Firestore-specific operational fields
 */
export interface ResolvedPlan extends SubscriptionTier {
    isActive: boolean;
    pauseLimit: number;
    sortOrder: number;
}

/**
 * Tier limits for usage tracking
 */
export interface TierLimits {
    credits: number;
    streams: number;
    courses: number;
    pauseLimit: number;
}

// Default tier limits (used when plan doesn't specify or as fallback)
const DEFAULT_TIER_LIMITS: Record<SubscriptionTierId, Omit<TierLimits, 'pauseLimit'>> = {
    seed: { credits: 100, streams: 1, courses: 3 },
    sprout: { credits: 500, streams: 5, courses: -1 },
    bloom: { credits: 1000, streams: 10, courses: -1 },
    harvest: { credits: 5000, streams: -1, courses: -1 },
};

/**
 * Internal fetch function - reads plans from Firestore
 * Falls back to SUBSCRIPTION_TIERS if collection is empty
 */
async function fetchPlansFromFirestore(): Promise<ResolvedPlan[]> {
    const db = adminDb;
    const snapshot = await db
        .collection('subscriptionPlans')
        .orderBy('sortOrder', 'asc')
        .get();

    if (snapshot.empty) {
        // Seed from constants if Firestore is empty
        // This maintains backward compatibility during migration
        return SUBSCRIPTION_TIERS.map((tier, index) => ({
            ...tier,
            isActive: true,
            pauseLimit: tier.id === 'harvest' ? 4 : tier.id === 'bloom' ? 3 : 2,
            sortOrder: index,
        }));
    }

    return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id as SubscriptionTierId,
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
            pauseLimit: data.pauseLimit ?? 2,
            sortOrder: data.sortOrder ?? 0,
        };
    });
}

/**
 * Cached version of plan fetcher
 * Uses Next.js unstable_cache for request-level caching
 * Revalidates via tag when plan-actions.ts calls revalidateTag('plans')
 */
export const getCachedPlans = unstable_cache(
    fetchPlansFromFirestore,
    ['subscription-plans'],
    {
        revalidate: 60, // Revalidate every 60 seconds max
        tags: ['plans'], // Can be invalidated with revalidateTag('plans')
    }
);

/**
 * Get all active subscription plans from Firestore
 * Falls back to SUBSCRIPTION_TIERS if collection is empty
 */
export async function getActivePlans(): Promise<ResolvedPlan[]> {
    const plans = await getCachedPlans();
    return plans.filter(p => p.isActive);
}

/**
 * Get a single plan by ID from Firestore
 * This is the AUTHORITATIVE source for tier data - use instead of SUBSCRIPTION_TIERS.find()
 *
 * @param tierId - The tier ID to look up (seed, sprout, bloom, harvest)
 * @returns The resolved plan or null if not found
 */
export async function getPlanById(tierId: SubscriptionTierId): Promise<ResolvedPlan | null> {
    const plans = await getCachedPlans();
    return plans.find(p => p.id === tierId) || null;
}

/**
 * Get tier limits for usage tracking
 * Reads pauseLimit from Firestore plan data, uses defaults for other limits
 *
 * @param tierId - The tier ID to get limits for
 * @returns Tier limits including credits, streams, courses, and pause limit
 */
export async function getTierLimits(tierId: SubscriptionTierId): Promise<TierLimits> {
    const plan = await getPlanById(tierId);

    // Get base limits (could be moved to Firestore in future)
    const baseLimits = DEFAULT_TIER_LIMITS[tierId] || DEFAULT_TIER_LIMITS.seed;

    // Default pause limit if plan not found
    const pauseLimit = plan?.pauseLimit ?? 2;

    return {
        ...baseLimits,
        pauseLimit,
    };
}

/**
 * Get all plans (including inactive) - useful for admin interfaces
 */
export async function getAllPlans(): Promise<ResolvedPlan[]> {
    return getCachedPlans();
}
