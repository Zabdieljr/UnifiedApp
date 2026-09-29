'use client';

import { useState } from 'react';
import { CreditPackage, SubscriptionPlan, PaymentMethod } from '@/types/credits';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    CreditCard,
    Coins,
    Lock,
    Check,
    Sparkles,
    Tag,
    ChevronRight,
    Loader2,
    ShieldCheck,
    Gift,
    PartyPopper,
    AlertCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase';

interface CheckoutDialogProps {
    isOpen: boolean;
    onClose: () => void;
    package?: CreditPackage;
    plan?: SubscriptionPlan;
    isYearly?: boolean;
    savedPaymentMethods: PaymentMethod[];
    onComplete: (newBalance?: number) => void;
}

import { StripePaymentForm } from '../subscription/stripe-payment-form';
import { getIdTokenOrThrow } from '@/firebase/id-token';

// Success confetti animation
function ConfettiExplosion() {
    const particles = Array.from({ length: 50 });
    const colors = ['#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#3B82F6'];

    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {particles.map((_, i) => (
                <motion.div
                    key={i}
                    className="absolute h-2 w-2 rounded-full"
                    style={{
                        backgroundColor: colors[i % colors.length],
                        left: '50%',
                        top: '50%',
                    }}
                    initial={{ scale: 0 }}
                    animate={{
                        scale: [0, 1, 1],
                        x: (Math.random() - 0.5) * 400,
                        y: (Math.random() - 0.5) * 400,
                        opacity: [1, 1, 0],
                        rotate: Math.random() * 720,
                    }}
                    transition={{
                        duration: 1.5,
                        delay: Math.random() * 0.3,
                        ease: 'easeOut',
                    }}
                />
            ))}
        </div>
    );
}

