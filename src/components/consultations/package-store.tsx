'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import {
    ConsultationPackageTier,
    UserPackage,
    calculatePackageSavings
} from '@/types/consultation-packages';
import {
    getAvailablePackagesAction,
    getUserPackagesAction,
    purchasePackageAction,
    getPackageStatsAction,
} from '@/app/actions/package-actions';
import { getUserCreditsAction } from '@/app/actions/consultation-actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow } from 'date-fns';
import {
    Package,
    Sparkles,
    Check,
    Coins,
    Clock,
    Video,
    Star,
    Calendar,
    TrendingUp,
    Loader2,
    Gift,
} from 'lucide-react';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface PackageCardProps {
    pkg: ConsultationPackageTier;
    userCredits: number;
    onPurchase: (pkg: ConsultationPackageTier) => void;
    isPurchasing: boolean;
}

function PackageCard({ pkg, userCredits, onPurchase, isPurchasing }: PackageCardProps) {
    const savings = calculatePackageSavings(pkg);
    const canAfford = userCredits >= pkg.creditsCost;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative"
        >
            {pkg.isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                    <Badge className="bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-lg gap-1">
                        <Star className="h-3 w-3 fill-white" />
                        Most Popular
                    </Badge>
                </div>
            )}
            <Card className={cn(
                "relative overflow-hidden transition-all hover:shadow-xl",
                pkg.isPopular
                    ? "border-2 border-violet-500 bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-950/30 dark:to-purple-950/30"
                    : "hover:border-primary/50"
            )}>
                <CardHeader className="pb-4">
                    <div className="flex items-center justify-between mb-2">
                        <CardTitle className="text-xl">{pkg.name}</CardTitle>
                        <Badge variant="secondary" className="text-green-600 bg-green-100 dark:bg-green-900/30">
                            Save {pkg.savings}%
                        </Badge>
                    </div>
                    <CardDescription>
                        {pkg.sessionsCount} sessions × {pkg.durationMinutes} minutes each
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Price */}
                    <div className="flex items-baseline gap-2">
                        <div className="flex items-center gap-1 text-3xl font-bold">
                            <Coins className="h-6 w-6 text-primary" />
                            {pkg.creditsCost}
                        </div>
                        <span className="text-muted-foreground line-through text-lg">
                            {savings.individualCost}
                        </span>
                    </div>

                    {/* Per session cost */}
                    <div className="text-sm text-muted-foreground">
                        {Math.round(pkg.creditsCost / pkg.sessionsCount)} credits per session
                    </div>

                    {/* Features */}
                    <ul className="space-y-2">
                        {pkg.features.map((feature, i) => (
                            <li key={i} className="flex items-center gap-2 text-sm">
                                <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                                <span>{feature}</span>
                            </li>
                        ))}
                    </ul>

                    {/* Purchase button */}
                    <Button
                        onClick={() => onPurchase(pkg)}
                        disabled={!canAfford || isPurchasing}
                        className={cn(
                            "w-full gap-2",
                            pkg.isPopular && "bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
                        )}
                    >
                        {isPurchasing ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Processing...
                            </>
                        ) : canAfford ? (
                            <>
                                <Gift className="h-4 w-4" />
                                Buy Package
                            </>
                        ) : (
                            <>
                                <Coins className="h-4 w-4" />
                                Need {pkg.creditsCost - userCredits} more credits
                            </>
                        )}
                    </Button>
                </CardContent>
            </Card>
        </motion.div>
    );
}

interface UserPackageCardProps {
    pkg: UserPackage;
}

