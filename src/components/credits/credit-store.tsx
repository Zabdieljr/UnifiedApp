'use client';

import { useState } from 'react';
import { CreditPackage, SubscriptionPlan, CREDIT_PACKAGES, SUBSCRIPTION_PLANS } from '@/types/credits';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
    Check,
    Coins,
    Sparkles,
    Zap,
    Crown,
    ArrowRight,
    Gift,
    Star,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CreditStoreProps {
    currentBalance: number;
    onPurchasePackage: (pkg: CreditPackage) => void;
    onSubscribe: (plan: SubscriptionPlan) => void;
    currentSubscription?: string;
}

// Animated package card
function PackageCard({
    pkg,
    onSelect,
    animationDelay = 0,
}: {
    pkg: CreditPackage;
    onSelect: () => void;
    animationDelay?: number;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: animationDelay }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
        >
            <Card className={cn(
                "relative overflow-hidden transition-all h-full",
                pkg.popular && "ring-2 ring-primary shadow-lg shadow-primary/20"
            )}>
                {/* Glow effect for popular */}
                {pkg.popular && (
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-500/10 via-transparent to-purple-500/10 pointer-events-none" />
                )}

                {/* Popular badge */}
                {pkg.popular && (
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2">
                        <Badge className="bg-gradient-to-r from-violet-500 to-purple-500 text-white border-0 shadow-lg px-4">
                            <Star className="h-3 w-3 mr-1 fill-current" />
                            Most Popular
                        </Badge>
                    </div>
                )}

                <CardContent className={cn("p-6", pkg.popular && "pt-8")}>
                    {/* Header */}
                    <div className="text-center mb-6">
                        <motion.div
                            animate={{ rotate: [0, 5, -5, 0] }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="text-4xl mb-3"
                        >
                            {pkg.icon}
                        </motion.div>
                        <h3 className="text-xl font-bold mb-1">{pkg.name}</h3>
                        {pkg.savings > 0 && (
                            <Badge variant="secondary" className="text-xs bg-green-500/10 text-green-600 border-green-500/20">
                                Save {pkg.savings}%
                            </Badge>
                        )}
                    </div>

                    {/* Credits display */}
                    <div className="text-center mb-6">
                        <div className="flex items-center justify-center gap-2">
                            <motion.div
                                animate={{ scale: [1, 1.1, 1] }}
                                transition={{ duration: 1.5, repeat: Infinity }}
                                className="h-8 w-8 rounded-full flex items-center justify-center"
                                style={{ backgroundColor: `${pkg.color}20` }}
                            >
                                <Coins className="h-4 w-4" style={{ color: pkg.color }} />
                            </motion.div>
                            <span className="text-3xl font-bold">{pkg.credits}</span>
                            {pkg.bonusCredits > 0 && (
                                <span className="text-lg text-green-500 font-semibold">+{pkg.bonusCredits}</span>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">credits</p>
                    </div>

                    {/* Price */}
                    <div className="text-center mb-6">
                        <p className="text-3xl font-bold">${pkg.price}</p>
                        <p className="text-xs text-muted-foreground">
                            ${pkg.pricePerCredit.toFixed(2)} per credit
                        </p>
                    </div>

                    {/* Features */}
                    <ul className="space-y-2 mb-6">
                        {pkg.features.map((feature, i) => (
                            <li key={i} className="flex items-center gap-2 text-sm">
                                <Check className="h-4 w-4 text-green-500 shrink-0" />
                                <span>{feature}</span>
                            </li>
                        ))}
                    </ul>

                    {/* CTA */}
                    <Button
                        onClick={onSelect}
                        className={cn(
                            "w-full gap-2",
                            pkg.popular && "bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
                        )}
                    >
                        <Coins className="h-4 w-4" />
                        Buy Now
                    </Button>
                </CardContent>
            </Card>
        </motion.div>
    );
}

// Subscription plan card
function PlanCard({
    plan,
    isYearly,
    isCurrentPlan,
    onSelect,
    animationDelay = 0,
}: {
    plan: SubscriptionPlan;
    isYearly: boolean;
    isCurrentPlan: boolean;
    onSelect: () => void;
    animationDelay?: number;
}) {
    const price = isYearly ? plan.yearlyPrice / 12 : plan.monthlyPrice;
    const totalPrice = isYearly ? plan.yearlyPrice : plan.monthlyPrice;
    const isUnlimited = plan.creditsPerMonth > 999;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: animationDelay }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="h-full"
        >
            <Card className={cn(
                "relative overflow-hidden h-full flex flex-col",
                plan.highlighted && "ring-2 ring-primary shadow-lg shadow-primary/20",
                isCurrentPlan && "ring-2 ring-green-500"
            )}>
                {/* Background glow */}
                {plan.highlighted && (
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-500/10 via-transparent to-purple-500/10 pointer-events-none" />
                )}

                {/* Badge */}
                {plan.badge && (
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2">
                        <Badge className={cn(
                            "px-4 border-0 shadow-lg",
                            plan.highlighted
                                ? "bg-gradient-to-r from-violet-500 to-purple-500 text-white"
                                : "bg-muted"
                        )}>
                            {plan.badge}
                        </Badge>
                    </div>
                )}

                <CardContent className={cn("p-6 flex-1 flex flex-col", plan.badge && "pt-8")}>
                    {/* Header */}
                    <div className="mb-4">
                        <h3 className="text-xl font-bold">{plan.name}</h3>
                        <p className="text-sm text-muted-foreground">{plan.description}</p>
                    </div>

                    {/* Price */}
                    <div className="mb-6">
                        <div className="flex items-baseline gap-1">
                            <span className="text-4xl font-bold">
                                ${price.toFixed(price === 0 ? 0 : 2)}
                            </span>
                            {totalPrice > 0 && (
                                <span className="text-muted-foreground">/mo</span>
                            )}
                        </div>
                        {isYearly && totalPrice > 0 && (
                            <p className="text-xs text-muted-foreground">
                                ${totalPrice.toFixed(2)} billed yearly
                            </p>
                        )}
                    </div>

                    {/* Credits */}
                    <div className="flex items-center gap-2 mb-6 p-3 rounded-lg bg-muted/50">
                        <Coins className="h-5 w-5 text-violet-500" />
                        <span className="font-semibold">
                            {isUnlimited ? (
                                <span className="flex items-center gap-1">
                                    <Crown className="h-4 w-4 text-amber-500" />
                                    Unlimited
                                </span>
                            ) : (
                                `${plan.creditsPerMonth} credits/mo`
                            )}
                        </span>
                    </div>

                    {/* Features */}
                    <ul className="space-y-3 mb-6 flex-1">
                        {plan.features.map((feature, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm">
                                <Check className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                                <span>{feature}</span>
                            </li>
                        ))}
                    </ul>

                    {/* CTA */}
                    {isCurrentPlan ? (
                        <Button disabled className="w-full">
                            Current Plan
                        </Button>
                    ) : (
                        <Button
                            onClick={onSelect}
                            variant={plan.highlighted ? 'default' : 'outline'}
                            className={cn(
                                "w-full gap-2",
                                plan.highlighted && "bg-gradient-to-r from-violet-500 to-purple-600"
                            )}
                        >
                            {plan.tier === 'free' ? 'Get Started' : (
                                <>
                                    Upgrade
                                    <ArrowRight className="h-4 w-4" />
                                </>
                            )}
                        </Button>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
}

export function CreditStore({
    currentBalance,
    onPurchasePackage,
    onSubscribe,
    currentSubscription,
}: CreditStoreProps) {
    const [isYearly, setIsYearly] = useState(false);

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="text-center">
                <motion.div
                    animate={{ rotate: [0, 360] }}
                    transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                    className="inline-block mb-4"
                >
                    <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
                        <Coins className="h-8 w-8 text-white" />
                    </div>
                </motion.div>
                <h1 className="text-3xl font-bold mb-2">Credit Store</h1>
                <p className="text-muted-foreground max-w-lg mx-auto">
                    Get credits to book consultations with top experts. The more you buy, the more you save!
                </p>

                {/* Current balance */}
                <div className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-full bg-violet-500/10 border border-violet-500/20">
                    <Coins className="h-4 w-4 text-violet-500" />
                    <span className="font-medium">Current Balance:</span>
                    <span className="font-bold text-violet-600">{currentBalance.toLocaleString()} credits</span>
                </div>
            </div>

            <Tabs defaultValue="packages" className="space-y-6">
                <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
                    <TabsTrigger value="packages" className="gap-2">
                        <Coins className="h-4 w-4" />
                        Credit Packs
                    </TabsTrigger>
                    <TabsTrigger value="subscriptions" className="gap-2">
                        <Sparkles className="h-4 w-4" />
                        Subscriptions
                    </TabsTrigger>
                </TabsList>

                {/* Credit Packages */}
                <TabsContent value="packages">
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                        {CREDIT_PACKAGES.map((pkg, i) => (
                            <PackageCard
                                key={pkg.id}
                                pkg={pkg}
                                onSelect={() => onPurchasePackage(pkg)}
                                animationDelay={i * 0.1}
                            />
                        ))}
                    </div>

                    {/* Gift credits */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className="mt-8"
                    >
                        <Card className="bg-gradient-to-r from-pink-500/10 via-rose-500/10 to-red-500/10 border-pink-500/20">
                            <CardContent className="p-6 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="h-12 w-12 rounded-xl bg-pink-500/20 flex items-center justify-center">
                                        <Gift className="h-6 w-6 text-pink-500" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold">Gift Credits</h3>
                                        <p className="text-sm text-muted-foreground">
                                            Send credits to a friend or colleague
                                        </p>
                                    </div>
                                </div>
                                <Button variant="outline" className="border-pink-500/30 hover:bg-pink-500/10">
                                    Send Gift
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>
                </TabsContent>

                {/* Subscription Plans */}
                <TabsContent value="subscriptions">
                    {/* Billing toggle */}
                    <div className="flex items-center justify-center gap-3 mb-8">
                        <Label htmlFor="billing" className={cn(!isYearly && "font-semibold")}>
                            Monthly
                        </Label>
                        <Switch
                            id="billing"
                            checked={isYearly}
                            onCheckedChange={setIsYearly}
                        />
                        <Label htmlFor="billing" className={cn(isYearly && "font-semibold")}>
                            Yearly
                            <Badge variant="secondary" className="ml-2 text-xs bg-green-500/10 text-green-600">
                                Save 17%
                            </Badge>
                        </Label>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                        {SUBSCRIPTION_PLANS.map((plan, i) => (
                            <PlanCard
                                key={plan.id}
                                plan={plan}
                                isYearly={isYearly}
                                isCurrentPlan={currentSubscription === plan.id}
                                onSelect={() => onSubscribe(plan)}
                                animationDelay={i * 0.1}
                            />
                        ))}
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
