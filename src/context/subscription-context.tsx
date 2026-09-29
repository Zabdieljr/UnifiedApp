'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import {
    SubscriptionTierId,
    UserSubscription,
    SubscriptionTier,
    canAccessFeature,
    hasFeatureAccess,
    FeatureId,
    PlatformFeature,
    getFeaturesForTier,
} from '@/types/subscription';
import { getPlansAction, PlanRecord } from '@/app/actions/plan-actions';
import { getPaymentConfigAction } from '@/app/actions/subscription-actions';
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
    /** Whether subscription upgrades are enabled (admin setting) */
    upgradesEnabled: boolean;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);



export function SubscriptionProvider({ children }: { children: ReactNode }) {
    const { user } = useUser();
    const firestore = useFirestore();
    // Start with null, no fake data
    const [subscription, setSubscription] = useState<UserSubscription | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [plans, setPlans] = useState<PlanRecord[]>([]);
    const [upgradesEnabled, setUpgradesEnabled] = useState(true);

    // Fetch plans and payment config from Firestore on mount
    useEffect(() => {
        async function fetchInitialData() {
            try {
                const [fetchedPlans, paymentConfig] = await Promise.all([
                    getPlansAction(),
                    getPaymentConfigAction(),
                ]);
                setPlans(fetchedPlans);
                setUpgradesEnabled(paymentConfig.upgradesEnabled);
            } catch (error) {
                console.error('Failed to fetch initial data:', error);
            }
        }
        fetchInitialData();
    }, []);

    // Fetch subscription from Firestore when user changes
    useEffect(() => {
        let unsubscribe: () => void;

        async function setupSubscriptionListener() {
            if (!user || !firestore) {
                setSubscription(null);
                setIsLoading(false);
                return;
            }

            try {
                // Use onSnapshot for real-time updates (Jensen Standard: speed & correctness)
                const { doc, onSnapshot } = await import('firebase/firestore');
                const { ensureFreeSubscriptionAction } = await import('@/app/actions/subscription-actions');
                const subDocRef = doc(firestore, 'subscriptions', user.uid);

                unsubscribe = onSnapshot(subDocRef, async (docSnap) => {
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        setSubscription({
                            id: docSnap.id,
                            userId: user.uid,
                            tierId: data.tierId || 'seed',
                            billingCycle: data.billingCycle || 'monthly',
                            status: data.status || 'active',
                            currentPeriodStart: data.currentPeriodStart?.toDate() || new Date(),
                            currentPeriodEnd: data.currentPeriodEnd?.toDate() || new Date(),
                            cancelAtPeriodEnd: data.cancelAtPeriodEnd || false,
                            createdAt: data.createdAt?.toDate() || new Date(),
                        });
                        setIsLoading(false);
                    } else {
                        // User has no subscription - auto-create free tier
                        console.log('No subscription found, creating free tier for user:', user.uid);
                        const result = await ensureFreeSubscriptionAction(await user.getIdToken());
                        if (result.error) {
                            console.error('Failed to create free subscription:', result.error);
                            // Still set to null, but don't error out
                        }
                        // The onSnapshot will fire again when the doc is created
                        // If creation failed, just leave subscription as null
                        if (!result.success) {
                            setSubscription(null);
                            setIsLoading(false);
                        }
                    }
                }, (error) => {
                    console.error('Subscription listener error:', error);
                    setIsLoading(false);
                });
            } catch (error) {
                console.error('Failed to setup subscription listener:', error);
                setIsLoading(false);
            }
        }

        setupSubscriptionListener();

        return () => {
            if (unsubscribe) unsubscribe();
        };
    }, [user, firestore]);

    const tierId = subscription?.tierId || 'seed';
    // Get tier from Firestore plans (with fallback to null if not found)
    const currentTier = (plans.find(p => p.id === tierId) as SubscriptionTier | undefined) ?? null;

    // Check if user has access to a tier level
    // Fallback to 'seed' if no subscription, assuming 'seed' is the free tier base
    const hasAccess = useCallback((requiredTier: SubscriptionTierId): boolean => {
        return canAccessFeature(tierId, requiredTier);
    }, [tierId]);

    // Check if user can use a specific feature
    const canUseFeature = useCallback((featureId: FeatureId): boolean => {
        return hasFeatureAccess(tierId, featureId);
    }, [tierId]);

    // Get all available features for current tier
    const availableFeatures = getFeaturesForTier(tierId);

    // Explicitly call the server action
    const upgradeTo = useCallback(async (newTierId: SubscriptionTierId) => {
        if (!user) return;

        // Dynamically import to avoid server-action-in-client-comp issues if not handled by Next.js automatically (?)
        // Actually, we can just fetch call or use the imported action if we change the file to import it.
        // For now, we'll keep the signature but warn this is just a context helper.
        // Ideally, the UI component should call the Server Action directly to handle pending states better.
        console.warn('upgradeTo in Context is deprecated. Use changeSubscriptionTierAction directly in your component.');
    }, [user]);

    // Refresh subscription from server
    // With onSnapshot, this is less needed, but can force a re-check if needed.
    const refreshSubscription = useCallback(() => {
        // onSnapshot handles this automatically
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
                upgradesEnabled,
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

