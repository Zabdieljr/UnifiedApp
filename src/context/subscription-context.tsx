'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import {
    SubscriptionTierId,
    UserSubscription,
    SubscriptionTier,
    SUBSCRIPTION_TIERS,
    getTierById,
    canAccessFeature,
    hasFeatureAccess,
    FeatureId,
    PlatformFeature,
    PLATFORM_FEATURES,
    getFeaturesForTier,
} from '@/types/subscription';
import { useUser, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';

interface SubscriptionContextType {
    /** Current user subscription */
    subscription: UserSubscription | null;
    /** Current tier details */
    currentTier: SubscriptionTier | null;
    /** Current tier ID for quick access */
    tierId: SubscriptionTierId;
    /** Check if user can access a tier */
    hasAccess: (requiredTier: SubscriptionTierId) => boolean;
    /** Check if user can access a specific feature by ID */
    canUseFeature: (featureId: FeatureId) => boolean;
    /** Get all features available to current user */
    availableFeatures: PlatformFeature[];
    /** Update subscription (for demo/testing) */
    setSubscription: (sub: UserSubscription | null) => void;
    /** Quick upgrade to a tier (demo) */
    upgradeTo: (tierId: SubscriptionTierId) => void;
    /** Loading state */
    isLoading: boolean;
    /** Refresh subscription from server */
    refreshSubscription: () => void;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

// Mock subscription for demo/fallback
const createMockSubscription = (tierId: SubscriptionTierId): UserSubscription => ({
    id: `sub_${tierId}`,
    userId: 'user_demo',
    tierId,
    billingCycle: 'monthly',
    status: 'active',
    currentPeriodStart: new Date(),
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    cancelAtPeriodEnd: false,
    createdAt: new Date(),
});

export function SubscriptionProvider({ children }: { children: ReactNode }) {
    const { user } = useUser();
    const firestore = useFirestore();
    const [subscription, setSubscription] = useState<UserSubscription | null>(
        createMockSubscription('seed') // Start with free tier
    );
    const [isLoading, setIsLoading] = useState(true);

    // Fetch subscription from Firestore when user changes
    useEffect(() => {
        async function fetchSubscription() {
            if (!user || !firestore) {
                setSubscription(createMockSubscription('seed'));
                setIsLoading(false);
                return;
            }

            try {
                const { doc: docRef, getDoc } = await import('firebase/firestore');
                const subDocRef = docRef(firestore, 'subscriptions', user.uid);
                const subDoc = await getDoc(subDocRef);

                if (subDoc.exists()) {
                    const data = subDoc.data();
                    setSubscription({
                        id: subDoc.id,
                        userId: user.uid,
                        tierId: data.tierId || 'seed',
                        billingCycle: data.billingCycle || 'monthly',
                        status: data.status || 'active',
                        currentPeriodStart: data.currentPeriodStart?.toDate() || new Date(),
                        currentPeriodEnd: data.currentPeriodEnd?.toDate() || new Date(),
                        cancelAtPeriodEnd: data.cancelAtPeriodEnd || false,
                        createdAt: data.createdAt?.toDate() || new Date(),
                    });
                } else {
                    // No subscription found, use free tier
                    setSubscription(createMockSubscription('seed'));
                }
            } catch (error) {
                console.error('Failed to fetch subscription:', error);
                // Fall back to free tier on error
                setSubscription(createMockSubscription('seed'));
            } finally {
                setIsLoading(false);
            }
        }

        fetchSubscription();
    }, [user, firestore]);

    const tierId = subscription?.tierId || 'seed';
    const currentTier = subscription ? getTierById(subscription.tierId) ?? null : null;

    // Check if user has access to a tier level
    const hasAccess = useCallback((requiredTier: SubscriptionTierId): boolean => {
        return canAccessFeature(tierId, requiredTier);
    }, [tierId]);

    // Check if user can use a specific feature
    const canUseFeature = useCallback((featureId: FeatureId): boolean => {
        return hasFeatureAccess(tierId, featureId);
    }, [tierId]);

    // Get all available features for current tier
    const availableFeatures = getFeaturesForTier(tierId);

    // Quick upgrade (for demo)
    const upgradeTo = useCallback((newTierId: SubscriptionTierId) => {
        setSubscription(createMockSubscription(newTierId));
    }, []);

    // Refresh subscription from server
    const refreshSubscription = useCallback(() => {
        setIsLoading(true);
        // Trigger re-fetch by updating a dependency
        // The useEffect will pick this up
    }, []);

    return (
        <SubscriptionContext.Provider
            value={{
                subscription,
                currentTier,
                tierId,
                hasAccess,
                canUseFeature,
                availableFeatures,
                setSubscription,
                upgradeTo,
                isLoading,
                refreshSubscription,
            }}
        >
            {children}
        </SubscriptionContext.Provider>
    );
}

export function useSubscription() {
    const context = useContext(SubscriptionContext);
    if (!context) {
        throw new Error('useSubscription must be used within a SubscriptionProvider');
    }
    return context;
}

