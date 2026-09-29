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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Gift, Check, X, Tag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { validatePromoCodeAction, applyPromoCodeAction } from '@/app/actions/subscription-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface ApplyPromoDialogProps {
    userId: string;
    children?: React.ReactNode;
}

export function ApplyPromoDialog({ userId, children }: ApplyPromoDialogProps) {
    const [open, setOpen] = useState(false);
    const [promoCode, setPromoCode] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [promoStatus, setPromoStatus] = useState<'idle' | 'valid' | 'invalid'>('idle');
    const [promoDetails, setPromoDetails] = useState<{ discount: number; description: string } | null>(null);
    const [errorMessage, setErrorMessage] = useState('');
    const { toast } = useToast();

    const validatePromo = async () => {
        if (!promoCode.trim()) return;

        setIsLoading(true);
        setErrorMessage('');
        try {
            const result = await validatePromoCodeAction(promoCode);

            if (result.valid) {
                setPromoStatus('valid');
                setPromoDetails({
                    discount: result.discount || 0,
                    description: result.description || '',
                });
            } else {
                setPromoStatus('invalid');
                setPromoDetails(null);
                setErrorMessage(result.error || 'Invalid promo code');
            }
        } catch (error) {
            setPromoStatus('invalid');
            setErrorMessage('Failed to validate code');
        } finally {
            setIsLoading(false);
        }
    };

    const applyPromo = async () => {
        if (promoStatus !== 'valid') return;

        setIsLoading(true);
        try {
            const result = await applyPromoCodeAction(await getIdTokenOrThrow(), promoCode);

            if (result.success) {
                toast({
                    title: '🎉 Promo Code Applied!',
                    description: promoDetails?.description,
                });
                setOpen(false);
                setPromoCode('');
                setPromoStatus('idle');
            } else {
                toast({ variant: 'destructive', title: 'Error', description: result.error || 'Failed to apply promo code.' });
            }
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to apply promo code.' });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(isOpen) => {
            setOpen(isOpen);
            if (!isOpen) {
                setPromoCode('');
                setPromoStatus('idle');
                setPromoDetails(null);
            }
        }}>
            <DialogTrigger asChild>
                {children || (
                    <Button variant="outline" size="sm" className="gap-2">
                        <Gift className="h-4 w-4" />
                        Apply Promo Code
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Tag className="h-5 w-5" />
                        Apply Promo Code
                    </DialogTitle>
                    <DialogDescription>
                        Enter a promotional code to get a discount on your subscription.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="promo">Promo Code</Label>
                        <div className="flex gap-2">
                            <Input
                                id="promo"
                                value={promoCode}
                                onChange={(e) => {
                                    setPromoCode(e.target.value.toUpperCase());
                                    setPromoStatus('idle');
                                }}
                                placeholder="Enter code"
                                className={cn(
                                    "flex-1 uppercase",
                                    promoStatus === 'valid' && "border-green-500",
                                    promoStatus === 'invalid' && "border-red-500"
                                )}
                            />
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={validatePromo}
                                disabled={isLoading || !promoCode.trim()}
                            >
                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Check'}
                            </Button>
                        </div>
                    </div>

                    {/* Promo Status */}
                    {promoStatus === 'valid' && promoDetails && (
                        <div className="flex items-center gap-3 p-3 rounded-lg bg-green-500/10 border border-green-500/30">
                            <Check className="h-5 w-5 text-green-500 flex-shrink-0" />
                            <div>
                                <p className="font-medium text-green-600 dark:text-green-400">
                                    {promoDetails.discount}% Discount
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    {promoDetails.description}
                                </p>
                            </div>
                        </div>
                    )}

                    {promoStatus === 'invalid' && (
                        <div className="flex items-center gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                            <X className="h-5 w-5 text-red-500 flex-shrink-0" />
                            <p className="text-sm text-red-600 dark:text-red-400">
                                Invalid or expired promo code
                            </p>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>
                        Cancel
                    </Button>
                    <Button
                        onClick={applyPromo}
                        disabled={promoStatus !== 'valid' || isLoading}
                        className="gap-2"
                    >
                        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                        Apply Code
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
