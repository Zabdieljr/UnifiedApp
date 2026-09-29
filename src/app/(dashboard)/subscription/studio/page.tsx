'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import {
    Crown,
    Plus,
    Settings,
    BarChart3,
    Users,
    DollarSign,
    TrendingUp,
    TrendingDown,
    Edit,
    Trash2,
    Copy,
    Eye,
    EyeOff,
    Sparkles,
    Gift,
    Percent,
    Calendar,
    Check,
    X,
    ArrowUpRight,
    ChevronRight,
    Zap,
    Shield,
    Clock,
    Star,
    Target,
    Layers,
    GripVertical,
    Loader2,
    RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { FeatureMatrix } from '@/components/subscription/feature-matrix';
import { FeatureAssignmentEditor, FeatureCountBadge } from '@/components/subscription/feature-assignment-editor';
import { SubscriptionInsightCard } from '@/components/subscription/subscription-insight-card';
import { TierComparisonSlider } from '@/components/subscription/tier-comparison-slider';
import { PLATFORM_FEATURES, canAccessFeature, SubscriptionTierId } from '@/types/subscription';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import {
    getPlansAction,
    createPlanAction,
    updatePlanAction,
    togglePlanStatusAction,
    deletePlanAction,
    seedDefaultPlansAction,
    PlanRecord,
} from '@/app/actions/plan-actions';
import {
    getSubscriptionStatsAction,
    getPromotionsAction,
    getRecentSubscribersAction,
    togglePromotionAction,
    createPromotionAction,
    getConversionFunnelAction,
    getSubscriptionStatsWithTrendsAction,
    Promotion,
    RecentSubscriber,
    ConversionFunnelData,
    TrendComparison,
} from '@/app/actions/subscription-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

// Plan type for UI (compatible with both mock and real data)
type PlanUI = {
    id: string;
    name: string;
    icon: string;
    monthlyPrice: number;
    yearlyPrice: number;
    isActive: boolean;
    subscriberCount: number;
    features: string[];
    color?: string;
    badge?: string;
    recommended?: boolean;
    tagline?: string;
    gradient?: string;
};

// Color mapping for tiers
const TIER_COLORS: Record<string, string> = {
    seed: '#6B7280',
    sprout: '#10B981',
    bloom: '#8B5CF6',
    harvest: '#F59E0B',
};


