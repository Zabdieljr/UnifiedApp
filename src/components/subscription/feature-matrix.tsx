'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Check, X, Lock, Crown, Sparkles, Info, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import {
    PLATFORM_FEATURES,
    FEATURE_CATEGORIES,
    SubscriptionTierId,
    PlatformFeature,
    buildFeatureMatrix,
    canAccessFeature,
} from '@/types/subscription';
import { getPlansAction, PlanRecord } from '@/app/actions/plan-actions';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import Link from 'next/link';

interface FeatureMatrixProps {
    /** Currently logged in user's tier (for highlighting) */
    currentUserTier?: SubscriptionTierId;
    /** Whether to show the compact view */
    compact?: boolean;
    /** Maximum features to show before "show more" */
    maxFeatures?: number;
}

export function FeatureMatrix({
    currentUserTier = 'seed',
    compact = false,
    maxFeatures,
}: FeatureMatrixProps) {
    const [expandedCategories, setExpandedCategories] = useState<string[]>(['core', 'content']);
    const [showAll, setShowAll] = useState(!maxFeatures);
    const [plans, setPlans] = useState<PlanRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch plans from Firestore
    useEffect(() => {
        async function fetchPlans() {
            try {
                const fetchedPlans = await getPlansAction();
                setPlans(fetchedPlans.filter(p => p.isActive));
            } catch (error) {
                console.error('Failed to fetch plans:', error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchPlans();
    }, []);

    const matrix = buildFeatureMatrix();
    const displayFeatures = showAll ? matrix : matrix.slice(0, maxFeatures);

    const toggleCategory = (category: string) => {
        setExpandedCategories(prev =>
            prev.includes(category)
                ? prev.filter(c => c !== category)
                : [...prev, category]
        );
    };

    // Group features by category
    const groupedFeatures = PLATFORM_FEATURES.reduce((acc, feature) => {
        if (!acc[feature.category]) acc[feature.category] = [];
        acc[feature.category].push(feature);
        return acc;
    }, {} as Record<string, PlatformFeature[]>);

    const tiers = plans;

    if (isLoading) {
        return (
            <Card>
                <CardContent className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </CardContent>
            </Card>
        );
    }

    return (
        <TooltipProvider>
            <Card className="overflow-hidden">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-xl flex items-center gap-2">
                                <Sparkles className="h-5 w-5 text-violet-500" />
                                Feature Comparison
                            </CardTitle>
                            <CardDescription>
                                Compare what's included in each plan
                            </CardDescription>
                        </div>
                        {currentUserTier && (
                            <Badge className="bg-violet-500/10 text-violet-600 border-violet-500/20">
                                <Crown className="h-3 w-3 mr-1" />
                                Your plan: {tiers.find(t => t.id === currentUserTier)?.name}
                            </Badge>
                        )}
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            {/* Header with tier names */}
                            <thead>
                                <tr className="border-b bg-muted/30">
                                    <th className="text-left p-4 font-medium min-w-[200px]">
                                        Feature
                                    </th>
                                    {tiers.map(tier => (
                                        <th
                                            key={tier.id}
                                            className={cn(
                                                "text-center p-4 font-medium min-w-[120px]",
                                                tier.id === currentUserTier && "bg-violet-500/5"
                                            )}
                                        >
                                            <div className="flex flex-col items-center gap-1">
                                                <span className="text-2xl">{tier.icon}</span>
                                                <span>{tier.name}</span>
                                                <span className="text-xs text-muted-foreground font-normal">
                                                    {tier.monthlyPrice === 0 ? 'Free' : `$${tier.monthlyPrice}/mo`}
                                                </span>
                                                {tier.recommended && (
                                                    <Badge className="bg-violet-500 text-white text-xs">
                                                        Best Value
                                                    </Badge>
                                                )}
                                            </div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(groupedFeatures).map(([category, features]) => {
                                    const categoryInfo = FEATURE_CATEGORIES[category as keyof typeof FEATURE_CATEGORIES];
                                    const isExpanded = expandedCategories.includes(category);

                                    return (
                                        <AnimatePresence key={category}>
                                            {/* Category header */}
                                            <tr
                                                className="bg-muted/50 cursor-pointer hover:bg-muted/70 transition-colors"
                                                onClick={() => toggleCategory(category)}
                                            >
                                                <td
                                                    colSpan={5}
                                                    className="p-3 font-medium"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="flex items-center gap-2">
                                                            <span>{categoryInfo?.icon}</span>
                                                            {categoryInfo?.name || category}
                                                            <Badge variant="secondary" className="text-xs">
                                                                {features.length}
                                                            </Badge>
                                                        </span>
                                                        {isExpanded ? (
                                                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                                                        ) : (
                                                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>

                                            {/* Feature rows */}
                                            {isExpanded && features.map((feature) => (
                                                <motion.tr
                                                    key={feature.id}
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className="border-b hover:bg-muted/30 transition-colors"
                                                >
                                                    <td className="p-4">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-medium">{feature.name}</span>
                                                            <Tooltip>
                                                                <TooltipTrigger>
                                                                    <Info className="h-4 w-4 text-muted-foreground" />
                                                                </TooltipTrigger>
                                                                <TooltipContent>
                                                                    <p className="max-w-xs">{feature.description}</p>
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        </div>
                                                    </td>
                                                    {tiers.map(tier => {
                                                        const hasAccess = canAccessFeature(tier.id as SubscriptionTierId, feature.requiredTier);
                                                        const isCurrentTier = tier.id === currentUserTier;
                                                        const isRequiredTier = tier.id === feature.requiredTier;

                                                        return (
                                                            <td
                                                                key={tier.id}
                                                                className={cn(
                                                                    "text-center p-4",
                                                                    isCurrentTier && "bg-violet-500/5"
                                                                )}
                                                            >
                                                                {hasAccess ? (
                                                                    <motion.div
                                                                        initial={{ scale: 0 }}
                                                                        animate={{ scale: 1 }}
                                                                        className="flex justify-center"
                                                                    >
                                                                        <div className={cn(
                                                                            "h-6 w-6 rounded-full flex items-center justify-center",
                                                                            isRequiredTier
                                                                                ? "bg-green-500 text-white"
                                                                                : "bg-green-500/20 text-green-600"
                                                                        )}>
                                                                            <Check className="h-4 w-4" />
                                                                        </div>
                                                                    </motion.div>
                                                                ) : (
                                                                    <div className="flex justify-center">
                                                                        <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center">
                                                                            <X className="h-4 w-4 text-muted-foreground/50" />
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </td>
                                                        );
                                                    })}
                                                </motion.tr>
                                            ))}
                                        </AnimatePresence>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* CTA */}
                    <div className="p-6 border-t bg-gradient-to-r from-violet-500/5 via-purple-500/5 to-fuchsia-500/5">
                        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                            <div>
                                <p className="font-medium">Ready to unlock more features?</p>
                                <p className="text-sm text-muted-foreground">
                                    Upgrade your plan and get access to everything you need
                                </p>
                            </div>
                            <Button
                                asChild
                                className="bg-gradient-to-r from-violet-600 to-purple-600 gap-2"
                            >
                                <Link href="/pricing">
                                    <Crown className="h-4 w-4" />
                                    View Plans
                                </Link>
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </TooltipProvider>
    );
}

// Simple feature check badge for inline use
export function FeatureAccessBadge({
    featureId,
    userTier,
}: {
    featureId: string;
    userTier: SubscriptionTierId;
}) {
    const [plans, setPlans] = useState<PlanRecord[]>([]);

    useEffect(() => {
        async function fetchPlans() {
            try {
                const fetchedPlans = await getPlansAction();
                setPlans(fetchedPlans.filter(p => p.isActive));
            } catch (error) {
                console.error('Failed to fetch plans:', error);
            }
        }
        fetchPlans();
    }, []);

    const feature = PLATFORM_FEATURES.find(f => f.id === featureId);
    if (!feature) return null;

    const hasAccess = canAccessFeature(userTier, feature.requiredTier);

    if (hasAccess) {
        return (
            <Badge className="bg-green-500/10 text-green-600 border-green-500/20 gap-1">
                <Check className="h-3 w-3" />
                Included
            </Badge>
        );
    }

    const requiredTier = plans.find(t => t.id === feature.requiredTier);
    return (
        <Badge variant="secondary" className="gap-1">
            <Lock className="h-3 w-3" />
            {requiredTier?.name || feature.requiredTier}+
        </Badge>
    );
}
