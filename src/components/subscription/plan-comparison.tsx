'use client';

import { SUBSCRIPTION_TIERS, SubscriptionTierId, formatPrice } from '@/types/subscription';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check, X, ArrowRight, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { motion } from 'framer-motion';

interface PlanComparisonProps {
    currentTierId: SubscriptionTierId;
}

export function PlanComparison({ currentTierId }: PlanComparisonProps) {
    const currentTierIndex = SUBSCRIPTION_TIERS.findIndex(t => t.id === currentTierId);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Sparkles className="h-5 w-5 text-violet-500" />
                    Compare Plans
                </CardTitle>
                <CardDescription>See what you could unlock with an upgrade</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {SUBSCRIPTION_TIERS.filter(t => t.id !== 'seed').map((tier, index) => {
                        const isCurrent = tier.id === currentTierId;
                        const isDowngrade = SUBSCRIPTION_TIERS.findIndex(t => t.id === tier.id) < currentTierIndex;

                        return (
                            <motion.div
                                key={tier.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <div className={cn(
                                    "relative p-4 rounded-xl border-2 transition-all h-full flex flex-col",
                                    isCurrent
                                        ? "border-primary bg-primary/5"
                                        : tier.recommended
                                            ? "border-violet-500/50 bg-violet-500/5"
                                            : "border-muted hover:border-muted-foreground/50"
                                )}>
                                    {tier.recommended && !isCurrent && (
                                        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                                            <Badge className="bg-gradient-to-r from-violet-500 to-purple-600 text-white">
                                                Recommended
                                            </Badge>
                                        </div>
                                    )}

                                    {isCurrent && (
                                        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                                            <Badge variant="secondary">Current</Badge>
                                        </div>
                                    )}

                                    <div className="text-center mb-4 pt-2">
                                        <span className="text-3xl">{tier.icon}</span>
                                        <h3 className="font-bold text-lg mt-2">{tier.name}</h3>
                                        <p className="text-sm text-muted-foreground">{tier.tagline}</p>
                                    </div>

                                    <div className="text-center mb-4">
                                        <span className="text-3xl font-bold">
                                            {formatPrice(tier.monthlyPrice)}
                                        </span>
                                        <span className="text-muted-foreground">/mo</span>
                                    </div>

                                    <ul className="space-y-2 flex-1 mb-4">
                                        {tier.features.slice(0, 4).map((feature, i) => (
                                            <li key={i} className="flex items-center gap-2 text-sm">
                                                {feature.included ? (
                                                    <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                                                ) : (
                                                    <X className="h-4 w-4 text-muted-foreground/40 flex-shrink-0" />
                                                )}
                                                <span className={cn(!feature.included && "text-muted-foreground/60")}>
                                                    {feature.name}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>

                                    <Button
                                        variant={isCurrent ? "secondary" : tier.recommended ? "default" : "outline"}
                                        size="sm"
                                        className={cn(
                                            "w-full gap-1",
                                            tier.recommended && !isCurrent && "bg-gradient-to-r from-violet-500 to-purple-600"
                                        )}
                                        disabled={isCurrent || isDowngrade}
                                        asChild={!isCurrent && !isDowngrade}
                                    >
                                        {isCurrent ? (
                                            <span>Current Plan</span>
                                        ) : isDowngrade ? (
                                            <span>Downgrade</span>
                                        ) : (
                                            <Link href={`/subscription/checkout?tier=${tier.id}`}>
                                                Upgrade <ArrowRight className="h-4 w-4" />
                                            </Link>
                                        )}
                                    </Button>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}