// Tier Card Component
function TierCard({
    tier,
    onEdit,
    onToggle,
    onEditFeatures,
    onDelete,
    isDeleting,
}: {
    tier: PlanUI;
    onEdit: () => void;
    onToggle: () => void;
    onEditFeatures: () => void;
    onDelete: () => void;
    isDeleting: boolean;
}) {
    // Count features for this tier
    const featureCount = PLATFORM_FEATURES.filter(f =>
        canAccessFeature(tier.id as SubscriptionTierId, f.requiredTier)
    ).length;

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="group"
        >
            <Card className={cn(
                "relative overflow-hidden transition-all",
                !tier.isActive && "opacity-60"
            )}>
                <div
                    className="absolute top-0 left-0 right-0 h-1"
                    style={{ backgroundColor: tier.color }}
                />
                <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <span className="text-3xl">{tier.icon}</span>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="font-semibold">{tier.name}</h3>
                                    {tier.badge && (
                                        <Badge variant="secondary" className="text-xs">
                                            {tier.badge}
                                        </Badge>
                                    )}
                                    {tier.recommended && (
                                        <Badge className="bg-violet-500/10 text-violet-600 border-violet-500/20 text-xs">
                                            <Star className="h-3 w-3 mr-1" />
                                            Recommended
                                        </Badge>
                                    )}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {tier.subscriberCount.toLocaleString()} subscribers
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            {tier.subscriberCount === 0 && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                    onClick={onDelete}
                                    disabled={isDeleting}
                                >
                                    {isDeleting ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Trash2 className="h-4 w-4" />
                                    )}
                                </Button>
                            )}
                            <Switch checked={tier.isActive} onCheckedChange={onToggle} />
                        </div>
                    </div>

                    <div className="flex items-baseline gap-1 mb-3">
                        <span className="text-2xl font-bold">
                            ${tier.monthlyPrice.toFixed(2)}
                        </span>
                        <span className="text-muted-foreground">/mo</span>
                        {tier.yearlyPrice > 0 && (
                            <span className="text-sm text-muted-foreground ml-2">
                                (${tier.yearlyPrice.toFixed(2)}/yr)
                            </span>
                        )}
                    </div>

                    {/* Feature count badge */}
                    <Badge
                        variant="outline"
                        className="mb-3 cursor-pointer hover:bg-muted"
                        onClick={onEditFeatures}
                    >
                        <Layers className="h-3 w-3 mr-1" />
                        {featureCount} features
                    </Badge>

                    <div className="space-y-1 mb-4">
                        {tier.features.slice(0, 3).map((feature, i) => (
                            <div key={i} className="flex items-center gap-2 text-sm">
                                <Check className="h-3 w-3 text-green-600" />
                                <span>{feature}</span>
                            </div>
                        ))}
                        {tier.features.length > 3 && (
                            <p className="text-xs text-muted-foreground pl-5">
                                +{tier.features.length - 3} more features
                            </p>
                        )}
                    </div>

                    <div className="flex gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                        <Button size="sm" variant="outline" onClick={onEdit} className="flex-1 gap-1">
                            <Edit className="h-3 w-3" />
                            Edit
                        </Button>
                        <Button size="sm" variant="outline" onClick={onEditFeatures} className="flex-1 gap-1">
                            <Layers className="h-3 w-3" />
                            Features
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}

