'use client';

import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
    Check,
    Sparkles,
    ArrowRight,
    Lock,
    Crown,
    Zap,
    Gift,
    Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
    SubscriptionTier,
    SubscriptionTierId,
    BillingCycle,
    calculateSavingsPercentage,
    formatPrice,
} from '@/types/subscription';
import { useToast } from '@/hooks/use-toast';
import { useSubscription } from '@/context/subscription-context';
import { getPlansAction, PlanRecord } from '@/app/actions/plan-actions';

interface UpgradeModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    currentTier?: SubscriptionTierId;
    requiredTier?: SubscriptionTierId;
    featureName?: string;
    onUpgrade?: (tierId: SubscriptionTierId, cycle: BillingCycle) => void;
}

export function UpgradeModal({
    open,
    onOpenChange,
    currentTier = 'seed',
    requiredTier,
    featureName,
    onUpgrade,
}: UpgradeModalProps) {
    const { toast } = useToast();
    const { upgradesEnabled } = useSubscription();
    const [billingCycle, setBillingCycle] = useState<BillingCycle>('yearly');
    const [selectedTier, setSelectedTier] = useState<SubscriptionTierId>(requiredTier || 'bloom');
    const [isProcessing, setIsProcessing] = useState(false);
    const [plans, setPlans] = useState<PlanRecord[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch plans from Firestore
    useEffect(() => {
        async function fetchPlans() {
            try {
                const fetchedPlans = await getPlansAction();
                setPlans(fetchedPlans.filter(p => p.isActive));
            } catch (error) {
                console.error('Failed to fetch plans:', error);
            } finally {
                setIsLoading(false);
            }
        }
        if (open && upgradesEnabled) {
            fetchPlans();
        }
    }, [open, upgradesEnabled]);

    // Filter to show only upgrade options
    const upgradeTiers = plans.filter(t => {
        const tierOrder: SubscriptionTierId[] = ['seed', 'sprout', 'bloom', 'harvest'];
        return tierOrder.indexOf(t.id as SubscriptionTierId) > tierOrder.indexOf(currentTier);
    });


    const handleUpgrade = async () => {
        setIsProcessing(true);
        try {
            await onUpgrade?.(selectedTier, billingCycle);
            toast({
                title: '🎉 Upgrade Successful!',
                description: `You have successfully upgraded to ${selectedTier}.`,
            });
            onOpenChange(false);
        } catch (error: any) {
            console.error('Upgrade failed:', error);
            toast({
                variant: 'destructive',
                title: 'Upgrade Failed',
                description: error.message || 'Something went wrong. Please try again.',
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const selectedTierData = plans.find(t => t.id === selectedTier);
    const price = selectedTierData
        ? billingCycle === 'yearly'
            ? selectedTierData.yearlyPrice / 12
            : selectedTierData.monthlyPrice
        : 0;

    // Don't render modal if upgrades are disabled. This must come after all hooks:
    // upgradesEnabled loads async, and an early return above a hook crashes when it flips.
    if (!upgradesEnabled) {
        return null;
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden">
                {/* Header with gradient */}
                <div className="bg-gradient-to-br from-violet-500/10 via-purple-500/10 to-fuchsia-500/10 p-6 border-b">
                    <DialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center">
                                <Crown className="h-5 w-5 text-white" />
                            </div>
                            <div>
                                <DialogTitle className="text-xl">Unlock Premium Features</DialogTitle>
                                {featureName && (
                                    <p className="text-sm text-muted-foreground">
                                        Upgrade to access <span className="font-medium text-foreground">{featureName}</span>
                                    </p>
                                )}
                            </div>
                        </div>
                    </DialogHeader>

                    {/* Billing toggle */}
                    <div className="flex items-center justify-center gap-3 mt-4">
                        <span className={cn(
                            "text-sm font-medium",
                            billingCycle === 'monthly' ? 'text-foreground' : 'text-muted-foreground'
                        )}>
                            Monthly
                        </span>
                        <Switch
                            checked={billingCycle === 'yearly'}
                            onCheckedChange={(checked) => setBillingCycle(checked ? 'yearly' : 'monthly')}
                        />
                        <span className={cn(
                            "text-sm font-medium flex items-center gap-2",
                            billingCycle === 'yearly' ? 'text-foreground' : 'text-muted-foreground'
                        )}>
                            Yearly
                            <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-xs">
                                Save 17%
                            </Badge>
                        </span>
                    </div>
                </div>

                {/* Plan selection */}
                <div className="p-6">
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                    ) : upgradeTiers.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            No upgrade options available.
                        </div>
                    ) : (
                        <>
                            <div className="grid gap-3">
                                {upgradeTiers.map((tier) => {
                                    const isSelected = selectedTier === tier.id;
                                    const tierPrice = billingCycle === 'yearly' ? tier.yearlyPrice / 12 : tier.monthlyPrice;
                                    const savings = calculateSavingsPercentage(tier as SubscriptionTier);

                                    return (
                                        <motion.button
                                            key={tier.id}
                                            onClick={() => setSelectedTier(tier.id as SubscriptionTierId)}
                                            className={cn(
                                                "w-full p-4 rounded-xl border-2 flex items-center gap-4 transition-all text-left",
                                                isSelected
                                                    ? "border-violet-500 bg-violet-500/5"
                                                    : "border-muted hover:border-muted-foreground/30"
                                            )}
                                            whileHover={{ scale: 1.01 }}
                                            whileTap={{ scale: 0.99 }}
                                        >
                                            <span className="text-3xl">{tier.icon}</span>

                                            <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold">{tier.name}</span>
                                                    {tier.recommended && (
                                                        <Badge className="bg-violet-500/10 text-violet-600 border-violet-500/20 text-xs">
                                                            <Sparkles className="h-3 w-3 mr-1" />
                                                            Best Value
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-sm text-muted-foreground">{tier.tagline}</p>
                                            </div>

                                            <div className="text-right">
                                                <p className="font-bold">${tierPrice.toFixed(2)}/mo</p>
                                                {billingCycle === 'yearly' && savings > 0 && (
                                                    <p className="text-xs text-green-600">Save {savings}%</p>
                                                )}
                                            </div>

                                            <div className={cn(
                                                "h-6 w-6 rounded-full border-2 flex items-center justify-center",
                                                isSelected ? "border-violet-500 bg-violet-500" : "border-muted"
                                            )}>
                                                {isSelected && <Check className="h-4 w-4 text-white" />}
                                            </div>
                                        </motion.button>
                                    );
                                })}
                            </div>

                            {/* Features preview */}
                            {selectedTierData && (
                                <div className="mt-6 p-4 rounded-xl bg-muted/50">
                                    <p className="text-sm font-medium mb-3">What you'll get with {selectedTierData.name}:</p>
                                    <div className="grid grid-cols-2 gap-2">
                                        {selectedTierData.features.filter(f => f.included).slice(0, 6).map((feature, i) => (
                                            <div key={i} className="flex items-center gap-2 text-sm">
                                                <Check className="h-4 w-4 text-green-600" />
                                                <span>{feature.name}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t bg-muted/30 flex items-center justify-between">
                    <div>
                        <p className="text-sm text-muted-foreground">Billed {billingCycle}</p>
                        <p className="text-2xl font-bold">
                            ${billingCycle === 'yearly' && selectedTierData
                                ? selectedTierData.yearlyPrice.toFixed(2)
                                : (selectedTierData?.monthlyPrice ?? 0).toFixed(2)}
                        </p>
                    </div>

                    <Button
                        size="lg"
                        className="gap-2 bg-gradient-to-r from-violet-600 to-purple-600"
                        onClick={handleUpgrade}
                        disabled={isProcessing}
                    >
                        {isProcessing ? (
                            <>Processing...</>
                        ) : (
                            <>
                                <Zap className="h-4 w-4" />
                                Upgrade Now
                                <ArrowRight className="h-4 w-4" />
                            </>
                        )}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
