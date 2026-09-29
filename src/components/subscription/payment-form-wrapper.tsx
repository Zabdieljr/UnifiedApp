'use client';

/**
 * Payment Form Wrapper
 * Dynamically renders the correct payment form based on active gateway
 */

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Lock, CreditCard, AlertCircle } from 'lucide-react';
import { PaymentGateway } from '@/types/payment-config';
import { SubscriptionTierId } from '@/types/subscription';
import { getPaymentConfigAction, createSubscriptionAction } from '@/app/actions/subscription-actions';
import { getPlansAction, PlanRecord } from '@/app/actions/plan-actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import confetti from 'canvas-confetti';
import { getIdTokenOrThrow } from '@/firebase/id-token';

// Dynamically load NMI form (client-side only)
const NmiPayments = dynamic(
    () => import('@nmipayments/nmi-pay-react').then((mod) => mod.NmiPayments).catch(err => {
        console.error("NMI Library Import Error:", err);
        return () => <div className="p-4 border border-red-500 text-red-500">Failed to load NMI payment form.</div>;
    }),
    {
        ssr: false,
        loading: () => <PaymentFormSkeleton />,
    }
);

// Dynamically load Stripe Elements
const StripePaymentForm = dynamic(
    () => import('./stripe-payment-form').then(mod => mod.StripePaymentForm).catch(err => {
        console.error("Stripe form import error:", err);
        return () => <div className="p-4 border border-red-500 text-red-500">Failed to load Stripe payment form.</div>;
    }),
    {
        ssr: false,
        loading: () => <PaymentFormSkeleton />,
    }
);

function PaymentFormSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-12 w-full" />
            <div className="grid grid-cols-2 gap-4">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
            </div>
            <Skeleton className="h-12 w-full" />
        </div>
    );
}

function fireConfetti() {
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
}

interface PaymentFormWrapperProps {
    tierId: SubscriptionTierId;
    billingCycle: 'monthly' | 'yearly';
    userId: string;
    userEmail: string;
    onSuccess?: () => void;
    onError?: (error: string) => void;
}

export function PaymentFormWrapper({
    tierId,
    billingCycle,
    userId,
    userEmail,
    onSuccess,
    onError,
}: PaymentFormWrapperProps) {
    const { toast } = useToast();
    const router = useRouter();
    const [activeGateway, setActiveGateway] = useState<PaymentGateway | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [tier, setTier] = useState<PlanRecord | null>(null);

    const amount = billingCycle === 'yearly'
        ? (tier?.yearlyPrice || (tier?.monthlyPrice || 0) * 10)
        : (tier?.monthlyPrice || 0);

    useEffect(() => {
        async function loadConfig() {
            try {
                // Load payment config and plans from Firestore in parallel
                const [config, plans] = await Promise.all([
                    getPaymentConfigAction(),
                    getPlansAction()
                ]);
                setActiveGateway(config.activeGateway);

                // Find the tier from Firestore plans
                const foundTier = plans.find(p => p.id === tierId && p.isActive);
                if (foundTier) {
                    setTier(foundTier);
                } else {
                    setError('Selected plan is not available');
                }
            } catch (err) {
                setError('Failed to load payment configuration');
            } finally {
                setIsLoading(false);
            }
        }
        loadConfig();
    }, [tierId]);

    const handlePaymentSuccess = async (paymentToken: string) => {
        try {
            const result = await createSubscriptionAction({
                tierId,
                idToken: await getIdTokenOrThrow(),
                userEmail,
                billingCycle,
                paymentToken,
            });

            if (result.success) {
                fireConfetti();
                toast({
                    title: '🎉 Welcome to ' + tier?.name + '!',
                    description: 'Your subscription is now active. Enjoy all the benefits!',
                });
                setTimeout(() => {
                    onSuccess?.();
                    router.push('/subscription?success=true');
                }, 1500);
                return true;
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Subscription Failed',
                    description: result.error || 'Something went wrong',
                });
                onError?.(result.error || 'Subscription failed');
                return result.error || 'Subscription failed';
            }
        } catch (err: any) {
            const errorMsg = err.message || 'Payment processing failed';
            toast({
                variant: 'destructive',
                title: 'Error',
                description: errorMsg,
            });
            onError?.(errorMsg);
            return errorMsg;
        }
    };

    if (isLoading) {
        return (
            <Card className="bg-slate-950 border-slate-800">
                <CardContent className="p-6">
                    <PaymentFormSkeleton />
                </CardContent>
            </Card>
        );
    }

    if (error) {
        return (
            <Card className="bg-slate-950 border-red-500/50">
                <CardContent className="p-6 text-center">
                    <AlertCircle className="h-8 w-8 mx-auto mb-2 text-red-500" />
                    <p className="text-red-400">{error}</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            <Card className="bg-slate-950 border-slate-800">
                <CardContent className="p-6">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-6">
                        <p className="text-sm text-slate-400 font-medium flex items-center gap-2">
                            <span className="w-1 h-4 bg-primary rounded-full inline-block"></span>
                            Payment Details
                        </p>
                        <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                                {activeGateway === 'stripe' ? 'Stripe' : 'NMI'}
                            </Badge>
                            <div className="flex items-center gap-1.5 bg-slate-900/50 border border-slate-800 px-2.5 py-1 rounded-full">
                                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                                <span className="text-[10px] font-medium text-emerald-500 tracking-wide uppercase">
                                    Secure Connection
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Order Summary */}
                    <div className="mb-6 p-4 bg-primary/10 rounded-lg border border-primary/20">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <span className="text-2xl">{tier?.icon}</span>
                                <div>
                                    <span className="font-medium">{tier?.name}</span>
                                    <p className="text-xs text-muted-foreground">
                                        {billingCycle === 'yearly' ? 'Annual' : 'Monthly'} subscription
                                    </p>
                                </div>
                            </div>
                            <span className="font-semibold text-lg">
                                ${amount.toFixed(2)}/{billingCycle === 'yearly' ? 'yr' : 'mo'}
                            </span>
                        </div>
                    </div>

                    {/* Payment Form */}
                    <div className="min-h-[200px]">
                        {activeGateway === 'stripe' ? (
                            <StripePaymentForm
                                amount={amount * 100} // Convert to cents
                                onSuccess={handlePaymentSuccess}
                            />
                        ) : (
                            <NmiPayments
                                tokenizationKey={process.env.NEXT_PUBLIC_NMI_PUBLIC_KEY as string}
                                paymentMethods={['card']}
                                onPay={handlePaymentSuccess}
                                {...{
                                    style: {
                                        root: { backgroundColor: 'transparent', color: '#ffffff' },
                                        input: {
                                            backgroundColor: '#1e293b',
                                            color: '#ffffff',
                                            fontSize: '15px',
                                            borderRadius: '0.375rem',
                                            border: '1px solid #334155',
                                            padding: '12px',
                                            marginBottom: '16px'
                                        },
                                        label: {
                                            color: '#94a3b8',
                                            fontSize: '13px',
                                            fontWeight: '500',
                                            marginBottom: '6px',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        },
                                    }
                                } as any}
                            />
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Security Badge */}
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground/60">
                <Lock className="h-3 w-3" />
                <span>
                    Encrypted & Secured by {activeGateway === 'stripe' ? 'Stripe' : 'NMI Gateway'}
                </span>
                <CreditCard className="h-3 w-3 ml-2" />
                <span>256-bit SSL</span>
            </div>
        </div>
    );
}