function UserPackageCard({ pkg }: UserPackageCardProps) {
    const usagePercent = ((pkg.totalSessions - pkg.remainingSessions) / pkg.totalSessions) * 100;
    const isExpired = pkg.status === 'expired';
    const isExhausted = pkg.status === 'exhausted';

    return (
        <Card className={cn(
            "transition-all",
            isExpired && "opacity-60 border-red-200 dark:border-red-900",
            isExhausted && "opacity-80 border-muted"
        )}>
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Package className="h-5 w-5 text-primary" />
                        {pkg.packageName}
                    </CardTitle>
                    <Badge
                        variant={pkg.status === 'active' ? 'default' : 'secondary'}
                        className={cn(
                            pkg.status === 'active' && "bg-green-500",
                            pkg.status === 'expired' && "bg-red-500",
                            pkg.status === 'exhausted' && "bg-gray-500"
                        )}
                    >
                        {pkg.status}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Sessions remaining */}
                <div>
                    <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Sessions Used</span>
                        <span className="font-medium">
                            {pkg.totalSessions - pkg.remainingSessions} / {pkg.totalSessions}
                        </span>
                    </div>
                    <Progress value={usagePercent} className="h-2" />
                </div>

                {/* Details */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>{pkg.durationMinutes} min/session</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <Video className="h-4 w-4" />
                        <span>{pkg.remainingSessions} remaining</span>
                    </div>
                </div>

                {/* Expiration */}
                {pkg.status === 'active' && (
                    <div className="flex items-center gap-2 text-sm">
                        <Calendar className="h-4 w-4 text-amber-500" />
                        <span className="text-muted-foreground">
                            Expires {formatDistanceToNow(pkg.expiresAt, { addSuffix: true })}
                        </span>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export function PackageStore() {
    const router = useRouter();
    const { user } = useUser();
    const { toast } = useToast();

    const [packages, setPackages] = useState<ConsultationPackageTier[]>([]);
    const [userPackages, setUserPackages] = useState<UserPackage[]>([]);
    const [userCredits, setUserCredits] = useState(0);
    const [stats, setStats] = useState({
        totalPackagesPurchased: 0,
        totalSessionsUsed: 0,
        totalSessionsRemaining: 0,
        totalCreditsSaved: 0,
    });
    const [isLoading, setIsLoading] = useState(true);
    const [isPurchasing, setIsPurchasing] = useState(false);
    const [confirmDialog, setConfirmDialog] = useState<ConsultationPackageTier | null>(null);

    useEffect(() => {
        async function loadData() {
            if (!user?.uid) return;
            setIsLoading(true);

            try {
                const [pkgResult, userPkgResult, creditsResult, statsResult] = await Promise.all([
                    getAvailablePackagesAction(),
                    getUserPackagesAction(await getIdTokenOrThrow()),
                    getUserCreditsAction(await getIdTokenOrThrow()),
                    getPackageStatsAction(await getIdTokenOrThrow()),
                ]);

                setPackages(pkgResult);
                setUserPackages(userPkgResult.packages);
                setUserCredits(creditsResult.credits || 0);
                setStats(statsResult);
            } catch (error) {
                console.error('Error loading package data:', error);
            } finally {
                setIsLoading(false);
            }
        }

        loadData();
    }, [user?.uid]);

    const handlePurchase = async (pkg: ConsultationPackageTier) => {
        setConfirmDialog(pkg);
    };

    const confirmPurchase = async () => {
        if (!user?.uid || !confirmDialog) return;

        setIsPurchasing(true);
        try {
            const result = await purchasePackageAction(
                await getIdTokenOrThrow(),
                user.displayName || 'User',
                confirmDialog.id
            );

            if (result.success) {
                toast({
                    title: '🎉 Package Purchased!',
                    description: `You now have ${confirmDialog.sessionsCount} sessions ready to use.`,
                });

                // Refresh data
                const [userPkgResult, creditsResult, statsResult] = await Promise.all([
                    getUserPackagesAction(await getIdTokenOrThrow()),
                    getUserCreditsAction(await getIdTokenOrThrow()),
                    getPackageStatsAction(await getIdTokenOrThrow()),
                ]);
                setUserPackages(userPkgResult.packages);
                setUserCredits(creditsResult.credits || 0);
                setStats(statsResult);
            } else {
                toast({
                    title: 'Purchase Failed',
                    description: result.error || 'Something went wrong',
                    variant: 'destructive',
                });
            }
        } catch (error) {
            console.error('Purchase error:', error);
            toast({
                title: 'Error',
                description: 'Failed to complete purchase',
                variant: 'destructive',
            });
        } finally {
            setIsPurchasing(false);
            setConfirmDialog(null);
        }
    };

    const activePackages = userPackages.filter(p => p.status === 'active');
    const pastPackages = userPackages.filter(p => p.status !== 'active');

    return (
        <div className="space-y-8">
            {/* Header with Credits */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                        <Package className="h-6 w-6 text-primary" />
                        Consultation Packages
                    </h2>
                    <p className="text-muted-foreground">
                        Save up to 35% with bulk session packages
                    </p>
                </div>
                <Card className="px-4 py-2 flex items-center gap-3 bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-950/30 dark:to-yellow-950/30 border-amber-200 dark:border-amber-800">
                    <Coins className="h-5 w-5 text-amber-500" />
                    <div>
                        <p className="text-sm text-muted-foreground">Your Balance</p>
                        <p className="text-lg font-bold">{userCredits.toLocaleString()} credits</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => router.push('/credits')}>
                        Top Up
                    </Button>
                </Card>
            </div>

            {/* Stats */}
            {stats.totalPackagesPurchased > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="p-4 text-center">
                        <Package className="h-5 w-5 mx-auto mb-2 text-primary" />
                        <p className="text-2xl font-bold">{stats.totalPackagesPurchased}</p>
                        <p className="text-xs text-muted-foreground">Packages Bought</p>
                    </Card>
                    <Card className="p-4 text-center">
                        <Video className="h-5 w-5 mx-auto mb-2 text-blue-500" />
                        <p className="text-2xl font-bold">{stats.totalSessionsUsed}</p>
                        <p className="text-xs text-muted-foreground">Sessions Used</p>
                    </Card>
                    <Card className="p-4 text-center">
                        <Clock className="h-5 w-5 mx-auto mb-2 text-green-500" />
                        <p className="text-2xl font-bold">{stats.totalSessionsRemaining}</p>
                        <p className="text-xs text-muted-foreground">Sessions Remaining</p>
                    </Card>
                    <Card className="p-4 text-center">
                        <TrendingUp className="h-5 w-5 mx-auto mb-2 text-amber-500" />
                        <p className="text-2xl font-bold">{stats.totalCreditsSaved}</p>
                        <p className="text-xs text-muted-foreground">Credits Saved</p>
                    </Card>
                </div>
            )}

            {/* Active User Packages */}
            {activePackages.length > 0 && (
                <div>
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-primary" />
                        Your Active Packages
                    </h3>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {activePackages.map(pkg => (
                            <UserPackageCard key={pkg.id} pkg={pkg} />
                        ))}
                    </div>
                </div>
            )}

            {/* Available Packages */}
            <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Gift className="h-5 w-5 text-primary" />
                    Available Packages
                </h3>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {packages.map(pkg => (
                        <PackageCard
                            key={pkg.id}
                            pkg={pkg}
                            userCredits={userCredits}
                            onPurchase={handlePurchase}
                            isPurchasing={isPurchasing}
                        />
                    ))}
                </div>
            </div>

            {/* Past Packages */}
            {pastPackages.length > 0 && (
                <div>
                    <h3 className="text-lg font-semibold mb-4 text-muted-foreground">
                        Past Packages
                    </h3>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {pastPackages.map(pkg => (
                            <UserPackageCard key={pkg.id} pkg={pkg} />
                        ))}
                    </div>
                </div>
            )}

            {/* Purchase Confirmation Dialog */}
            <Dialog open={!!confirmDialog} onOpenChange={() => setConfirmDialog(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Confirm Purchase</DialogTitle>
                        <DialogDescription>
                            You're about to purchase the {confirmDialog?.name}
                        </DialogDescription>
                    </DialogHeader>
                    {confirmDialog && (
                        <div className="space-y-4 py-4">
                            <div className="p-4 rounded-xl bg-muted/50 space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Package</span>
                                    <span className="font-medium">{confirmDialog.name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Sessions</span>
                                    <span className="font-medium">{confirmDialog.sessionsCount} × {confirmDialog.durationMinutes} min</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Cost</span>
                                    <span className="font-medium flex items-center gap-1">
                                        <Coins className="h-4 w-4" />
                                        {confirmDialog.creditsCost} credits
                                    </span>
                                </div>
                                <div className="flex justify-between border-t pt-2">
                                    <span className="text-muted-foreground">Your Balance After</span>
                                    <span className="font-medium">
                                        {(userCredits - confirmDialog.creditsCost).toLocaleString()} credits
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmDialog(null)}>
                            Cancel
                        </Button>
                        <Button onClick={confirmPurchase} disabled={isPurchasing}>
                            {isPurchasing ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    Processing...
                                </>
                            ) : (
                                'Confirm Purchase'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
