'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import {
    Crown,
    CreditCard,
    Calendar,
    Download,
    ArrowRight,
    Check,
    AlertCircle,
    RefreshCcw,
    Settings,
    Zap,
    Receipt,
    ChevronRight,
    TrendingUp,
    Clock,
    Sparkles,
    AlertTriangle,
    Gift,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format, differenceInDays } from 'date-fns';
import Link from 'next/link';
import {
    SubscriptionTierId,
    formatPrice,
} from '@/types/subscription';


import {
    getUserUsageAction,
    getBillingHistoryAction,
    changeBillingCycleAction,
    cancelSubscriptionAction,
    applyPromoCodeAction,
    changeSubscriptionTierAction,
} from '@/app/actions/subscription-actions';
import { useUser } from '@/firebase';
import { UpgradeModal } from '@/components/subscription/upgrade-modal';
import { CancelSubscriptionDialog } from '@/components/subscription/cancel-subscription-dialog';
import { ChangeBillingCycleDialog } from '@/components/subscription/change-billing-cycle-dialog';
import { UpdatePaymentDialog } from '@/components/subscription/update-payment-dialog';
import { ApplyPromoDialog } from '@/components/subscription/apply-promo-dialog';
import { PlanComparison } from '@/components/subscription/plan-comparison';
import { PauseSubscriptionDialog } from '@/components/subscription/pause-subscription-dialog';
import { ReferralCard } from '@/components/subscription/referral-card';
import { useSubscription } from '@/context/subscription-context';
import { Skeleton } from '@/components/ui/skeleton';
import confetti from 'canvas-confetti';
import { UserUsage, BillingInvoice } from '@/app/actions/subscription-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

// Default usage data (fallback)
const DEFAULT_USAGE: UserUsage = {
    creditsUsed: 0,
    creditsLimit: 100,
    streamsCreated: 0,
    streamsLimit: 1,
    coursesAccessed: 0,
    coursesLimit: 3,
};