// Promo Card Component
function PromoCard({ promo, onToggle }: { promo: Promotion; onToggle: (id: string, isActive: boolean) => void }) {
    const usagePercent = (promo.usageCount / promo.maxUses) * 100;
    const isExpired = promo.validUntil < new Date();

    return (
        <Card className={cn(!promo.isActive && "opacity-60")}>
            <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono text-sm">
                            {promo.code}
                        </Badge>
                        {promo.firstTimeOnly && (
                            <Badge variant="secondary" className="text-xs">
                                First-time only
                            </Badge>
                        )}
                    </div>
                    <Switch checked={promo.isActive} onCheckedChange={(checked) => onToggle(promo.id, checked)} />
                </div>

                <div className="flex items-center gap-4 mb-3">
                    <div className="flex items-center gap-1 text-green-600">
                        <Percent className="h-4 w-4" />
                        <span className="font-bold">{promo.discount}% off</span>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground text-sm">
                        <Calendar className="h-4 w-4" />
                        <span>
                            {isExpired ? 'Expired' : `Until ${format(promo.validUntil, 'MMM d, yyyy')}`}
                        </span>
                    </div>
                </div>

                <div>
                    <div className="flex justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Usage</span>
                        <span>{promo.usageCount} / {promo.maxUses}</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
                            style={{ width: `${usagePercent}%` }}
                        />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

export default function SubscriptionStudioPage() {
    const { toast } = useToast();
    const [tiers, setTiers] = useState<PlanUI[]>([]);
    const [promotions, setPromotions] = useState<Promotion[]>([]);
    const [recentSubscribers, setRecentSubscribers] = useState<RecentSubscriber[]>([]);
    const [conversionFunnel, setConversionFunnel] = useState<ConversionFunnelData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showTierEditor, setShowTierEditor] = useState(false);
    const [editingTier, setEditingTier] = useState<PlanUI | null>(null);
    const [isSavingTier, setIsSavingTier] = useState(false);
    const [tierForm, setTierForm] = useState({ name: '', icon: '📦', monthlyPrice: 0, yearlyPrice: 0, tagline: '', recommended: false });
    const [showFeatureEditor, setShowFeatureEditor] = useState(false);
    const [featureEditingTier, setFeatureEditingTier] = useState<{ id: SubscriptionTierId; name: string } | null>(null);
    const [showPromoCreator, setShowPromoCreator] = useState(false);
    const [isCreatingPromo, setIsCreatingPromo] = useState(false);
    const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null);
    const [stats, setStats] = useState({
        activeSubscribers: 0,
        monthlyRevenue: 0, // in cents
        avgRevenuePerUser: 0, // in cents
        churnRate: 0,
        activeChange: '+0%', // Dynamic change calc not implemented yet, using placeholder
        revenueChange: '+0%',
        avgRevenueChange: '+0%',
        churnChange: '-0%',
    });

    const [newPromo, setNewPromo] = useState({
        code: '',
        discount: 10,
        type: 'percentage' as 'percentage' | 'fixed',
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        maxUses: 100,
        firstTimeOnly: false,
        description: '',
    });

    // Fetch all data on mount
    useEffect(() => {
        async function loadData() {
            setIsLoading(true);
            try {
                const idToken = await getIdTokenOrThrow();
                const [plans, promos, subscribers, subscriptionStats, funnel, trends] = await Promise.all([
                    getPlansAction(),
                    getPromotionsAction(idToken),
                    getRecentSubscribersAction(idToken, 5),
                    getSubscriptionStatsAction(idToken),
                    getConversionFunnelAction(idToken),
                    getSubscriptionStatsWithTrendsAction(idToken),
                ]);

                // Set conversion funnel data
                setConversionFunnel(funnel);

                // Map plans to PlanUI format
                setTiers(plans.map(p => ({
                    ...p,
                    features: p.features.map((f: { name: string }) => f.name),
                    color: TIER_COLORS[p.id] || '#6B7280',
                })));

                setPromotions(promos);
                setRecentSubscribers(subscribers);

                // Get paid subscribers count from conversion funnel for consistency
                const paidFromFunnel = funnel.find(f => f.stage === 'Converted to Paid')?.count || 0;
                const freeFromFunnel = funnel.find(f => f.stage === 'Free Sign-ups')?.count || 0;
                const allSubscribers = paidFromFunnel + freeFromFunnel;

                setStats({
                    activeSubscribers: paidFromFunnel, // Use funnel data for consistency
                    monthlyRevenue: trends.monthlyRevenue.current,
                    avgRevenuePerUser: paidFromFunnel > 0 ? Math.round(trends.monthlyRevenue.current / paidFromFunnel) : 0,
                    churnRate: trends.churnRate.current,
                    activeChange: paidFromFunnel > 0 ? `+${paidFromFunnel}` : '+0%',
                    revenueChange: trends.monthlyRevenue.changePercent,
                    avgRevenueChange: trends.avgRevenuePerUser.changePercent,
                    churnChange: trends.churnRate.changePercent,
                });
            } catch (error) {
                console.error('Failed to load data:', error);
                toast({ variant: 'destructive', title: 'Error', description: 'Failed to load studio data' });
            } finally {
                setIsLoading(false);
            }
        }
        loadData();
    }, [toast]);

    const handleNewTier = () => {
        setEditingTier(null); // null = create mode
        setTierForm({ name: '', icon: '📦', monthlyPrice: 0, yearlyPrice: 0, tagline: '', recommended: false });
        setShowTierEditor(true);
    };

    const handleEditTier = (tier: PlanUI) => {
        setEditingTier(tier);
        setTierForm({
            name: tier.name,
            icon: tier.icon,
            monthlyPrice: tier.monthlyPrice,
            yearlyPrice: tier.yearlyPrice,
            tagline: tier.tagline || '',
            recommended: tier.recommended || false,
        });
        setShowTierEditor(true);
    };

    const handleSaveTier = async () => {
        if (!tierForm.name.trim()) {
            toast({ variant: 'destructive', title: 'Error', description: 'Tier name is required' });
            return;
        }
        setIsSavingTier(true);
        try {
            if (editingTier) {
                // Update existing
                const result = await updatePlanAction(await getIdTokenOrThrow(), editingTier.id, {
                    name: tierForm.name,
                    icon: tierForm.icon,
                    monthlyPrice: tierForm.monthlyPrice,
                    yearlyPrice: tierForm.yearlyPrice,
                    tagline: tierForm.tagline,
                    recommended: tierForm.recommended,
                });
                if (result.success) {
                    setTiers(prev => prev.map(t =>
                        t.id === editingTier.id
                            ? { ...t, name: tierForm.name, icon: tierForm.icon, monthlyPrice: tierForm.monthlyPrice, yearlyPrice: tierForm.yearlyPrice, tagline: tierForm.tagline, recommended: tierForm.recommended }
                            : t
                    ));
                    toast({ title: 'Tier updated successfully' });
                } else {
                    toast({ variant: 'destructive', title: 'Error', description: result.error });
                }
            } else {
                // Create new
                const result = await createPlanAction(await getIdTokenOrThrow(), {
                    name: tierForm.name,
                    icon: tierForm.icon,
                    monthlyPrice: tierForm.monthlyPrice,
                    yearlyPrice: tierForm.yearlyPrice,
                    tagline: tierForm.tagline,
                    recommended: tierForm.recommended,
                    isActive: true,
                    sortOrder: tiers.length,
                    features: [],
                });
                if (result.success) {
                    // Reload plans to get the new ID
                    const plans = await getPlansAction();
                    setTiers(plans.map(p => ({
                        ...p,
                        features: p.features.map((f: { name: string }) => f.name),
                        color: TIER_COLORS[p.id] || '#6B7280',
                    })));
                    toast({ title: 'New tier created!' });
                } else {
                    toast({ variant: 'destructive', title: 'Error', description: result.error });
                }
            }
            setShowTierEditor(false);
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error', description: error.message });
        } finally {
            setIsSavingTier(false);
        }
    };

    const handleEditFeatures = (tier: PlanUI) => {
        setFeatureEditingTier({ id: tier.id as SubscriptionTierId, name: tier.name });
        setShowFeatureEditor(true);
    };

    const handleDeleteTier = async (planId: string) => {
        if (!window.confirm('Are you sure you want to delete this plan? This action cannot be undone.')) {
            return;
        }

        setDeletingPlanId(planId);
        try {
            const result = await deletePlanAction(await getIdTokenOrThrow(), planId);
            if (result.success) {
                setTiers(prev => prev.filter(t => t.id !== planId));
                toast({ title: 'Plan deleted successfully' });
            } else {
                toast({ variant: 'destructive', title: 'Error', description: result.error });
            }
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error', description: error.message });
        } finally {
            setDeletingPlanId(null);
        }
    };

    const handleToggleTier = async (tierId: string) => {
        const tier = tiers.find(t => t.id === tierId);
        if (!tier) return;

        // Optimistic update
        setTiers(prev => prev.map(t =>
            t.id === tierId ? { ...t, isActive: !t.isActive } : t
        ));

        const result = await togglePlanStatusAction(await getIdTokenOrThrow(), tierId, !tier.isActive);
        if (result.success) {
            toast({ title: 'Tier updated' });
        } else {
            // Revert on failure
            setTiers(prev => prev.map(t =>
                t.id === tierId ? { ...t, isActive: tier.isActive } : t
            ));
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    const handleTogglePromotion = async (promoId: string, isActive: boolean) => {
        const promo = promotions.find(p => p.id === promoId);
        if (!promo) return;

        // Optimistic update
        setPromotions(prev => prev.map(p =>
            p.id === promoId ? { ...p, isActive } : p
        ));

        const result = await togglePromotionAction(await getIdTokenOrThrow(), promoId, isActive);
        if (result.success) {
            toast({ title: isActive ? 'Promotion activated' : 'Promotion deactivated' });
        } else {
            // Revert on failure
            setPromotions(prev => prev.map(p =>
                p.id === promoId ? { ...p, isActive: promo.isActive } : p
            ));
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }
    };

    const handleCreatePromotion = async () => {
        if (!newPromo.code.trim()) {
            toast({ variant: 'destructive', title: 'Error', description: 'Promo code is required' });
            return;
        }

        setIsCreatingPromo(true);
        try {
            const result = await createPromotionAction(await getIdTokenOrThrow(), {
                code: newPromo.code.toUpperCase(),
                discount: newPromo.discount,
                type: newPromo.type,
                validUntil: newPromo.validUntil,
                maxUses: newPromo.maxUses,
                isActive: true,
                firstTimeOnly: newPromo.firstTimeOnly,
                description: newPromo.description,
            });

            if (result.success) {
                toast({ title: 'Promotion created successfully' });
                setShowPromoCreator(false);
                // Reset form
                setNewPromo({
                    code: '',
                    discount: 10,
                    type: 'percentage',
                    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                    maxUses: 100,
                    firstTimeOnly: false,
                    description: '',
                });
                // Reload promotions
                const promos = await getPromotionsAction(await getIdTokenOrThrow());
                setPromotions(promos);
            } else {
                toast({ variant: 'destructive', title: 'Error', description: result.error });
            }
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error', description: error.message });
        } finally {
            setIsCreatingPromo(false);
        }
    };

    const totalRevenue = stats.monthlyRevenue / 100; // Convert cents to dollars for display logic if needed (but currently using pre-formatted stats from state)

    // Derived stats for UI with Jobs-inspired enhancements
    const uiStats = [
        {
            label: 'Active Subscribers',
            value: stats.activeSubscribers.toLocaleString(),
            change: stats.activeChange,
            trend: 'up' as const,
            icon: Users,
            gradient: 'purple' as const,
            insight: 'Growing steadily with strong retention',
        },
        {
            label: 'Monthly Revenue',
            value: `$${(stats.monthlyRevenue / 100).toLocaleString()}`,
            change: stats.revenueChange,
            trend: 'up' as const,
            icon: DollarSign,
            gradient: 'green' as const,
            insight: 'Revenue growing with subscriber base',
        },
        {
            label: 'Avg. Revenue/User',
            value: `$${(stats.avgRevenuePerUser / 100).toFixed(2)}`,
            change: stats.avgRevenueChange,
            trend: 'up' as const,
            icon: TrendingUp,
            gradient: 'blue' as const,
            insight: 'Higher tier adoption increasing ARPU',
        },
        {
            label: 'Churn Rate',
            value: `${stats.churnRate}%`,
            change: stats.churnChange,
            trend: 'down' as const,
            icon: TrendingDown,
            gradient: 'rose' as const,
            insight: 'Lower churn means happier users',
        },
    ];

    return (
        <RoleBasedGuard feature="Users">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center">
                                <Crown className="h-5 w-5 text-white" />
                            </div>
                            Subscription Studio
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Manage plans, pricing, and promotions
                        </p>
                    </div>

                    <div className="flex gap-2">
                        <Link href="/subscription/studio/settings">
                            <Button variant="outline" className="gap-2">
                                <Settings className="h-4 w-4" />
                                Settings
                            </Button>
                        </Link>
                        <Button className="gap-2 bg-gradient-to-r from-violet-600 to-purple-600" onClick={handleNewTier}>
                            <Plus className="h-4 w-4" />
                            New Tier
                        </Button>
                    </div>
                </div>

                {/* Stats - Steve Jobs-inspired Insight Cards */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {uiStats.map((stat, i) => (
                        <SubscriptionInsightCard
                            key={stat.label}
                            title={stat.label}
                            value={stat.value}
                            change={stat.change}
                            trend={stat.trend}
                            icon={stat.icon}
                            gradient={stat.gradient}
                            delay={i * 0.1}
                            insight={stat.insight}
                        />
                    ))}
                </div>

                {/* Tabs */}
                <Tabs defaultValue="tiers" className="space-y-6">
                    <TabsList className="bg-muted/50 p-1">
                        <TabsTrigger value="tiers" className="gap-2">
                            <Layers className="h-4 w-4" />
                            Subscription Tiers
                        </TabsTrigger>
                        <TabsTrigger value="promotions" className="gap-2">
                            <Gift className="h-4 w-4" />
                            Promotions
                        </TabsTrigger>
                        <TabsTrigger value="subscribers" className="gap-2">
                            <Users className="h-4 w-4" />
                            Subscribers
                        </TabsTrigger>
                        <TabsTrigger value="analytics" className="gap-2">
                            <BarChart3 className="h-4 w-4" />
                            Analytics
                        </TabsTrigger>
                    </TabsList>

                    {/* Tiers Tab */}
                    <TabsContent value="tiers" className="space-y-6">
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            {tiers.map((tier) => (
                                <TierCard
                                    key={tier.id}
                                    tier={tier}
                                    onEdit={() => handleEditTier(tier)}
                                    onToggle={() => handleToggleTier(tier.id)}
                                    onEditFeatures={() => handleEditFeatures(tier)}
                                    onDelete={() => handleDeleteTier(tier.id)}
                                    isDeleting={deletingPlanId === tier.id}
                                />
                            ))}
                        </div>

                        {/* Feature Matrix - Using proper component */}
                        <FeatureMatrix />
                    </TabsContent>

                    {/* Promotions Tab */}
                    <TabsContent value="promotions" className="space-y-6">
                        <div className="flex justify-between items-center">
                            <div>
                                <h3 className="text-lg font-semibold">Active Promotions</h3>
                                <p className="text-sm text-muted-foreground">
                                    {promotions.filter(p => p.isActive).length} active codes
                                </p>
                            </div>
                            <Button className="gap-2" onClick={() => setShowPromoCreator(true)}>
                                <Plus className="h-4 w-4" />
                                Create Promotion
                            </Button>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {promotions.map(promo => (
                                <PromoCard key={promo.id} promo={promo} onToggle={handleTogglePromotion} />
                            ))}
                        </div>
                    </TabsContent>

                    {/* Subscribers Tab */}
                    <TabsContent value="subscribers" className="space-y-6">
                        <Card>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="text-lg">Recent Subscribers</CardTitle>
                                        <CardDescription>Latest subscription activity</CardDescription>
                                    </div>
                                    <Button variant="outline" size="sm">
                                        View All
                                        <ChevronRight className="h-4 w-4 ml-1" />
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {recentSubscribers.map(sub => (
                                        <div
                                            key={sub.id}
                                            className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-medium">
                                                    {sub.name[0]}
                                                </div>
                                                <div>
                                                    <p className="font-medium">{sub.name}</p>
                                                    <p className="text-sm text-muted-foreground">{sub.email}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <Badge variant="secondary">{sub.tier}</Badge>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {format(sub.date, 'h:mm a')}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Analytics Tab */}
                    <TabsContent value="analytics" className="space-y-6">
                        <div className="grid gap-6 md:grid-cols-2">
                            {/* Revenue by Tier */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Revenue by Tier</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {tiers.filter(t => t.monthlyPrice > 0).map(tier => {
                                            const revenue = tier.subscriberCount * tier.monthlyPrice;
                                            const percent = (revenue / totalRevenue) * 100;
                                            return (
                                                <div key={tier.id}>
                                                    <div className="flex justify-between mb-1">
                                                        <span className="flex items-center gap-2">
                                                            {tier.icon} {tier.name}
                                                        </span>
                                                        <span className="font-medium">${revenue.toLocaleString()}</span>
                                                    </div>
                                                    <div className="h-3 bg-muted rounded-full overflow-hidden">
                                                        <motion.div
                                                            initial={{ width: 0 }}
                                                            animate={{ width: `${percent}%` }}
                                                            className="h-full"
                                                            style={{ backgroundColor: tier.color }}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Conversion Funnel */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Conversion Funnel</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {conversionFunnel.length > 0 ? (
                                            conversionFunnel.map((stage, i) => (
                                                <div key={stage.stage} className="flex items-center gap-4">
                                                    <div className="w-36 text-sm font-medium">{stage.stage}</div>
                                                    <div className="flex-1 h-10 bg-muted rounded-lg overflow-hidden">
                                                        <motion.div
                                                            initial={{ width: 0 }}
                                                            animate={{ width: `${stage.percent}%` }}
                                                            transition={{ delay: i * 0.15, type: 'spring', stiffness: 100 }}
                                                            className="h-full bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 flex items-center justify-end pr-3 shadow-lg"
                                                        >
                                                            <span className="text-sm text-white font-bold drop-shadow-md">
                                                                {stage.count.toLocaleString()}
                                                            </span>
                                                        </motion.div>
                                                    </div>
                                                    <div className="w-14 text-sm font-semibold text-right">
                                                        {stage.percent}%
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="space-y-3">
                                                {[1, 2, 3, 4].map((i) => (
                                                    <Skeleton key={i} className="h-10 w-full" />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Tier Comparison Slider - Steve Jobs-inspired */}
                        {tiers.length >= 2 && (
                            <Card className="overflow-hidden">
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Sparkles className="h-5 w-5 text-amber-500" />
                                        Compare Plans
                                    </CardTitle>
                                    <CardDescription>
                                        Drag to compare any two subscription tiers side by side
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <TierComparisonSlider
                                        tiers={tiers.map(t => ({
                                            ...t,
                                            features: (t.features || []).map((f: string) => ({
                                                name: f,
                                                included: true,
                                            })),
                                        }))}
                                    />
                                </CardContent>
                            </Card>
                        )}
                    </TabsContent>
                </Tabs>

                {/* Tier Editor Dialog (Create / Edit) */}
                <Dialog open={showTierEditor} onOpenChange={setShowTierEditor}>
                    <DialogContent className="max-w-2xl">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center text-lg">
                                    {tierForm.icon || '📦'}
                                </div>
                                {editingTier ? `Edit ${editingTier.name}` : 'Create New Tier'}
                            </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Tier Name</Label>
                                    <Input
                                        placeholder="e.g., Pro, Enterprise"
                                        value={tierForm.name}
                                        onChange={(e) => setTierForm(prev => ({ ...prev, name: e.target.value }))}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Icon (emoji)</Label>
                                    <Input
                                        placeholder="📦"
                                        value={tierForm.icon}
                                        onChange={(e) => setTierForm(prev => ({ ...prev, icon: e.target.value }))}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Tagline</Label>
                                <Input
                                    placeholder="A short description for this tier"
                                    value={tierForm.tagline}
                                    onChange={(e) => setTierForm(prev => ({ ...prev, tagline: e.target.value }))}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Monthly Price ($)</Label>
                                    <Input
                                        type="number"
                                        min={0}
                                        step={0.01}
                                        value={tierForm.monthlyPrice}
                                        onChange={(e) => setTierForm(prev => ({ ...prev, monthlyPrice: Number(e.target.value) }))}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Yearly Price ($)</Label>
                                    <Input
                                        type="number"
                                        min={0}
                                        step={0.01}
                                        value={tierForm.yearlyPrice}
                                        onChange={(e) => setTierForm(prev => ({ ...prev, yearlyPrice: Number(e.target.value) }))}
                                    />
                                </div>
                            </div>

                            {/* Features section — only show for existing tiers */}
                            {editingTier && (
                                <div className="space-y-2">
                                    <Label>Features</Label>
                                    <div className="border border-border rounded-lg p-4 bg-muted/30">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                                    <Layers className="h-5 w-5 text-primary" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">
                                                        {PLATFORM_FEATURES.filter(f =>
                                                            canAccessFeature(editingTier.id as SubscriptionTierId, f.requiredTier)
                                                        ).length} features assigned
                                                    </p>
                                                    <p className="text-sm text-muted-foreground">
                                                        Click to manage feature access
                                                    </p>
                                                </div>
                                            </div>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                    setFeatureEditingTier({ id: editingTier.id as SubscriptionTierId, name: editingTier.name });
                                                    setShowFeatureEditor(true);
                                                }}
                                            >
                                                <Edit className="h-4 w-4 mr-2" />
                                                Edit Features
                                            </Button>
                                        </div>
                                        <div className="mt-3 pt-3 border-t border-border/50">
                                            <div className="flex flex-wrap gap-1">
                                                {editingTier.features.slice(0, 5).map((feature, i) => (
                                                    <Badge key={i} variant="secondary" className="text-xs">
                                                        {feature}
                                                    </Badge>
                                                ))}
                                                {editingTier.features.length > 5 && (
                                                    <Badge variant="outline" className="text-xs">
                                                        +{editingTier.features.length - 5} more
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <Switch
                                        checked={tierForm.recommended}
                                        onCheckedChange={(checked) => setTierForm(prev => ({ ...prev, recommended: checked }))}
                                    />
                                    <Label>Mark as Recommended</Label>
                                </div>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setShowTierEditor(false)}>
                                Cancel
                            </Button>
                            <Button
                                onClick={handleSaveTier}
                                disabled={isSavingTier}
                                className="bg-gradient-to-r from-violet-600 to-purple-600"
                            >
                                {isSavingTier && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                {editingTier ? 'Save Changes' : 'Create Tier'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Feature Assignment Editor */}
                {featureEditingTier && (
                    <FeatureAssignmentEditor
                        open={showFeatureEditor}
                        onOpenChange={setShowFeatureEditor}
                        tierId={featureEditingTier.id}
                        tierName={featureEditingTier.name}
                        plans={tiers}
                    />
                )}

                {/* Create Promotion Dialog */}
                <Dialog open={showPromoCreator} onOpenChange={setShowPromoCreator}>
                    <DialogContent className="max-w-lg">
                        <DialogHeader>
                            <DialogTitle>Create Promotion</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Promo Code</Label>
                                <Input
                                    placeholder="e.g., SAVE20"
                                    value={newPromo.code}
                                    onChange={(e) => setNewPromo(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Discount Value</Label>
                                    <Input
                                        type="number"
                                        value={newPromo.discount}
                                        onChange={(e) => setNewPromo(prev => ({ ...prev, discount: Number(e.target.value) }))}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Discount Type</Label>
                                    <Select
                                        value={newPromo.type}
                                        onValueChange={(value: 'percentage' | 'fixed') => setNewPromo(prev => ({ ...prev, type: value }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="percentage">Percentage (%)</SelectItem>
                                            <SelectItem value="fixed">Fixed Amount ($)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Valid Until</Label>
                                    <Input
                                        type="date"
                                        value={newPromo.validUntil.toISOString().split('T')[0]}
                                        onChange={(e) => setNewPromo(prev => ({ ...prev, validUntil: new Date(e.target.value) }))}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Max Uses</Label>
                                    <Input
                                        type="number"
                                        value={newPromo.maxUses}
                                        onChange={(e) => setNewPromo(prev => ({ ...prev, maxUses: Number(e.target.value) }))}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Description (optional)</Label>
                                <Textarea
                                    placeholder="Internal description for this promotion..."
                                    value={newPromo.description}
                                    onChange={(e) => setNewPromo(prev => ({ ...prev, description: e.target.value }))}
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <Switch
                                    checked={newPromo.firstTimeOnly}
                                    onCheckedChange={(checked) => setNewPromo(prev => ({ ...prev, firstTimeOnly: checked }))}
                                />
                                <Label>First-time subscribers only</Label>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setShowPromoCreator(false)}>
                                Cancel
                            </Button>
                            <Button
                                onClick={handleCreatePromotion}
                                disabled={isCreatingPromo}
                                className="bg-gradient-to-r from-green-600 to-emerald-600"
                            >
                                {isCreatingPromo && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                Create Promotion
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </RoleBasedGuard>
    );
}
