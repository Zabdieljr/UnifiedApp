'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Check, X, ChevronLeft, ChevronRight, Crown, Sparkles } from 'lucide-react';

interface TierFeature {
    name: string;
    included: boolean;
    highlight?: boolean;
}

interface Tier {
    id: string;
    name: string;
    icon: string;
    tagline?: string;
    monthlyPrice: number;
    yearlyPrice: number;
    features: TierFeature[];
    recommended?: boolean;
    gradient?: string;
    badge?: string;
    subscriberCount: number;
}

interface TierComparisonSliderProps {
    tiers: Tier[];
    onSelectTier?: (tierId: string) => void;
}

export function TierComparisonSlider({ tiers, onSelectTier }: TierComparisonSliderProps) {
    const [leftIndex, setLeftIndex] = useState(0);
    const [rightIndex, setRightIndex] = useState(Math.min(1, tiers.length - 1));
    const [isYearly, setIsYearly] = useState(false);

    if (tiers.length < 2) return null;

    const leftTier = tiers[leftIndex];
    const rightTier = tiers[rightIndex];

    const handleLeftPrev = () => {
        if (leftIndex > 0) setLeftIndex(leftIndex - 1);
    };

    const handleLeftNext = () => {
        if (leftIndex < tiers.length - 1 && leftIndex + 1 !== rightIndex) {
            setLeftIndex(leftIndex + 1);
        }
    };

    const handleRightPrev = () => {
        if (rightIndex > 0 && rightIndex - 1 !== leftIndex) {
            setRightIndex(rightIndex - 1);
        }
    };

    const handleRightNext = () => {
        if (rightIndex < tiers.length - 1) setRightIndex(rightIndex + 1);
    };

    const ComparisonCard = ({ tier, side, onPrev, onNext, canPrev, canNext }: {
        tier: Tier;
        side: 'left' | 'right';
        onPrev: () => void;
        onNext: () => void;
        canPrev: boolean;
        canNext: boolean;
    }) => (
        <motion.div
            key={tier.id}
            initial={{ opacity: 0, x: side === 'left' ? -20 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: side === 'left' ? -20 : 20 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="flex-1"
        >
            <Card className={cn(
                "relative overflow-hidden h-full",
                "bg-gradient-to-b from-card via-card/95 to-card/90",
                "border border-border/50",
                tier.recommended && "ring-2 ring-violet-500/50"
            )}>
                {/* Glass backdrop */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />

                {/* Header */}
                <div className="relative p-6 pb-4">
                    <div className="flex items-center justify-between mb-4">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={onPrev}
                            disabled={!canPrev}
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>

                        <motion.div
                            className="text-center"
                            key={tier.id}
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                        >
                            <span className="text-4xl mb-2 block">{tier.icon}</span>
                            <h3 className="text-xl font-bold">{tier.name}</h3>
                            {tier.tagline && <p className="text-sm text-muted-foreground">{tier.tagline}</p>}
                        </motion.div>

                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={onNext}
                            disabled={!canNext}
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* Badges */}
                    <div className="flex justify-center gap-2 min-h-[24px]">
                        {tier.recommended && (
                            <Badge className="bg-violet-500/10 text-violet-600 border-violet-500/20">
                                <Crown className="h-3 w-3 mr-1" />
                                Recommended
                            </Badge>
                        )}
                        {tier.badge && (
                            <Badge variant="secondary" className="text-xs">
                                {tier.badge}
                            </Badge>
                        )}
                    </div>

                    {/* Price */}
                    <motion.div
                        className="text-center mt-4"
                        key={`${tier.id}-${isYearly}`}
                        initial={{ y: -10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                    >
                        <div className="flex items-baseline justify-center gap-1">
                            <span className="text-4xl font-bold">
                                ${isYearly
                                    ? (tier.yearlyPrice / 12).toFixed(0)
                                    : tier.monthlyPrice.toFixed(0)
                                }
                            </span>
                            <span className="text-muted-foreground">/mo</span>
                        </div>
                        {isYearly && tier.yearlyPrice > 0 && (
                            <p className="text-sm text-emerald-600 font-medium mt-1">
                                <Sparkles className="h-3 w-3 inline mr-1" />
                                Save ${(tier.monthlyPrice * 12 - tier.yearlyPrice).toFixed(0)}/year
                            </p>
                        )}
                    </motion.div>

                    {/* Subscriber count */}
                    <p className="text-center text-xs text-muted-foreground mt-2">
                        {tier.subscriberCount.toLocaleString()} subscribers
                    </p>
                </div>

                {/* Features */}
                <CardContent className="relative pt-0">
                    <div className="space-y-2.5">
                        {tier.features.slice(0, 8).map((feature, i) => (
                            <motion.div
                                key={feature.name}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.05 }}
                                className={cn(
                                    "flex items-center gap-3 text-sm py-1.5 px-3 rounded-lg transition-colors",
                                    feature.highlight && feature.included && "bg-emerald-500/10",
                                    !feature.included && "opacity-50"
                                )}
                            >
                                {feature.included ? (
                                    <Check className={cn(
                                        "h-4 w-4 shrink-0",
                                        feature.highlight ? "text-emerald-500" : "text-green-500"
                                    )} />
                                ) : (
                                    <X className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                                )}
                                <span className={cn(
                                    feature.highlight && feature.included && "font-medium"
                                )}>
                                    {feature.name}
                                </span>
                            </motion.div>
                        ))}
                    </div>

                    {/* Action button */}
                    <Button
                        className={cn(
                            "w-full mt-6",
                            tier.recommended
                                ? "bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500"
                                : ""
                        )}
                        variant={tier.recommended ? "default" : "outline"}
                        onClick={() => onSelectTier?.(tier.id)}
                    >
                        {tier.recommended ? "Most Popular Choice" : "Select Plan"}
                    </Button>
                </CardContent>
            </Card>
        </motion.div>
    );

    return (
        <div className="space-y-6">
            {/* Billing toggle */}
            <div className="flex items-center justify-center gap-4">
                <span className={cn(
                    "text-sm font-medium transition-colors",
                    !isYearly ? "text-foreground" : "text-muted-foreground"
                )}>Monthly</span>
                <button
                    onClick={() => setIsYearly(!isYearly)}
                    className={cn(
                        "relative w-14 h-8 rounded-full transition-colors duration-300",
                        isYearly ? "bg-violet-500" : "bg-muted"
                    )}
                >
                    <motion.div
                        className="absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow-md"
                        animate={{ x: isYearly ? 24 : 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                </button>
                <span className={cn(
                    "text-sm font-medium transition-colors",
                    isYearly ? "text-foreground" : "text-muted-foreground"
                )}>
                    Yearly
                    <Badge className="ml-2 bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs">
                        Save 20%
                    </Badge>
                </span>
            </div>

            {/* Comparison cards */}
            <div className="flex gap-6">
                <AnimatePresence mode="wait">
                    <ComparisonCard
                        tier={leftTier}
                        side="left"
                        onPrev={handleLeftPrev}
                        onNext={handleLeftNext}
                        canPrev={leftIndex > 0}
                        canNext={leftIndex < tiers.length - 1 && leftIndex + 1 !== rightIndex}
                    />
                </AnimatePresence>

                {/* VS divider */}
                <div className="flex flex-col items-center justify-center">
                    <div className="w-px h-full bg-gradient-to-b from-transparent via-border to-transparent" />
                    <div className="absolute">
                        <motion.div
                            className="h-12 w-12 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-lg"
                            whileHover={{ scale: 1.1, rotate: 180 }}
                            transition={{ type: 'spring' }}
                        >
                            VS
                        </motion.div>
                    </div>
                </div>

                <AnimatePresence mode="wait">
                    <ComparisonCard
                        tier={rightTier}
                        side="right"
                        onPrev={handleRightPrev}
                        onNext={handleRightNext}
                        canPrev={rightIndex > 0 && rightIndex - 1 !== leftIndex}
                        canNext={rightIndex < tiers.length - 1}
                    />
                </AnimatePresence>
            </div>
        </div>
    );
}

export default TierComparisonSlider;
