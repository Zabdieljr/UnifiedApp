'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import {
    CreditWallet,
    CreditTransaction,
    CreditPackage,
    SubscriptionPlan,
    PaymentMethod,
    ConsultationStats,
    Achievement,
    CREDIT_PACKAGES,
    SUBSCRIPTION_PLANS,
    ACHIEVEMENTS,
} from '@/types/credits';
import { CreditWalletDisplay } from '@/components/credits/credit-wallet';
import { CreditStore } from '@/components/credits/credit-store';
import { CheckoutDialog } from '@/components/credits/checkout-dialog';
import { AchievementsDisplay } from '@/components/credits/achievements-display';
import { ConsultationTracker } from '@/components/credits/consultation-tracker';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Coins,
    ShoppingBag,
    Trophy,
    BarChart3,
    Sparkles,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { getIdTokenOrThrow } from '@/firebase/id-token';

// Mock data generators
function generateMockWallet(): CreditWallet {
    return {
        userId: 'current-user',
        balance: 245,
        lifetimeEarned: 1250,
        lifetimeSpent: 1005,
        bonusCredits: 35,
        expiringCredits: 50,
        expiringDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        lastTopUp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
    };
}

function generateMockTransactions(): CreditTransaction[] {
    const now = Date.now();
    return [
        {
            id: 'tx-1',
            userId: 'current-user',
            type: 'purchase',
            amount: 165,
            balance: 245,
            description: 'Purchased Plus Pack',
            metadata: { packageId: 'plus' },
            createdAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
        },
        {
            id: 'tx-2',
            userId: 'current-user',
            type: 'consultation',
            amount: -60,
            balance: 80,
            description: 'Strategy Review with Dr. Sarah Chen',
            metadata: { consultationId: 'consult-1', consultantId: 'consultant-1' },
            createdAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
        },
        {
            id: 'tx-3',
            userId: 'current-user',
            type: 'bonus',
            amount: 20,
            balance: 140,
            description: 'Weekly streak bonus',
            createdAt: new Date(now - 5 * 24 * 60 * 60 * 1000),
        },
        {
            id: 'tx-4',
            userId: 'current-user',
            type: 'achievement',
            amount: 15,
            balance: 120,
            description: 'Achievement: Five Star Giver',
            metadata: { achievementId: 'top-rated' },
            createdAt: new Date(now - 7 * 24 * 60 * 60 * 1000),
        },
        {
            id: 'tx-5',
            userId: 'current-user',
            type: 'consultation',
            amount: -45,
            balance: 105,
            description: 'Tech Review with Marcus Johnson',
            metadata: { consultationId: 'consult-2', consultantId: 'consultant-2' },
            createdAt: new Date(now - 10 * 24 * 60 * 60 * 1000),
        },
    ];
}

