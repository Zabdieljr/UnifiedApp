'use client';

import dynamic from 'next/dynamic';
import { useToast } from '@/hooks/use-toast';
import confetti from 'canvas-confetti';

const NmiPayments = dynamic(
    () => import('@nmipayments/nmi-pay-react').then((mod) => mod.NmiPayments).catch(err => {
        console.error("NMI Library Import Error:", err);
        return () => <div className="p-4 border border-red-500 text-red-500">Failed to load payment form.</div>;
    }),
    {
        ssr: false,
        loading: () => (
            <div className="h-[250px] flex flex-col items-center justify-center space-y-3 bg-slate-950/50 rounded-lg animate-pulse">
                <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                <p className="text-sm text-slate-500 font-medium">Initializing Secure Payment...</p>
            </div>
        )
    }
);

interface SubscriptionFormProps {
    planId: 'premium';
    amount: number;
    userId: string;
    userEmail: string;
    onSuccess: () => void;
    onError?: (error: string) => void;
}

const fireConfetti = () => {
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
};

export default function SubscriptionForm({
    planId,
    amount,
    userId,
    userEmail,
    onSuccess,
    onError,
}: SubscriptionFormProps) {
    const { toast } = useToast();
    const tokenizationKey = process.env.NEXT_PUBLIC_NMI_PUBLIC_KEY as string;

    const processSubscription = async (token: string): Promise<true | string> => {
        try {
            const res = await fetch('/api/nmi/subscription', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    payment_token: token,
                    plan_id: planId,
                    user_id: userId,
                    user_email: userEmail,
                }),
            });

            const result = await res.json();

            if (result.success) {
                // Fire confetti celebration!
                fireConfetti();

                toast({
                    title: '🎉 Welcome to Premium!',
                    description: 'Your subscription is now active. Enjoy all the benefits!',
                });

                // Delay redirect slightly to enjoy the confetti
                setTimeout(() => onSuccess(), 1500);
                return true;
            } else {
                const errorMsg = result.error || 'Subscription failed';
                toast({ variant: 'destructive', title: 'Payment Failed', description: errorMsg });
                onError?.(errorMsg);
                return errorMsg;
            }
        } catch (err: any) {
            const errorMsg = 'Network error. Please try again.';
            toast({ variant: 'destructive', title: 'Error', description: errorMsg });
            onError?.(errorMsg);
            return errorMsg;
        }
    };

    return (
        <div className="space-y-4 rounded-md">
            <div className="bg-slate-950 p-6 rounded-lg border border-slate-800 shadow-sm relative overflow-hidden">
                <div className="flex items-center justify-between mb-6 relative z-10">
                    <p className="text-sm text-slate-400 font-medium flex items-center gap-2">
                        <span className="w-1 h-4 bg-primary rounded-full inline-block"></span>
                        Payment Details
                    </p>
                    <div className="flex items-center gap-1.5 bg-slate-900/50 border border-slate-800 px-2.5 py-1 rounded-full">
                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                        <span className="text-[10px] font-medium text-emerald-500 tracking-wide uppercase">Secure Connection</span>
                    </div>
                </div>

                <div className="mb-4 p-4 bg-primary/10 rounded-lg border border-primary/20">
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Aetheria Premium</span>
                        <span className="font-semibold text-lg">${amount.toFixed(2)}/month</span>
                    </div>
                </div>

                <div className="min-h-[200px] flex flex-col justify-center relative z-10">
                    <NmiPayments
                        tokenizationKey={tokenizationKey}
                        paymentMethods={['card']}
                        onPay={processSubscription}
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
                </div>
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground/60">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                <span>Encrypted & Secured by NMI Gateway</span>
            </div>
        </div>
    );
}

