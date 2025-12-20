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
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import Link from 'next/link';
import {
    SUBSCRIPTION_TIERS,
    SubscriptionTierId,
    getTierById,
    formatPrice,
} from '@/types/subscription';
import { UpgradeModal } from '@/components/subscription/upgrade-modal';
import { useSubscription } from '@/context/subscription-context';
import { useUser } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import confetti from 'canvas-confetti';

// Mock billing history
const BILLING_HISTORY = [
    { id: 'inv_1', date: new Date(2024, 11, 1), amount: 29.99, status: 'paid', plan: 'Bloom' },
    { id: 'inv_2', date: new Date(2024, 10, 1), amount: 29.99, status: 'paid', plan: 'Bloom' },
    { id: 'inv_3', date: new Date(2024, 9, 1), amount: 9.99, status: 'paid', plan: 'Sprout' },
    { id: 'inv_4', date: new Date(2024, 8, 1), amount: 9.99, status: 'paid', plan: 'Sprout' },
];

// Mock usage data
const USAGE_DATA = {
    creditsUsed: 450,
    creditsLimit: 1000,
    streamsCreated: 3,
    streamsLimit: 10,
    coursesAccessed: 8,
    coursesLimit: -1, // unlimited
};

function SubscriptionContent() {
    const searchParams = useSearchParams();
    const { user } = useUser();
    const { subscription, currentTier, tierId, isLoading } = useSubscription();
    const [showUpgradeModal, setShowUpgradeModal] = useState(false);

    const isSuccess = searchParams.get('success') === 'true';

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

    const usagePercent = (USAGE_DATA.creditsUsed / USAGE_DATA.creditsLimit) * 100;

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

                <div className="flex gap-2">
                    <Button variant="outline" asChild>
                        <Link href="/pricing">View All Plans</Link>
                    </Button>
                    <Button asChild className="gap-2 bg-gradient-to-r from-violet-600 to-purple-600">
                        <Link href="/subscription/checkout">
                            <Zap className="h-4 w-4" />
                            {tierId === 'seed' ? 'Upgrade Plan' : 'Change Plan'}
                        </Link>
                    </Button>
                </div>
            </div>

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
                        <Button variant="outline" className="justify-between">
                            <span className="flex items-center gap-2">
                                <CreditCard className="h-4 w-4" />
                                Update Payment
                            </span>
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" className="justify-between">
                            <span className="flex items-center gap-2">
                                <RefreshCcw className="h-4 w-4" />
                                Change Billing Cycle
                            </span>
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" className="justify-between text-destructive hover:text-destructive">
                            <span className="flex items-center gap-2">
                                <AlertCircle className="h-4 w-4" />
                                Cancel Subscription
                            </span>
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Usage & Features */}
            <div className="grid md:grid-cols-2 gap-6">
                {/* Usage */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Usage This Month</CardTitle>
                        <CardDescription>Track your resource consumption</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Credits */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium">Credits</span>
                                <span className="text-sm text-muted-foreground">
                                    {USAGE_DATA.creditsUsed} / {USAGE_DATA.creditsLimit}
                                </span>
                            </div>
                            <Progress value={usagePercent} className="h-2" />
                        </div>

                        {/* Streams */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium">Live Streams</span>
                                <span className="text-sm text-muted-foreground">
                                    {USAGE_DATA.streamsCreated} / {USAGE_DATA.streamsLimit}
                                </span>
                            </div>
                            <Progress
                                value={(USAGE_DATA.streamsCreated / USAGE_DATA.streamsLimit) * 100}
                                className="h-2"
                            />
                        </div>

                        {/* Courses */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium">Courses Accessed</span>
                                <span className="text-sm text-muted-foreground">
                                    {USAGE_DATA.coursesAccessed} / Unlimited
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
                        {BILLING_HISTORY.map((invoice) => (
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
                currentTier={currentTierId}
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