function generateMockStats(): ConsultationStats {
    return {
        totalConsultations: 24,
        totalMinutes: 720,
        thisMonthConsultations: 6,
        averageRating: 4.8,
        topConsultants: ['consultant-1', 'consultant-2', 'consultant-3'],
        streak: 12,
        achievements: [
            { ...ACHIEVEMENTS[0], unlockedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
            { ...ACHIEVEMENTS[3], unlockedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
            { ...ACHIEVEMENTS[5], unlockedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        ],
    };
}

function generateMockPaymentMethods(): PaymentMethod[] {
    return [
        {
            id: 'pm-1',
            type: 'card',
            brand: 'visa',
            last4: '4242',
            expiryMonth: 12,
            expiryYear: 2026,
            isDefault: true,
        },
        {
            id: 'pm-2',
            type: 'card',
            brand: 'mastercard',
            last4: '8888',
            expiryMonth: 6,
            expiryYear: 2025,
            isDefault: false,
        },
    ];
}

export default function CreditsPage() {
    const router = useRouter();
    const { user } = useUser();
    const { toast } = useToast();

    const [isLoading, setIsLoading] = useState(true);
    const [wallet, setWallet] = useState<CreditWallet | null>(null);
    const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
    const [stats, setStats] = useState<ConsultationStats | null>(null);
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);

    // Checkout state
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [selectedPackage, setSelectedPackage] = useState<CreditPackage | undefined>();
    const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | undefined>();
    const [isYearly, setIsYearly] = useState(false);
    const [activeTab, setActiveTab] = useState('overview');

    // Load data
    useEffect(() => {
        const loadData = async () => {
            if (!user) return;
            setIsLoading(true);

            try {
                // Import dynamically or use actions
                const { getWalletAction, getTransactionsAction, getConsultationStatsAction, getPaymentMethodsAction } = await import('@/app/actions/credit-actions');

                const [walletData, txData, statsData, pmData] = await Promise.all([
                    getWalletAction(await getIdTokenOrThrow()),
                    getTransactionsAction(await getIdTokenOrThrow()),
                    getConsultationStatsAction(await getIdTokenOrThrow()),
                    getPaymentMethodsAction(await getIdTokenOrThrow())
                ]);

                setWallet(walletData);
                setTransactions(txData);
                setStats(statsData);
                setPaymentMethods(pmData);
            } catch (error) {
                console.error("Failed to load credit data", error);
                toast({
                    title: "Error",
                    description: "Failed to load credit information",
                    variant: "destructive"
                });
            } finally {
                setIsLoading(false);
            }
        };
        loadData();
    }, [user]);

    const handlePurchasePackage = (pkg: CreditPackage) => {
        setSelectedPackage(pkg);
        setSelectedPlan(undefined);
        setCheckoutOpen(true);
    };

    const handleSubscribe = (plan: SubscriptionPlan) => {
        setSelectedPlan(plan);
        setSelectedPackage(undefined);
        setCheckoutOpen(true);
    };

    const handleCheckoutComplete = (newBalance?: number) => {
        if (selectedPackage && wallet) {
            const updatedBalance = newBalance ?? (wallet.balance + selectedPackage.credits + selectedPackage.bonusCredits);
            setWallet({ ...wallet, balance: updatedBalance });

            const newTx: CreditTransaction = {
                id: `tx-${Date.now()}`,
                userId: 'current-user',
                type: 'purchase',
                amount: selectedPackage.credits + selectedPackage.bonusCredits,
                balance: updatedBalance,
                description: `Purchased ${selectedPackage.name} Pack`,
                metadata: { packageId: selectedPackage.id },
                createdAt: new Date(),
            };
            setTransactions([newTx, ...transactions]);
        }

        toast({
            title: 'Success!',
            description: selectedPackage
                ? `${selectedPackage.credits + selectedPackage.bonusCredits} credits added to your wallet`
                : `Subscribed to ${selectedPlan?.name} plan`,
        });
    };

    if (isLoading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-48 rounded-2xl" />
                <div className="grid gap-4 md:grid-cols-4">
                    {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
                </div>
            </div>
        );
    }

    return (
        <RoleBasedGuard feature="Credits">
            <div className="space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                                <Coins className="h-5 w-5 text-white" />
                            </div>
                            Credits & Billing
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Manage your credits, subscriptions, and achievements
                        </p>
                    </div>
                </div>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                    <TabsList>
                        <TabsTrigger value="overview" className="gap-2">
                            <Sparkles className="h-4 w-4" />
                            Overview
                        </TabsTrigger>
                        <TabsTrigger value="shop" className="gap-2">
                            <ShoppingBag className="h-4 w-4" />
                            Buy Credits
                        </TabsTrigger>
                        <TabsTrigger value="stats" className="gap-2">
                            <BarChart3 className="h-4 w-4" />
                            My Stats
                        </TabsTrigger>
                        <TabsTrigger value="achievements" className="gap-2">
                            <Trophy className="h-4 w-4" />
                            Achievements
                        </TabsTrigger>
                    </TabsList>

                    {/* Overview Tab */}
                    <TabsContent value="overview" className="space-y-6">
                        <div className="grid gap-6 lg:grid-cols-2">
                            {/* Wallet */}
                            {wallet && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                >
                                    <CreditWalletDisplay
                                        wallet={wallet}
                                        transactions={transactions}
                                        onTopUp={() => setActiveTab('shop')}
                                        onViewHistory={() => { }}
                                    />
                                </motion.div>
                            )}

                            {/* Quick stats */}
                            {stats && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.1 }}
                                    className="space-y-4"
                                >
                                    <AchievementsDisplay
                                        unlockedAchievements={stats.achievements}
                                    />
                                </motion.div>
                            )}
                        </div>
                    </TabsContent>

                    {/* Shop Tab */}
                    <TabsContent value="shop">
                        <CreditStore
                            currentBalance={wallet?.balance ?? 0}
                            onPurchasePackage={handlePurchasePackage}
                            onSubscribe={handleSubscribe}
                            currentSubscription="free"
                        />
                    </TabsContent>

                    {/* Stats Tab */}
                    <TabsContent value="stats">
                        {stats && <ConsultationTracker stats={stats} monthlyGoal={10} />}
                    </TabsContent>

                    {/* Achievements Tab */}
                    <TabsContent value="achievements">
                        {stats && (
                            <AchievementsDisplay
                                unlockedAchievements={stats.achievements}
                                inProgressAchievements={ACHIEVEMENTS.filter(
                                    a => !stats.achievements.find(ua => ua.id === a.id)
                                ).slice(0, 4).map(a => ({ ...a, progress: Math.floor(Math.random() * 70) + 10 }))}
                                showAll
                            />
                        )}
                    </TabsContent>
                </Tabs>

                {/* Checkout Dialog */}
                <CheckoutDialog
                    isOpen={checkoutOpen}
                    onClose={() => setCheckoutOpen(false)}
                    package={selectedPackage}
                    plan={selectedPlan}
                    isYearly={isYearly}
                    savedPaymentMethods={paymentMethods}
                    onComplete={handleCheckoutComplete}
                />
            </div>
        </RoleBasedGuard>
    );
}