// Credit card visual
function CreditCardVisual({ method }: { method?: PaymentMethod }) {
    return (
        <div className="relative w-64 h-40 rounded-xl bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4 text-white shadow-2xl">
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent rounded-xl" />
            <div className="relative h-full flex flex-col justify-between">
                <div className="flex justify-between items-start">
                    <div className="h-8 w-10 rounded bg-gradient-to-br from-amber-300 to-amber-500" />
                    {method?.brand && (
                        <span className="text-lg font-bold uppercase tracking-wider opacity-80">
                            {method.brand}
                        </span>
                    )}
                </div>
                <div>
                    <p className="text-lg tracking-widest font-mono">
                        •••• •••• •••• {method?.last4 || '••••'}
                    </p>
                    <div className="flex justify-between mt-2 text-sm opacity-70">
                        <span>CARD HOLDER</span>
                        {method?.expiryMonth && method?.expiryYear && (
                            <span>
                                {String(method.expiryMonth).padStart(2, '0')}/{String(method.expiryYear).slice(-2)}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// Payment method selector
export function PaymentMethodSelector({
    methods,
    selectedId,
    onSelect,
}: {
    methods: PaymentMethod[];
    selectedId: string;
    onSelect: (id: string) => void;
}) {
    return (
        <RadioGroup value={selectedId} onValueChange={onSelect} className="space-y-2">
            {methods.map((method) => (
                <div key={method.id}>
                    <RadioGroupItem value={method.id} id={method.id} className="sr-only peer" />
                    <Label
                        htmlFor={method.id}
                        className={cn(
                            "flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all",
                            "hover:bg-muted peer-aria-checked:border-primary peer-aria-checked:bg-primary/5"
                        )}
                    >
                        <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                            <CreditCard className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                            <p className="font-medium capitalize">
                                {method.brand || method.type} •••• {method.last4}
                            </p>
                            {method.expiryMonth && (
                                <p className="text-sm text-muted-foreground">
                                    Expires {method.expiryMonth}/{method.expiryYear}
                                </p>
                            )}
                        </div>
                        {method.isDefault && (
                            <Badge variant="secondary" className="text-xs">Default</Badge>
                        )}
                    </Label>
                </div>
            ))}

            {/* Add new card option */}
            <div>
                <RadioGroupItem value="new" id="new" className="sr-only peer" />
                <Label
                    htmlFor="new"
                    className={cn(
                        "flex items-center gap-3 p-3 rounded-lg border-2 border-dashed cursor-pointer transition-all",
                        "hover:bg-muted peer-aria-checked:border-primary peer-aria-checked:bg-primary/5"
                    )}
                >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <CreditCard className="h-5 w-5 text-primary" />
                    </div>
                    <span className="font-medium">Add new card</span>
                </Label>
            </div>
        </RadioGroup>
    );
}

export function CheckoutDialog({
    isOpen,
    onClose,
    package: pkg,
    plan,
    isYearly = false,
    savedPaymentMethods,
    onComplete,
}: CheckoutDialogProps) {
    const { user } = useUser();
    const { toast } = useToast();
    const [step, setStep] = useState<'payment' | 'processing' | 'success' | 'error'>('payment');
    const [error, setError] = useState<string | null>(null);
    const [selectedPaymentId, setSelectedPaymentId] = useState(
        savedPaymentMethods.find(m => m.isDefault)?.id || 'new'
    );
    const [promoCode, setPromoCode] = useState('');
    const [promoApplied, setPromoApplied] = useState(false);
    const [newBalance, setNewBalance] = useState<number | undefined>();

    const isPurchase = !!pkg;
    const price = isPurchase
        ? (pkg?.price ?? 0)
        : isYearly ? (plan?.yearlyPrice ?? 0) : (plan?.monthlyPrice ?? 0);
    const discount = promoApplied ? price * 0.1 : 0;
    const total = price - discount;

    const handleCheckout = async () => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Please sign in', description: 'You must be signed in to purchase credits.' });
            return;
        }

        setStep('processing');
        setError(null);

        try {
            if (isPurchase && pkg) {
                // Use real credit purchase action
                const { purchaseCreditsAction } = await import('@/app/actions/credit-actions');

                const result = await purchaseCreditsAction({
                    idToken: await getIdTokenOrThrow(),
                    packageId: pkg.id,
                    // Use saved payment method ID as paymentToken
                    paymentToken: selectedPaymentId !== 'new' ? selectedPaymentId : undefined,
                });

                if (result.success) {
                    setNewBalance(result.newBalance);
                    setStep('success');
                    // Auto close after success
                    setTimeout(() => {
                        onComplete(result.newBalance);
                        onClose();
                    }, 3000);
                } else if (result.requiresAction && result.clientSecret) {
                    // Handle 3D Secure (TODO: Stripe Elements integration)
                    toast({ title: 'Additional verification required', description: 'Please complete card verification.' });
                    setStep('payment');
                } else {
                    setError(result.error || 'Payment failed');
                    setStep('error');
                }
            } else {
                // For subscription plans, use existing subscription action
                // TODO: Wire to createSubscriptionAction
                await new Promise(resolve => setTimeout(resolve, 2000));
                setStep('success');
                setTimeout(() => {
                    onComplete();
                    onClose();
                }, 3000);
            }
        } catch (err: any) {
            console.error('Checkout error:', err);
            setError(err.message || 'An unexpected error occurred');
            setStep('error');
        }
    };

    const handleNewCardPurchase = async (paymentMethodId: string): Promise<true | string> => {
        if (!user || !pkg) return 'Invalid state';

        try {
            // Validate and apply promo code backend check if needed, 
            // but for now we rely on the component state
            const { purchaseCreditsAction } = await import('@/app/actions/credit-actions');

            const result = await purchaseCreditsAction({
                idToken: await getIdTokenOrThrow(),
                packageId: pkg.id,
                paymentToken: paymentMethodId,
            });

            if (result.success) {
                setNewBalance(result.newBalance);
                setStep('success');
                setTimeout(() => {
                    onComplete(result.newBalance);
                    onClose();
                }, 3000);
                return true;
            } else {
                return result.error || 'Payment failed';
            }
        } catch (error: any) {
            return error.message || 'Payment failed';
        }
    };

    const applyPromo = async () => {
        try {
            const { validatePromoCodeAction } = await import('@/app/actions/subscription-actions');
            const result = await validatePromoCodeAction(promoCode);
            if (result.valid) {
                setPromoApplied(true);
                toast({ title: 'Promo applied!', description: result.description || `${result.discount}% discount` });
            } else {
                toast({ variant: 'destructive', title: 'Invalid code', description: result.error || 'Code not valid' });
            }
        } catch {
            if (promoCode.toLowerCase() === 'welcome10') {
                setPromoApplied(true);
            }
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={() => step !== 'processing' && onClose()}>
            <DialogContent className="max-w-md">
                <AnimatePresence mode="wait">
                    {/* Payment Step */}
                    {step === 'payment' && (
                        <motion.div
                            key="payment"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                        >
                            <DialogHeader className="mb-6">
                                <DialogTitle className="flex items-center gap-2">
                                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                                        <Coins className="h-4 w-4 text-primary" />
                                    </div>
                                    Complete Purchase
                                </DialogTitle>
                            </DialogHeader>

                            {/* Order summary */}
                            <Card className="mb-6 bg-gradient-to-br from-violet-500/10 to-purple-500/10 border-violet-500/20">
                                <CardContent className="p-4">
                                    <div className="flex items-center gap-4">
                                        <div className="text-3xl">{isPurchase ? pkg?.icon : '⭐'}</div>
                                        <div className="flex-1">
                                            <h4 className="font-semibold">
                                                {isPurchase ? pkg?.name : plan?.name}
                                                {!isPurchase && (isYearly ? ' (Yearly)' : ' (Monthly)')}
                                            </h4>
                                            <p className="text-sm text-muted-foreground">
                                                {isPurchase
                                                    ? `${pkg?.credits ?? 0} credits ${(pkg?.bonusCredits ?? 0) > 0 ? `+ ${pkg?.bonusCredits} bonus` : ''}`
                                                    : `${plan?.creditsPerMonth ?? 0} credits/month`}
                                            </p>
                                        </div>
                                        <div className="text-xl font-bold">${price.toFixed(2)}</div>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Promo code */}
                            <div className="mb-6">
                                <Label className="text-sm text-muted-foreground mb-2 block">Promo code</Label>
                                <div className="flex gap-2">
                                    <div className="relative flex-1">
                                        <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            placeholder="Enter code"
                                            value={promoCode}
                                            onChange={(e) => setPromoCode(e.target.value)}
                                            disabled={promoApplied}
                                            className="pl-10"
                                        />
                                    </div>
                                    {promoApplied ? (
                                        <Button disabled variant="outline" className="text-green-500 gap-1">
                                            <Check className="h-4 w-4" />
                                            Applied
                                        </Button>
                                    ) : (
                                        <Button variant="outline" onClick={applyPromo}>Apply</Button>
                                    )}
                                </div>
                                {promoApplied && (
                                    <p className="text-sm text-green-500 mt-1">10% off applied!</p>
                                )}
                            </div>

                            {/* Payment methods */}
                            <div className="mb-6">
                                <Label className="text-sm text-muted-foreground mb-2 block">Payment method</Label>
                                <PaymentMethodSelector
                                    methods={savedPaymentMethods}
                                    selectedId={selectedPaymentId}
                                    onSelect={setSelectedPaymentId}
                                />
                            </div>

                            <Separator className="my-6" />

                            {/* Total */}
                            <div className="space-y-2 mb-6">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span>${price.toFixed(2)}</span>
                                </div>
                                {promoApplied && (
                                    <div className="flex justify-between text-sm text-green-500">
                                        <span>Discount (10%)</span>
                                        <span>-${discount.toFixed(2)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between font-semibold text-lg pt-2 border-t">
                                    <span>Total</span>
                                    <span>${total.toFixed(2)}</span>
                                </div>
                            </div>

                            {/* Submit - Only show if NOT using new card (Stripe form has its own button) */}
                            {selectedPaymentId === 'new' ? (
                                <StripePaymentForm
                                    amount={Math.round(total * 100)}
                                    onSuccess={handleNewCardPurchase}
                                />
                            ) : (
                                <Button
                                    onClick={handleCheckout}
                                    className="w-full gap-2 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700"
                                >
                                    <Lock className="h-4 w-4" />
                                    Pay ${total.toFixed(2)}
                                </Button>
                            )}

                            <div className="flex items-center justify-center gap-2 mt-4 text-xs text-muted-foreground">
                                <ShieldCheck className="h-3 w-3" />
                                Secured by Stripe
                            </div>
                        </motion.div>
                    )}

                    {/* Processing Step */}
                    {step === 'processing' && (
                        <motion.div
                            key="processing"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="py-12 text-center"
                        >
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                className="h-16 w-16 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center"
                            >
                                <Loader2 className="h-8 w-8 text-primary" />
                            </motion.div>
                            <h3 className="text-xl font-semibold mb-2">Processing Payment</h3>
                            <p className="text-muted-foreground">Please wait while we confirm your payment...</p>
                        </motion.div>
                    )}

                    {/* Success Step */}
                    {step === 'success' && (
                        <motion.div
                            key="success"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="py-12 text-center relative"
                        >
                            <ConfettiExplosion />

                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                                className="h-20 w-20 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center"
                            >
                                <PartyPopper className="h-10 w-10 text-green-500" />
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 }}
                            >
                                <h3 className="text-2xl font-bold mb-2">Purchase Complete! 🎉</h3>
                                <p className="text-muted-foreground mb-4">
                                    {isPurchase
                                        ? `${(pkg?.credits ?? 0) + (pkg?.bonusCredits ?? 0)} credits have been added to your wallet`
                                        : `Your ${plan?.name ?? 'Subscription'} subscription is now active`}
                                </p>

                                {isPurchase && (pkg?.bonusCredits ?? 0) > 0 && (
                                    <Badge className="bg-green-500/10 text-green-600 border-green-500/20 gap-1">
                                        <Gift className="h-3 w-3" />
                                        +{pkg?.bonusCredits} bonus credits received!
                                    </Badge>
                                )}
                            </motion.div>
                        </motion.div>
                    )}

                    {/* Error Step */}
                    {step === 'error' && (
                        <motion.div
                            key="error"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="py-12 text-center"
                        >
                            <div className="h-16 w-16 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center">
                                <AlertCircle className="h-8 w-8 text-red-500" />
                            </div>
                            <h3 className="text-xl font-semibold mb-2">Payment Failed</h3>
                            <p className="text-muted-foreground mb-6">
                                {error || 'An error occurred while processing your payment.'}
                            </p>
                            <div className="flex gap-2 justify-center">
                                <Button variant="outline" onClick={onClose}>
                                    Cancel
                                </Button>
                                <Button onClick={() => setStep('payment')}>
                                    Try Again
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </DialogContent>
        </Dialog>
    );
}
