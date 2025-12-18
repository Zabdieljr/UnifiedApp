'use client';

import { useState } from 'react';
import { useCart } from '@/lib/shop/cart-context';
import { useUser, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useFormContext } from 'react-hook-form';
import { doc, collection } from 'firebase/firestore';
import dynamic from 'next/dynamic';

const NmiPayments = dynamic(
  () => import('@nmipayments/nmi-pay-react').then((mod) => {
    console.log('NMI Module Exports:', mod);
    return mod.NmiPayments;
  }).catch(err => {
    console.error("NMI Library Import Error:", err);
    return () => <div className="p-4 border border-red-500 text-red-500">Failed to load payment form. Reference Error.</div>;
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

export default function NMIForm() {
  const { total, subtotal, cartItems, clearCart, affiliateRef, appliedCodes } = useCart();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  const firestore = useFirestore();
  const { getValues, trigger, watch } = useFormContext();
  const shippingMethod = watch('shippingMethod') as 'standard' | 'expedited' | 'priority';

  // KEEP SYNCED WITH CHECKOUT PAGE
  const SHIPPING_OPTIONS = {
    standard: { price: 5.00, threshold: 100 },
    expedited: { price: 15.00 },
    priority: { price: 25.00 },
  };

  const calculateShippingCost = () => {
    let cost = SHIPPING_OPTIONS[shippingMethod]?.price || 0;
    if (shippingMethod === 'standard' && subtotal > SHIPPING_OPTIONS.standard.threshold) {
      cost = 0;
    }
    return cost;
  }

  const shippingCost = calculateShippingCost();
  const finalTotal = total + shippingCost;

  // Use the correct tokenization key directly as provided by NMI support
  const tokenizationKey = process.env.NEXT_PUBLIC_NMI_PUBLIC_KEY as string;

  const processPayment = async (token: string): Promise<true | string> => {
    // 1. Validate Form First
    const isFormValid = await trigger();
    if (!isFormValid) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please fill in all required shipping and contact details."
      });
      // Scroll to top to see errors
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return "Please complete the form details.";
    }

    if (!firestore) {
      toast({ variant: "destructive", title: "System Error", description: "Database not available. Please try again." });
      return "Database not available";
    }

    try {
      const formData = getValues();
      const orderId = doc(collection(firestore, 'orders')).id;
      // ... rest of logic

      const orderData = {
        id: orderId,
        userId: user?.uid || null,
        email: formData.email,
        shippingAddress: {
          name: `${formData.firstName} ${formData.lastName}`,
          address: formData.address,
          city: formData.city,
          zip: formData.zip,
          country: formData.country,
        },
        shippingMethod: formData.shippingMethod,
        items: cartItems.map(item => ({
          productId: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image,
          sku: 'unknown'
        })),
        totalAmount: finalTotal,
        affiliateRef,
        appliedCodes,
      };

      // Call our internal API to process the transaction using the token
      const res = await fetch('/api/nmi/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payment_token: token,
          amount: finalTotal,
          orderData,
        }),
      });

      const result = await res.json();

      if (result.success) {
        toast({ title: 'Success!', description: 'Order placed!' });
        // Don't clear cart here to avoid triggering CheckoutPage's empty cart redirect.
        // We will clear it on the confirmation page.
        router.push(`/order-confirmation/${result.orderId}`);
        return true;
      } else {
        toast({ variant: 'destructive', title: 'Payment Failed', description: result.error });
        return result.error || "Payment failed";
      }
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not reach the server.' });
      return "Network error";
    }
  };

  return (
    <div className="space-y-4 rounded-md">
      <div className="bg-slate-950 p-6 rounded-lg border border-slate-800 shadow-sm relative overflow-hidden">
        {/* Decorative background element */}
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <svg width="100" height="100" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z" />
          </svg>
        </div>

        <div className="flex items-center justify-between mb-6 relative z-10">
          <p className="text-sm text-slate-400 font-medium flex items-center gap-2">
            <span className="w-1 h-4 bg-primary rounded-full inline-block"></span>
            Card Details
          </p>
          <div className="flex items-center gap-1.5 bg-slate-900/50 border border-slate-800 px-2.5 py-1 rounded-full">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="text-[10px] font-medium text-emerald-500 tracking-wide uppercase">Secure Connection</span>
          </div>
        </div>

        <div className="min-h-[200px] flex flex-col justify-center relative z-10">
          <NmiPayments
            tokenizationKey={tokenizationKey}
            paymentMethods={['card']}
            // @ts-expect-error - NMI library types mismatch with our callback signature
            onPay={processPayment}
            style={{
              root: {
                backgroundColor: 'transparent', // Let container bg show through
                color: '#ffffff',
              },
              input: {
                backgroundColor: '#1e293b', // slate-800
                color: '#ffffff',
                fontSize: '15px',
                borderRadius: '0.375rem',
                border: '1px solid #334155', // slate-700
                padding: '12px',
                marginBottom: '16px'
              },
              label: {
                color: '#94a3b8', // slate-400
                fontSize: '13px',
                fontWeight: '500',
                marginBottom: '6px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              },
            }}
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

