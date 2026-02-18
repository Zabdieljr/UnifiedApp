'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
    Check,
    X,
    Sparkles,
    Zap,
    Crown,
    ArrowRight,
    HelpCircle,
    Star,
    Shield,
    Clock,
    Gift,
    Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useSubscription } from '@/context/subscription-context';
import {
    SubscriptionTier,
    BillingCycle,
    calculateSavingsPercentage,
    formatPrice,
} from '@/types/subscription';
import { getPlansAction, PlanRecord } from '@/app/actions/plan-actions';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';
import { SubscriptionCheckoutDialog } from '@/components/subscription/subscription-checkout-dialog';

// Plan Card Component
function PlanCard({
    tier,
    billingCycle,
    isSelected,
    onSelect,
    onSubscribe,
    upgradesEnabled,
}: {
    tier: PlanRecord;
    billingCycle: BillingCycle;
    isSelected: boolean;
    onSelect: () => void;
    onSubscribe: () => void;
    upgradesEnabled: boolean;
}) {
    const { toast } = useToast();
    const price = billingCycle === 'yearly' ? tier.yearlyPrice / 12 : tier.monthlyPrice;
    const savings = calculateSavingsPercentage(tier as SubscriptionTier);
    const isRecommended = tier.recommended;

    const handleSubscribe = () => {
        onSelect();
        onSubscribe();
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -8, transition: { duration: 0.2 } }}
            className="relative"
        >
            {/* Recommended badge */}
            {isRecommended && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                    <Badge className="bg-gradient-to-r from-violet-600 to-purple-600 text-white px-4 py-1 shadow-lg">
                        <Sparkles className="h-3 w-3 mr-1" />
                        Recommended
                    </Badge>
                </div>
            )}

            <Card
                className={cn(
                    "relative overflow-hidden transition-all duration-300",
                    isRecommended
                        ? "border-2 border-violet-500/50 shadow-xl shadow-violet-500/20"
                        : "border hover:border-muted-foreground/30",
                    isSelected && "ring-2 ring-primary"
                )}
            >
                {/* Gradient header */}
                {tier.gradient && (
                    <div
                        className={cn(
                            "absolute inset-0 opacity-5 bg-gradient-to-br",
                            tier.gradient
                        )}
                    />
                )}

                <CardHeader className="pb-2 relative">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-4xl">{tier.icon}</span>
                        {tier.badge && !isRecommended && (
                            <Badge variant="secondary" className="text-xs">
                                {tier.badge}
                            </Badge>
                        )}
                    </div>
                    <h3 className="text-2xl font-bold">{tier.name}</h3>
                    <p className="text-sm text-muted-foreground">{tier.tagline}</p>
                </CardHeader>

                <CardContent className="relative">
                    {/* Price */}
                    <div className="mb-6">
                        <div className="flex items-baseline gap-1">
                            <span className={cn(
                                "text-4xl font-bold",
                                tier.gradient && `bg-gradient-to-r ${tier.gradient} bg-clip-text text-transparent`
                            )}>
                                {formatPrice(price)}
                            </span>
                            {price > 0 && (
                                <span className="text-muted-foreground">/mo</span>
                            )}
                        </div>
                        {billingCycle === 'yearly' && savings > 0 && (
                            <p className="text-sm text-green-600 dark:text-green-400 mt-1 flex items-center gap-1">
                                <Gift className="h-3 w-3" />
                                Save {savings}% with yearly billing
                            </p>
                        )}
                    </div>

                    {/* Features */}
                    <ul className="space-y-3 mb-6">
                        {tier.features.map((feature, i) => (
                            <li key={i} className="flex items-start gap-3">
                                {feature.included ? (
                                    <div className={cn(
                                        "h-5 w-5 rounded-full flex items-center justify-center shrink-0",
                                        feature.highlight
                                            ? "bg-gradient-to-r from-violet-500 to-purple-500"
                                            : "bg-primary/10"
                                    )}>
                                        <Check className={cn(
                                            "h-3 w-3",
                                            feature.highlight ? "text-white" : "text-primary"
                                        )} />
                                    </div>
                                ) : (
                                    <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center shrink-0">
                                        <X className="h-3 w-3 text-muted-foreground" />
                                    </div>
                                )}
                                <span className={cn(
                                    "text-sm",
                                    !feature.included && "text-muted-foreground"
                                )}>
                                    {feature.name}
                                </span>
                            </li>
                        ))}
                    </ul>

                    {/* CTA - only show when upgrades are enabled */}
                    {upgradesEnabled && (
                        <Button
                            onClick={handleSubscribe}
                            className={cn(
                                "w-full gap-2",
                                isRecommended
                                    ? "bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700"
                                    : tier.gradient
                                        ? `bg-gradient-to-r ${tier.gradient} hover:opacity-90`
                                        : ""
                            )}
                            variant={tier.monthlyPrice === 0 ? "outline" : "default"}
                        >
                            {tier.monthlyPrice === 0 ? 'Get Started' : 'Subscribe Now'}
                            <ArrowRight className="h-4 w-4" />
                        </Button>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
}

// FAQ Data
const FAQS = [
    {
        q: 'Can I change my plan later?',
        a: 'Yes! You can upgrade or downgrade your plan at any time. Changes take effect immediately, and we\'ll prorate any charges.',
    },
    {
        q: 'Is there a free trial?',
        a: 'Our Seed plan is completely free forever! For paid plans, we offer a 14-day money-back guarantee.',
    },
    {
        q: 'What payment methods do you accept?',
        a: 'We accept all major credit cards, PayPal, and bank transfers for enterprise accounts.',
    },
    {
        q: 'Can I cancel anytime?',
        a: 'Absolutely. You can cancel your subscription at any time with no penalties. You\'ll continue to have access until the end of your billing period.',
    },
];

// Trust badges
const TRUST_BADGES = [
    { icon: <Shield className="h-5 w-5" />, text: 'Secure Payments' },
    { icon: <Clock className="h-5 w-5" />, text: 'Cancel Anytime' },
    { icon: <Star className="h-5 w-5" />, text: '14-Day Guarantee' },
];

export default function PricingPage() {
    const { upgradesEnabled } = useSubscription();
    const [billingCycle, setBillingCycle] = useState<BillingCycle>('yearly');
    const [selectedTier, setSelectedTier] = useState<string | null>(null);
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [checkoutTier, setCheckoutTier] = useState<PlanRecord | null>(null);
    const [plans, setPlans] = useState<PlanRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch plans from Firestore on mount
    useEffect(() => {
        async function fetchPlans() {
            try {
                const fetchedPlans = await getPlansAction();
                // Filter to only active plans
                setPlans(fetchedPlans.filter(p => p.isActive));
            } catch (error) {
                console.error('Failed to fetch plans:', error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchPlans();
    }, []);

    const handleSubscribe = (tier: PlanRecord) => {
        setCheckoutTier(tier);
        setIsCheckoutOpen(true);
    };

    return (
        <div className="min-h-screen">
            {isCheckoutOpen && checkoutTier && (
                <SubscriptionCheckoutDialog
                    open={isCheckoutOpen}
                    onOpenChange={setIsCheckoutOpen}
                    tier={checkoutTier as SubscriptionTier}
                    billingCycle={billingCycle}
                    onSuccess={() => setIsCheckoutOpen(false)}
                />
            )}
            {/* Hero Section */}
            <section className="text-center py-16 px-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <Badge className="mb-4 bg-gradient-to-r from-violet-500/10 to-purple-500/10 text-violet-600 border-violet-500/20">
                        <Zap className="h-3 w-3 mr-1" />
                        Simple, Transparent Pricing
                    </Badge>
                    <h1 className="text-4xl md:text-5xl font-bold mb-4">
                        Choose Your Growth Path
                    </h1>
                    <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
                        Unlock your potential with the plan that fits your journey.
                        Start free, upgrade when you're ready.
                    </p>

                    {/* Billing toggle */}
                    <div className="flex items-center justify-center gap-4">
                        <span className={cn(
                            "font-medium transition-colors",
                            billingCycle === 'monthly' ? 'text-foreground' : 'text-muted-foreground'
                        )}>
                            Monthly
                        </span>
                        <Switch
                            checked={billingCycle === 'yearly'}
                            onCheckedChange={(checked) => setBillingCycle(checked ? 'yearly' : 'monthly')}
                            className="data-[state=checked]:bg-violet-600"
                        />
                        <span className={cn(
                            "font-medium transition-colors flex items-center gap-2",
                            billingCycle === 'yearly' ? 'text-foreground' : 'text-muted-foreground'
                        )}>
                            Yearly
                            <Badge variant="secondary" className="bg-green-500/10 text-green-600 border-green-500/20">
                                Save up to 17%
                            </Badge>
                        </span>
                    </div>
                </motion.div>
            </section>

            {/* Pricing Cards */}
            <section className="px-4 pb-16">
                <div className="max-w-7xl mx-auto">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-16">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    ) : plans.length === 0 ? (
                        <div className="text-center py-16 text-muted-foreground">
                            No plans available. Please contact support.
                        </div>
                    ) : (
                        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
                            {plans.map((tier, index) => (
                                <motion.div
                                    key={tier.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                >
                                    <PlanCard
                                        tier={tier}
                                        billingCycle={billingCycle}
                                        isSelected={selectedTier === tier.id}
                                        onSelect={() => setSelectedTier(tier.id)}
                                        onSubscribe={() => handleSubscribe(tier)}
                                        upgradesEnabled={upgradesEnabled}
                                    />
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* Trust Badges */}
            <section className="py-12 border-y bg-muted/30">
                <div className="max-w-4xl mx-auto px-4">
                    <div className="flex flex-wrap justify-center gap-8">
                        {TRUST_BADGES.map((badge, i) => (
                            <div key={i} className="flex items-center gap-2 text-muted-foreground">
                                {badge.icon}
                                <span className="font-medium">{badge.text}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* FAQ Section */}
            <section className="py-16 px-4">
                <div className="max-w-2xl mx-auto">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl font-bold mb-4">
                            Frequently Asked Questions
                        </h2>
                        <p className="text-muted-foreground">
                            Everything you need to know about our plans
                        </p>
                    </div>

                    <Accordion type="single" collapsible className="space-y-4">
                        {FAQS.map((faq, i) => (
                            <AccordionItem
                                key={i}
                                value={`faq-${i}`}
                                className="border rounded-xl px-6"
                            >
                                <AccordionTrigger className="hover:no-underline">
                                    <span className="flex items-center gap-3 text-left">
                                        <HelpCircle className="h-5 w-5 text-muted-foreground shrink-0" />
                                        {faq.q}
                                    </span>
                                </AccordionTrigger>
                                <AccordionContent className="text-muted-foreground pl-8">
                                    {faq.a}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-16 px-4">
                <div className="max-w-4xl mx-auto">
                    <Card className="bg-gradient-to-br from-violet-500/10 via-purple-500/10 to-fuchsia-500/10 border-violet-500/20 overflow-hidden">
                        <CardContent className="py-12 text-center relative">
                            <div className="absolute inset-0 bg-grid-white/5" />
                            <div className="relative">
                                <Crown className="h-12 w-12 mx-auto mb-4 text-violet-600" />
                                <h3 className="text-2xl font-bold mb-2">
                                    Still have questions?
                                </h3>
                                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                                    Our team is here to help you find the perfect plan for your needs.
                                </p>
                                <div className="flex gap-4 justify-center">
                                    <Button variant="outline">Contact Sales</Button>
                                    <Button className="bg-gradient-to-r from-violet-600 to-purple-600">
                                        Start Free Trial
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </section>
        </div>
    );
}
