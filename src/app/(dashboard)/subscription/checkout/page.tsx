'use client';

/**
 * Subscription Checkout Page
 * Allows users to subscribe to a plan
 */

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle2, ArrowLeft, Crown, Zap, Shield, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useUser } from '@/firebase';
import { useSubscription } from '@/context/subscription-context';
import { SubscriptionTierId } from '@/types/subscription';
import { getPlansAction, PlanRecord } from '@/app/actions/plan-actions';
import { PaymentFormWrapper } from '@/components/subscription/payment-form-wrapper';
import Link from 'next/link';

function CheckoutContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { user } = useUser();
    const { tierId: currentTierId, isLoading: subscriptionLoading, upgradesEnabled } = useSubscription();

    const tierIdParam = searchParams.get('tier') as SubscriptionTierId | null;
    const [selectedTierId, setSelectedTierId] = useState<SubscriptionTierId>(tierIdParam || 'sprout');
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [plans, setPlans] = useState<PlanRecord[]>([]);
    const [isLoadingPlans, setIsLoadingPlans] = useState(true);

    // Redirect if upgrades are disabled
    useEffect(() => {
        if (!upgradesEnabled) {
            router.replace('/subscription');
        }
    }, [upgradesEnabled, router]);

    // Fetch plans from Firestore
    useEffect(() => {
        async function fetchPlans() {
            try {
                const fetchedPlans = await getPlansAction();
                setPlans(fetchedPlans.filter(p => p.isActive));
            } catch (error) {
                console.error('Failed to fetch plans:', error);
            } finally {
                setIsLoadingPlans(false);
            }
        }
        fetchPlans();
    }, []);

    const selectedTier = plans.find(t => t.id === selectedTierId);
    const paidTiers = plans.filter(t => t.monthlyPrice > 0);

    // Calculate pricing
    const monthlyPrice = selectedTier?.monthlyPrice || 0;
    const yearlyPrice = selectedTier?.yearlyPrice || monthlyPrice * 10;
    const displayPrice = billingCycle === 'yearly' ? yearlyPrice : monthlyPrice;
    const monthlyEquivalent = billingCycle === 'yearly' ? yearlyPrice / 12 : monthlyPrice;
    const savings = billingCycle === 'yearly' ? (monthlyPrice * 12 - yearlyPrice) : 0;

    if (!user) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <Card className="max-w-md">
                    <CardContent className="p-8 text-center">
                        <Crown className="h-12 w-12 mx-auto mb-4 text-amber-500" />
                        <h2 className="text-xl font-semibold mb-2">Sign In Required</h2>
                        <p className="text-muted-foreground mb-4">
                            Please sign in to subscribe to a plan.
                        </p>
                        <Link href="/login">
                            <Button>Sign In</Button>
                        </Link>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Link href="/subscription">
                    <Button variant="ghost" size="icon">
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Crown className="h-6 w-6 text-amber-500" />
                        Upgrade Your Plan
                    </h1>
                    <p className="text-muted-foreground">
                        Choose the perfect plan for your needs
                    </p>
                </div>
            </div>

            {isLoadingPlans ? (
                <div className="flex items-center justify-center py-16">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            ) : paidTiers.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                    No plans available. Please contact support.
                </div>
            ) : !showPaymentForm ? (
                <div className="grid gap-8 lg:grid-cols-2">
                    {/* Plan Selection */}
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Select Your Plan</CardTitle>
                                <CardDescription>
                                    Choose the tier that fits your needs
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {paidTiers.map((tier) => (
                                    <motion.div
                                        key={tier.id}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={() => setSelectedTierId(tier.id as SubscriptionTierId)}
                                        className={cn(
                                            "p-4 rounded-lg border cursor-pointer transition-all",
                                            selectedTierId === tier.id
                                                ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                                                : "border-border hover:border-primary/50"
                                        )}
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-3">
                                                <span className="text-2xl">{tier.icon}</span>
                                                <div>
                                                    <h3 className="font-semibold flex items-center gap-2">
                                                        {tier.name}
                                                        {tier.badge && (
                                                            <Badge className="bg-amber-500 text-black">{tier.badge}</Badge>
                                                        )}
                                                    </h3>
                                                    <p className="text-sm text-muted-foreground">
                                                        {tier.tagline}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-bold text-lg">
                                                    ${tier.monthlyPrice}
                                                </div>
                                                <p className="text-xs text-muted-foreground">/month</p>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </CardContent>
                        </Card>

                        {/* Billing Cycle */}
                        <Card>
                            <CardContent className="p-4">
                                <Tabs value={billingCycle} onValueChange={(v) => setBillingCycle(v as 'monthly' | 'yearly')}>
                                    <TabsList className="w-full">
                                        <TabsTrigger value="monthly" className="flex-1">
                                            Monthly
                                        </TabsTrigger>
                                        <TabsTrigger value="yearly" className="flex-1">
                                            Yearly
                                            {savings > 0 && (
                                                <Badge className="ml-2 bg-green-500 text-white text-xs">
                                                    Save ${savings}
                                                </Badge>
                                            )}
                                        </TabsTrigger>
                                    </TabsList>
                                </Tabs>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Order Summary */}
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Order Summary</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center gap-3 p-4 bg-muted rounded-lg">
                                    <span className="text-3xl">{selectedTier?.icon}</span>
                                    <div className="flex-1">
                                        <h3 className="font-semibold">{selectedTier?.name}</h3>
                                        <p className="text-sm text-muted-foreground">
                                            {billingCycle === 'yearly' ? 'Annual' : 'Monthly'} subscription
                                        </p>
                                    </div>
                                </div>

                                <Separator />

                                {/* Features Preview */}
                                <div className="space-y-2">
                                    <h4 className="font-medium text-sm">What's included:</h4>
                                    {selectedTier?.features
                                        .filter(f => f.included)
                                        .slice(0, 5)
                                        .map((feature, i) => (
                                            <div key={i} className="flex items-center gap-2 text-sm">
                                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                                                <span>{feature.name}</span>
                                            </div>
                                        ))}
                                </div>

                                <Separator />

                                {/* Pricing Breakdown */}
                                <div className="space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span>{selectedTier?.name} ({billingCycle})</span>
                                        <span>${displayPrice.toFixed(2)}</span>
                                    </div>
                                    {billingCycle === 'yearly' && savings > 0 && (
                                        <div className="flex justify-between text-sm text-green-500">
                                            <span>Annual discount</span>
                                            <span>-${savings.toFixed(2)}</span>
                                        </div>
                                    )}
                                    <Separator />
                                    <div className="flex justify-between font-bold text-lg">
                                        <span>Total</span>
                                        <span>${displayPrice.toFixed(2)}</span>
                                    </div>
                                    {billingCycle === 'yearly' && (
                                        <p className="text-xs text-muted-foreground text-right">
                                            ${monthlyEquivalent.toFixed(2)}/month
                                        </p>
                                    )}
                                </div>

                                <Button
                                    className="w-full h-12 bg-gradient-to-r from-violet-600 to-purple-600"
                                    onClick={() => setShowPaymentForm(true)}
                                >
                                    <Zap className="mr-2 h-5 w-5" />
                                    Continue to Payment
                                </Button>

                                <p className="text-xs text-center text-muted-foreground">
                                    Cancel anytime · Secure payment
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            ) : (
                <div className="max-w-lg mx-auto space-y-6">
                    {/* Back Button */}
                    <Button
                        variant="ghost"
                        onClick={() => setShowPaymentForm(false)}
                        className="gap-2"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Plan Selection
                    </Button>

                    {/* Payment Form */}
                    <PaymentFormWrapper
                        tierId={selectedTierId}
                        billingCycle={billingCycle}
                        userId={user.uid}
                        userEmail={user.email || ''}
                        onSuccess={() => {
                            router.push('/subscription?success=true');
                        }}
                        onError={(error) => {
                            console.error('Payment error:', error);
                        }}
                    />
                </div>
            )}
        </div>
    );
}

export default function CheckoutPage() {
    return (
        <Suspense fallback={
            <div className="max-w-4xl mx-auto space-y-8">
                <Skeleton className="h-12 w-64" />
                <div className="grid gap-8 lg:grid-cols-2">
                    <Skeleton className="h-96" />
                    <Skeleton className="h-96" />
                </div>
            </div>
        }>
            <CheckoutContent />
        </Suspense>
    );
}
