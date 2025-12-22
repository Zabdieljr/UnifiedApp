'use client';

/**
 * Stripe Payment Form
 * Uses Stripe Elements for secure card collection
 */

import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
    Elements,
    CardElement,
    useStripe,
    useElements,
} from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { Loader2, CreditCard } from 'lucide-react';

// Initialize Stripe
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');

// Card element styles
const cardElementOptions = {
    style: {
        base: {
            fontSize: '16px',
            color: '#ffffff',
            backgroundColor: '#1e293b',
            '::placeholder': {
                color: '#64748b',
            },
            iconColor: '#a78bfa',
        },
        invalid: {
            color: '#ef4444',
            iconColor: '#ef4444',
        },
    },
    hidePostalCode: true,
};

interface StripePaymentFormInnerProps {
    amount: number; // in cents
    onSuccess: (paymentMethodId: string) => Promise<true | string>;
}

function StripePaymentFormInner({ amount, onSuccess }: StripePaymentFormInnerProps) {
    const stripe = useStripe();
    const elements = useElements();
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isComplete, setIsComplete] = useState(false);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();

        if (!stripe || !elements) {
            return;
        }

        setIsProcessing(true);
        setError(null);

        const cardElement = elements.getElement(CardElement);

        if (!cardElement) {
            setError('Card element not found');
            setIsProcessing(false);
            return;
        }

        try {
            // Create payment method
            const { error: createError, paymentMethod } = await stripe.createPaymentMethod({
                type: 'card',
                card: cardElement,
            });

            if (createError) {
                setError(createError.message || 'Failed to process card');
                setIsProcessing(false);
                return;
            }

            if (!paymentMethod) {
                setError('Failed to create payment method');
                setIsProcessing(false);
                return;
            }

            // Call the success handler with the payment method ID
            const result = await onSuccess(paymentMethod.id);

            if (result !== true) {
                setError(typeof result === 'string' ? result : 'Payment failed');
            }
        } catch (err: any) {
            setError(err.message || 'An error occurred');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="p-4 rounded-lg border border-slate-700 bg-slate-800/50">
                <CardElement
                    options={cardElementOptions}
                    onChange={(e) => {
                        setIsComplete(e.complete);
                        if (e.error) {
                            setError(e.error.message);
                        } else {
                            setError(null);
                        }
                    }}
                />
            </div>

            {error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                    {error}
                </div>
            )}

            <Button
                type="submit"
                disabled={!stripe || isProcessing || !isComplete}
                className="w-full h-12 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isProcessing ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                    </>
                ) : (
                    <>
                        <CreditCard className="mr-2 h-4 w-4" />
                        Pay ${(amount / 100).toFixed(2)}
                    </>
                )}
            </Button>

            <p className="text-xs text-center text-muted-foreground">
                Your payment is processed securely by Stripe
            </p>
        </form>
    );
}

interface StripePaymentFormProps {
    amount: number;
    onSuccess: (paymentMethodId: string) => Promise<true | string>;
}

export function StripePaymentForm({ amount, onSuccess }: StripePaymentFormProps) {
    return (
        <Elements stripe={stripePromise}>
            <StripePaymentFormInner amount={amount} onSuccess={onSuccess} />
        </Elements>
    );
}