function SubscriptionContent() {
    const searchParams = useSearchParams();
    const { user } = useUser();
    const { subscription, currentTier, tierId, isLoading, upgradesEnabled } = useSubscription();
    const [showUpgradeModal, setShowUpgradeModal] = useState(false);
    const [usageData, setUsageData] = useState<UserUsage>(DEFAULT_USAGE);
    const [billingHistory, setBillingHistory] = useState<BillingInvoice[]>([]);

    // Fetch real usage and billing data
    useEffect(() => {
        async function fetchData() {
            if (!user) return;
            const idToken = await user.getIdToken();
            const [usage, invoices] = await Promise.all([
                getUserUsageAction(idToken),
                getBillingHistoryAction(idToken),
            ]);
            setUsageData(usage);
            setBillingHistory(invoices);
        }
        fetchData();
    }, [user]);


    const isSuccess = searchParams.get('success') === 'true';

    const handleUpgrade = async (newTierId: SubscriptionTierId, cycle: 'monthly' | 'yearly') => {
        if (!user) return;

        if (!subscription || subscription.status !== 'active') {
            throw new Error("Please add a payment method first to subscribe.");
        }

        const result = await changeSubscriptionTierAction(await getIdTokenOrThrow(), newTierId);
        if (!result.success) {
            throw new Error(result.error);
        }

        // Force reload to update usage/limits immediately
        window.location.reload();
    };

    // Fire confetti on success
    useEffect(() => {
        if (isSuccess) {
            const duration = 3000;
            const animationEnd = Date.now() + duration;
            const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };
            const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;
            const interval = setInterval(() => {
                const timeLeft = animationEnd - Date.now();
                if (timeLeft <= 0) return clearInterval(interval);
                const particleCount = 50 * (timeLeft / duration);
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
            }, 250);
            return () => clearInterval(interval);
        }
    }, [isSuccess]);

    // Use real data or fallback
    const currentTierId = tierId;
    const nextBillingDate = subscription?.currentPeriodEnd || new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);

    if (isLoading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-12 w-64" />
                <Skeleton className="h-48" />
                <div className="grid md:grid-cols-2 gap-6">
                    <Skeleton className="h-64" />
                    <Skeleton className="h-64" />
                </div>
            </div>
        );
    }

    const usagePercent = usageData.creditsLimit > 0 ? (usageData.creditsUsed / usageData.creditsLimit) * 100 : 0;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center">
                            <Crown className="h-5 w-5 text-white" />
                        </div>
                        Subscription
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Manage your plan and billing
                    </p>
                </div>

                <div className="flex gap-2 flex-wrap">
                    <ApplyPromoDialog userId={user?.uid || ''} />
                    {upgradesEnabled && (
                        <>
                            <Button variant="outline" asChild>
                                <Link href="/pricing">View All Plans</Link>
                            </Button>
                            <Button asChild className="gap-2 bg-gradient-to-r from-violet-600 to-purple-600">
                                <Link href="/subscription/checkout">
                                    <Zap className="h-4 w-4" />
                                    {tierId === 'seed' ? 'Upgrade Plan' : 'Change Plan'}
                                </Link>
                            </Button>
                        </>
                    )}
                </div>
            </div>

            {/* Quick Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <Card className="relative overflow-hidden">
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-lg bg-violet-500/10 flex items-center justify-center">
                                    <Clock className="h-5 w-5 text-violet-500" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">Member Since</p>
                                    <p className="font-semibold">
                                        {subscription?.createdAt ? format(subscription.createdAt, 'MMM yyyy') : 'N/A'}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <Card className="relative overflow-hidden">
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                                    <Calendar className="h-5 w-5 text-blue-500" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">Next Billing</p>
                                    <p className="font-semibold">
                                        {differenceInDays(nextBillingDate, new Date())} days
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                >
                    <Card className="relative overflow-hidden">
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                                    <TrendingUp className="h-5 w-5 text-green-500" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">Credits Used</p>
                                    <p className="font-semibold">
                                        {usageData.creditsUsed} / {usageData.creditsLimit}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                >
                    <Card className="relative overflow-hidden">
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                                    <Sparkles className="h-5 w-5 text-amber-500" />
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">Current Plan</p>
                                    <p className="font-semibold">
                                        {currentTier?.name || 'Free'}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>

            {/* Usage Alert - Show when approaching limit */}
            {usageData.creditsLimit > 0 && usageData.creditsUsed / usageData.creditsLimit >= 0.8 && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                >
                    <Card className="border-amber-500/50 bg-amber-500/5">
                        <CardContent className="p-4 flex items-center gap-4">
                            <div className="h-10 w-10 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                                <AlertTriangle className="h-5 w-5 text-amber-500" />
                            </div>
                            <div className="flex-1">
                                <p className="font-medium text-amber-600 dark:text-amber-400">
                                    You're running low on credits
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    You've used {Math.round((usageData.creditsUsed / usageData.creditsLimit) * 100)}% of your monthly credits.
                                    {tierId !== 'harvest' && upgradesEnabled && ' Consider upgrading for more.'}
                                </p>
                            </div>
                            {tierId !== 'harvest' && upgradesEnabled && (
                                <Button size="sm" asChild className="gap-1 bg-amber-500 hover:bg-amber-600">
                                    <Link href="/subscription/checkout">
                                        <Zap className="h-4 w-4" />
                                        Upgrade
                                    </Link>
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                </motion.div>
            )}

            {/* Current Plan Card */}
            <Card className="overflow-hidden">
                <div className={cn(
                    "h-2 bg-gradient-to-r",
                    currentTier?.gradient || "from-violet-500 to-purple-600"
                )} />
                <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex items-center gap-4">
                            <div className="text-5xl">{currentTier?.icon}</div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-2xl font-bold">{currentTier?.name} Plan</h2>
                                    <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                                        Active
                                    </Badge>
                                </div>
                                <p className="text-muted-foreground">{currentTier?.tagline}</p>
                            </div>
                        </div>

                        <div className="flex flex-col md:items-end gap-1">
                            <p className="text-3xl font-bold">
                                {formatPrice(currentTier?.monthlyPrice || 0)}
                                <span className="text-base font-normal text-muted-foreground">/month</span>
                            </p>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                Next billing: {format(nextBillingDate, 'MMM d, yyyy')}
                            </p>
                        </div>
                    </div>

                    <Separator className="my-6" />

                    {/* Quick actions */}
                    <div className="grid md:grid-cols-3 gap-4">
                        <UpdatePaymentDialog userId={user?.uid || ''}>
                            <Button variant="outline" className="justify-between w-full">
                                <span className="flex items-center gap-2">
                                    <CreditCard className="h-4 w-4" />
                                    Update Payment
                                </span>
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </UpdatePaymentDialog>
                        <ChangeBillingCycleDialog userId={user?.uid || ''}>
                            <Button variant="outline" className="justify-between w-full">
                                <span className="flex items-center gap-2">
                                    <RefreshCcw className="h-4 w-4" />
                                    Change Billing Cycle
                                </span>
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </ChangeBillingCycleDialog>
                        <PauseSubscriptionDialog userId={user?.uid || ''} />
                        <CancelSubscriptionDialog userId={user?.uid || ''}>
                            <Button variant="outline" className="justify-between w-full text-destructive hover:text-destructive">
                                <span className="flex items-center gap-2">
                                    <AlertCircle className="h-4 w-4" />
                                    Cancel Subscription
                                </span>
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </CancelSubscriptionDialog>
                    </div>
                </CardContent>
            </Card>

            {/* Referral Card */}
            {user?.uid && tierId !== 'seed' && <ReferralCard userId={user.uid} />}

            {/* Usage & Features */}
            <div className="grid md:grid-cols-2 gap-6">
                {/* Usage */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Usage This Month</CardTitle>
                        <CardDescription>Track your resource consumption</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium">Credits</span>
                                <span className="text-sm text-muted-foreground">
                                    {usageData.creditsUsed} / {usageData.creditsLimit}
                                </span>
                            </div>
                            <Progress value={usagePercent} className="h-2" />
                        </div>

                        {/* Streams */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium">Live Streams</span>
                                <span className="text-sm text-muted-foreground">
                                    {usageData.streamsCreated} / {usageData.streamsLimit === -1 ? 'Unlimited' : usageData.streamsLimit}
                                </span>
                            </div>
                            <Progress
                                value={usageData.streamsLimit > 0 ? (usageData.streamsCreated / usageData.streamsLimit) * 100 : 100}
                                className="h-2"
                            />
                        </div>

                        {/* Courses */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium">Courses Accessed</span>
                                <span className="text-sm text-muted-foreground">
                                    {usageData.coursesAccessed} / {usageData.coursesLimit === -1 ? 'Unlimited' : usageData.coursesLimit}
                                </span>
                            </div>
                            <div className="h-2 bg-muted rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-violet-500 to-purple-500 w-full opacity-30" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Plan Features */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Your Features</CardTitle>
                        <CardDescription>What's included in your plan</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-3">
                            {currentTier?.features.filter(f => f.included).map((feature, i) => (
                                <li key={i} className="flex items-center gap-3">
                                    <div className={cn(
                                        "h-6 w-6 rounded-full flex items-center justify-center",
                                        feature.highlight
                                            ? "bg-gradient-to-r from-violet-500 to-purple-500"
                                            : "bg-primary/10"
                                    )}>
                                        <Check className={cn(
                                            "h-4 w-4",
                                            feature.highlight ? "text-white" : "text-primary"
                                        )} />
                                    </div>
                                    <span className={cn(
                                        "text-sm",
                                        feature.highlight && "font-medium"
                                    )}>
                                        {feature.name}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>
            </div>

            {/* Plan Comparison - Show for non-enterprise users */}
            {tierId !== 'harvest' && (
                <PlanComparison currentTierId={tierId} />
            )}

            {/* Billing History */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-lg">Billing History</CardTitle>
                            <CardDescription>Your recent invoices</CardDescription>
                        </div>
                        <Button variant="outline" size="sm" className="gap-2">
                            <Download className="h-4 w-4" />
                            Export All
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {billingHistory.length === 0 ? (
                            <p className="text-center text-muted-foreground py-8">No billing history yet</p>
                        ) : billingHistory.map((invoice: BillingInvoice) => (
                            <motion.div
                                key={invoice.id}
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                                        <Receipt className="h-5 w-5 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <p className="font-medium">{invoice.plan} Plan</p>
                                        <p className="text-sm text-muted-foreground">
                                            {format(invoice.date, 'MMMM d, yyyy')}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4">
                                    <Badge
                                        variant="secondary"
                                        className={cn(
                                            invoice.status === 'paid'
                                                ? "bg-green-500/10 text-green-600 border-green-500/20"
                                                : "bg-yellow-500/10 text-yellow-600 border-yellow-500/20"
                                        )}
                                    >
                                        {invoice.status === 'paid' ? 'Paid' : 'Pending'}
                                    </Badge>
                                    <span className="font-medium w-20 text-right">
                                        ${invoice.amount.toFixed(2)}
                                    </span>
                                    <Button variant="ghost" size="icon">
                                        <Download className="h-4 w-4" />
                                    </Button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Upgrade Modal */}

            <UpgradeModal
                open={showUpgradeModal}
                onOpenChange={setShowUpgradeModal}
                currentTier={tierId as SubscriptionTierId}
                onUpgrade={handleUpgrade}
            />
        </div>
    );
}

export default function SubscriptionPage() {
    return (
        <Suspense fallback={
            <div className="space-y-6">
                <Skeleton className="h-12 w-64" />
                <Skeleton className="h-48" />
                <div className="grid md:grid-cols-2 gap-6">
                    <Skeleton className="h-64" />
                    <Skeleton className="h-64" />
                </div>
            </div>
        }>
            <SubscriptionContent />
        </Suspense>
    );
}
