'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Lock, Sparkles, ArrowRight, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    SubscriptionTierId,
    SubscriptionTier,
    getTierById,
    canAccessFeature,
} from '@/types/subscription';

interface FeatureGateProps {
    /** The user's current subscription tier */
    userTier: SubscriptionTierId;
    /** The minimum tier required to access this feature */
    requiredTier: SubscriptionTierId;
    /** The content to show when unlocked */
    children: ReactNode;
    /** Optional feature name for the locked message */
    featureName?: string;
    /** Whether to show a blurred preview */
    showPreview?: boolean;
    /** Additional class name */
    className?: string;
    /** Optional: pass tier data directly to avoid context dependency */
    requiredTierData?: SubscriptionTier;
}

/**
 * FeatureGate component - locks content behind subscription tiers
 * Shows a blurred preview with upgrade CTA for users without access.
 * Reads tier info from Firestore via SubscriptionContext when available.
 */
export function FeatureGate({
    userTier,
    requiredTier,
    children,
    featureName = 'this feature',
    showPreview = true,
    className,
    requiredTierData,
}: FeatureGateProps) {
    const hasAccess = canAccessFeature(userTier, requiredTier);
    // Use passed tier data > hardcoded constant fallback
    const requiredPlan = requiredTierData || getTierById(requiredTier);

    if (hasAccess) {
        return <>{children}</>;
    }

    return (
        <div className={cn("relative", className)}>
            {/* Blurred preview */}
            {showPreview && (
                <div className="pointer-events-none select-none">
                    <div className="blur-sm opacity-50">{children}</div>
                </div>
            )}

            {/* Lock overlay */}
            <div
                className={cn(
                    "absolute inset-0 flex items-center justify-center",
                    "bg-gradient-to-b from-background/60 via-background/80 to-background/95",
                    "backdrop-blur-[2px]"
                )}
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center max-w-md px-6 py-8"
                >
                    {/* Lock icon */}
                    <div className="relative inline-block mb-4">
                        <div className="h-16 w-16 rounded-full bg-gradient-to-br from-violet-500/20 to-purple-500/20 flex items-center justify-center">
                            <Lock className="h-8 w-8 text-violet-600" />
                        </div>
                        <div className="absolute -top-1 -right-1">
                            <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 px-2">
                                <Crown className="h-3 w-3" />
                            </Badge>
                        </div>
                    </div>

                    {/* Message */}
                    <h3 className="text-xl font-semibold mb-2">
                        Unlock {featureName}
                    </h3>
                    <p className="text-muted-foreground mb-6">
                        Upgrade to{' '}
                        <span className="font-medium text-foreground">
                            {requiredPlan?.name || requiredTier}
                        </span>{' '}
                        to access {featureName} and more premium features.
                    </p>

                    {/* CTA */}
                    <Link href="/pricing">
                        <Button
                            size="lg"
                            className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 gap-2"
                        >
                            <Sparkles className="h-4 w-4" />
                            View Plans
                            <ArrowRight className="h-4 w-4" />
                        </Button>
                    </Link>

                    {/* Feature hint */}
                    {requiredPlan && (
                        <p className="text-xs text-muted-foreground mt-4">
                            {requiredPlan.icon} Starting at ${requiredPlan.monthlyPrice}/month
                        </p>
                    )}
                </motion.div>
            </div>
        </div>
    );
}

/**
 * Hook to check if user can access a feature
 * Use this for conditional rendering without the gate UI
 */
export function useFeatureAccess(
    userTier: SubscriptionTierId,
    requiredTier: SubscriptionTierId
): boolean {
    return canAccessFeature(userTier, requiredTier);
}

/**
 * Simple lock badge for indicating premium features.
 * Falls back to hardcoded constants if tier data not provided.
 */
export function PremiumBadge({ tier, tierData }: { tier?: SubscriptionTierId; tierData?: SubscriptionTier }) {
    const plan = tierData || (tier ? getTierById(tier) : null);

    return (
        <Badge
            variant="secondary"
            className="bg-gradient-to-r from-violet-500/10 to-purple-500/10 text-violet-600 border-violet-500/20 gap-1"
        >
            <Crown className="h-3 w-3" />
            {plan ? plan.name : 'Premium'}
        </Badge>
    );
}

// Re-export the hasFeatureAccess for convenience
export { hasFeatureAccess } from '@/types/subscription';

