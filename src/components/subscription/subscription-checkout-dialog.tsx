'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase';
import { SubscriptionTier, BillingCycle, formatPrice } from '@/types/subscription';
import { PaymentMethodSelector } from '@/components/credits/checkout-dialog';
import { getPaymentMethodsAction } from '@/app/actions/credit-actions';
import { createSubscriptionAction } from '@/app/actions/subscription-actions';
import { PaymentMethod } from '@/types/credits';
import { AlertCircle, Loader2, CheckCircle } from 'lucide-react';
import { CheckCircle2 } from 'lucide-react';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface SubscriptionCheckoutDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tier: SubscriptionTier;
    billingCycle: BillingCycle;
    onSuccess?: () => void;
}

export function SubscriptionCheckoutDialog({
    open,
    onOpenChange,
    tier,
    billingCycle,
    onSuccess,
}: SubscriptionCheckoutDialogProps) {
    const { user } = useUser();
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [methods, setMethods] = useState<PaymentMethod[]>([]);
    const [selectedMethodId, setSelectedMethodId] = useState<string>('');
    const [loadingMethods, setLoadingMethods] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Calculate price
    const price = billingCycle === 'yearly'
        ? (tier.yearlyPrice || tier.monthlyPrice * 10)
        : tier.monthlyPrice;

    // Yearly price is total for year. Monthly is per month.
    // Display shows /mo price for yearly usually, but checking out charges the full amount.

    useEffect(() => {
        if (open && user?.uid) {
            loadMethods();
        }
    }, [open, user?.uid]);

    async function loadMethods() {
        setLoadingMethods(true);
        try {
            const result = await getPaymentMethodsAction(await getIdTokenOrThrow());
            setMethods(result);
            const defaultMethod = result.find(m => m.isDefault);
            if (defaultMethod) {
                setSelectedMethodId(defaultMethod.id);
            } else if (result.length > 0) {
                setSelectedMethodId(result[0].id);
            } else {
                setSelectedMethodId('new_card');
            }
        } catch (err) {
            console.error('Failed to load payment methods', err);
        } finally {
            setLoadingMethods(false);
        }
    }

    const handleSubscribe = async () => {
        if (!user || !selectedMethodId) return;

        setLoading(true);
        setError(null);

        // Mock token for new card/saved card
        // Ideally we use Stripe Elements for new card.
        // For 'new_card', we assume a test token 'tok_visa' if no elements present
        // Use selectedMethodId if it's not 'new_card'

        let paymentToken = selectedMethodId;
        if (selectedMethodId === 'new_card') {
            // In real app, we would tokenize card here
            paymentToken = 'pm_card_visa'; // Usage of test PaymentMethod ID
        }

        try {
            const result = await createSubscriptionAction({
                idToken: await getIdTokenOrThrow(),
                userEmail: user.email || '',
                tierId: tier.id,
                billingCycle,
                paymentToken,
            });

            if (result.success) {
                toast({
                    title: 'Subscription Active!',
                    description: `You are now subscribed to the ${tier.name} plan.`,
                });
                onSuccess?.();
                onOpenChange(false);
            } else {
                setError(result.error || 'Failed to subscribe');
            }
        } catch (err: any) {
            setError(err.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Subscribe to {tier.name}</DialogTitle>
                    <DialogDescription>
                        Confirm your subscription details below.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 pt-4">
                    {/* Summary */}
                    <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                        <div className="flex justify-between items-center font-medium">
                            <span>Plan</span>
                            <span>{tier.name} ({billingCycle})</span>
                        </div>
                        <div className="flex justify-between items-center text-sm text-muted-foreground">
                            <span>Amount due now</span>
                            <span className="text-foreground font-bold text-lg">
                                {formatPrice(price)}
                            </span>
                        </div>
                        {billingCycle === 'yearly' && (
                            <p className="text-xs text-green-600 mt-1">
                                Save up to 17% with yearly billing
                            </p>
                        )}
                    </div>

                    {/* Payment Method */}
                    <div className="space-y-3">
                        <h4 className="font-medium text-sm">Payment Method</h4>
                        {loadingMethods ? (
                            <div className="flex justify-center py-4">
                                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                            </div>
                        ) : (
                            <PaymentMethodSelector
                                methods={methods}
                                selectedId={selectedMethodId}
                                onSelect={setSelectedMethodId}
                            />
                        )}
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="bg-destructive/15 text-destructive text-sm p-3 rounded-md flex items-start gap-2">
                            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Action */}
                    <Button
                        className="w-full"
                        onClick={handleSubscribe}
                        disabled={loading || loadingMethods || !selectedMethodId}
                    >
                        {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        {loading ? 'Processing...' : `Pay ${formatPrice(price)}`}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
