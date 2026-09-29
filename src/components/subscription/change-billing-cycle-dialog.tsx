'use client';

import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useSubscription } from '@/context/subscription-context';
import { Loader2, RefreshCcw, ChevronRight, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { calculateSavingsPercentage } from '@/types/subscription';
import { changeBillingCycleAction } from '@/app/actions/subscription-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface ChangeBillingCycleDialogProps {
    userId: string;
    children?: React.ReactNode;
}

export function ChangeBillingCycleDialog({ userId, children }: ChangeBillingCycleDialogProps) {
    const [open, setOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();
    const { subscription, currentTier, refreshSubscription } = useSubscription();

    const currentCycle = subscription?.billingCycle || 'monthly';
    const [selectedCycle, setSelectedCycle] = useState<'monthly' | 'yearly'>(currentCycle);

    const savingsPercent = currentTier ? calculateSavingsPercentage(currentTier) : 0;

    const handleChange = async () => {
        if (selectedCycle === currentCycle) {
            setOpen(false);
            return;
        }

        setIsLoading(true);
        try {
            const result = await changeBillingCycleAction(await getIdTokenOrThrow(), selectedCycle);

            if (result.success) {
                toast({
                    title: 'Billing Cycle Updated',
                    description: `Your subscription is now billed ${selectedCycle}.`,
                });
                refreshSubscription();
                setOpen(false);
            } else {
                toast({ variant: 'destructive', title: 'Error', description: result.error || 'Failed to change billing cycle.' });
            }
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to change billing cycle.' });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children || (
                    <Button variant="outline" className="justify-between">
                        <span className="flex items-center gap-2">
                            <RefreshCcw className="h-4 w-4" />
                            Change Billing Cycle
                        </span>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Change Billing Cycle</DialogTitle>
                    <DialogDescription>
                        Choose how often you'd like to be billed. Changes take effect on your next billing date.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-2 gap-4 py-4">
                    {/* Monthly Option */}
                    <button
                        type="button"
                        className={cn(
                            "relative p-4 rounded-lg border-2 text-left transition-all",
                            selectedCycle === 'monthly'
                                ? "border-primary bg-primary/5"
                                : "border-muted hover:border-muted-foreground/50"
                        )}
                        onClick={() => setSelectedCycle('monthly')}
                    >
                        {selectedCycle === 'monthly' && (
                            <div className="absolute top-2 right-2 h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                                <Check className="h-3 w-3 text-primary-foreground" />
                            </div>
                        )}
                        <p className="font-semibold">Monthly</p>
                        <p className="text-2xl font-bold mt-1">
                            ${currentTier?.monthlyPrice.toFixed(2)}
                            <span className="text-sm font-normal text-muted-foreground">/mo</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">Flexible, cancel anytime</p>
                    </button>

                    {/* Yearly Option */}
                    <button
                        type="button"
                        className={cn(
                            "relative p-4 rounded-lg border-2 text-left transition-all",
                            selectedCycle === 'yearly'
                                ? "border-primary bg-primary/5"
                                : "border-muted hover:border-muted-foreground/50"
                        )}
                        onClick={() => setSelectedCycle('yearly')}
                    >
                        {savingsPercent > 0 && (
                            <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                                Save {savingsPercent}%
                            </div>
                        )}
                        {selectedCycle === 'yearly' && (
                            <div className="absolute top-2 right-2 h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                                <Check className="h-3 w-3 text-primary-foreground" />
                            </div>
                        )}
                        <p className="font-semibold">Yearly</p>
                        <p className="text-2xl font-bold mt-1">
                            ${((currentTier?.yearlyPrice || 0) / 12).toFixed(2)}
                            <span className="text-sm font-normal text-muted-foreground">/mo</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                            Billed ${currentTier?.yearlyPrice.toFixed(2)} yearly
                        </p>
                    </button>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button onClick={handleChange} disabled={isLoading || selectedCycle === currentCycle}>
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {selectedCycle === currentCycle ? 'No Changes' : 'Update Billing'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
