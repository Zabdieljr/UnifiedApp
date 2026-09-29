'use client';

import { useState, useEffect } from 'react';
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
import { CreditCard, ChevronRight, ExternalLink, Loader2 } from 'lucide-react';
import { useSubscription } from '@/context/subscription-context';
import { getPaymentMethodAction, PaymentMethod } from '@/app/actions/subscription-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface UpdatePaymentDialogProps {
    userId: string;
    children?: React.ReactNode;
}

export function UpdatePaymentDialog({ userId, children }: UpdatePaymentDialogProps) {
    const [open, setOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const { subscription } = useSubscription();

    // Fetch payment method when dialog opens
    useEffect(() => {
        async function fetchPaymentMethod() {
            if (open && userId) {
                setIsLoading(true);
                try {
                    const method = await getPaymentMethodAction(await getIdTokenOrThrow());
                    setPaymentMethod(method);
                } catch (error) {
                    console.error('Failed to fetch payment method:', error);
                } finally {
                    setIsLoading(false);
                }
            }
        }
        fetchPaymentMethod();
    }, [open, userId]);

    const handleUpdatePayment = () => {
        window.open('/subscription/checkout?update_payment=true', '_blank');
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children || (
                    <Button variant="outline" className="justify-between">
                        <span className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4" />
                            Update Payment
                        </span>
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Update Payment Method</DialogTitle>
                    <DialogDescription>
                        Change the card used for your subscription billing.
                    </DialogDescription>
                </DialogHeader>

                <div className="py-6">
                    {/* Current Payment Method */}
                    <div className="p-4 rounded-lg border bg-muted/30">
                        <p className="text-sm text-muted-foreground mb-2">Current Payment Method</p>
                        {isLoading ? (
                            <div className="flex items-center gap-3">
                                <Loader2 className="h-5 w-5 animate-spin" />
                                <span className="text-muted-foreground">Loading...</span>
                            </div>
                        ) : paymentMethod ? (
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-14 rounded bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center">
                                    <CreditCard className="h-5 w-5 text-white" />
                                </div>
                                <div>
                                    <p className="font-medium">{paymentMethod.brand} •••• {paymentMethod.lastFour}</p>
                                    <p className="text-xs text-muted-foreground">
                                        Expires {paymentMethod.expiryMonth}/{paymentMethod.expiryYear}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <p className="text-muted-foreground">No payment method on file</p>
                        )}
                    </div>

                    <p className="text-sm text-muted-foreground mt-4">
                        You'll be redirected to our secure payment portal to update your card details.
                    </p>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handleUpdatePayment} className="gap-2">
                        Update Card
                        <ExternalLink className="h-4 w-4" />
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

