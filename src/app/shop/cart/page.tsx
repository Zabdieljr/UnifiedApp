

"use client";

import Link from 'next/link';
import { useCart } from '@/lib/shop/cart-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ShoppingCart, Loader2, Tag, X } from 'lucide-react';
import { CartItem } from './_components/cart-item';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';

export const dynamic = 'force-dynamic';

export default function CartPage() {
  const { cartItems, subtotal, total, discount, giftCardAmount, appliedCodes, applyCode, removeCode, isLoading } = useCart();
  const [couponCode, setCouponCode] = useState('');
  const { toast } = useToast();

  const handleApplyCode = async () => {
    if (!couponCode.trim()) return;
    const result = await applyCode(couponCode);
    if (result.success) {
      toast({ title: result.message });
      setCouponCode('');
    } else {
      toast({ variant: 'destructive', title: result.message });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8 text-center">
        <Loader2 className="mx-auto h-12 w-12 animate-spin text-muted-foreground" />
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Loading Your Cart...</h1>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8 text-center">
        <ShoppingCart className="mx-auto h-24 w-24 text-muted-foreground" />
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Your cart is empty</h1>
        <p className="mt-2 text-lg text-muted-foreground">Looks like you haven't added anything to your cart yet.</p>
        <Link href="/shop" className="mt-6 inline-block">
          <Button size="lg">Start Shopping</Button>
        </Link>
      </div>
    );
  }
  
  const shippingCost = subtotal > 100 ? 0 : 5.00;

  return (
    <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-bold tracking-tight font-headline mb-8">Your Cart</h1>
      <div className="grid lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2">
          <div className="space-y-4">
            {cartItems.map(item => (
              <CartItem key={item.id} item={item} />
            ))}
          </div>
        </div>
        <div>
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                   {discount > 0 && (
                     <div className="flex justify-between items-center text-green-600">
                        <span className="flex items-center gap-2">
                          Discount ({appliedCodes.find(c => c.promoType === 'discount')?.code})
                          <button onClick={() => removeCode(appliedCodes.find(c => c.promoType === 'discount')!.code)} className="text-muted-foreground hover:text-destructive">
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                        <span>-${discount.toFixed(2)}</span>
                     </div>
                   )}
                   {giftCardAmount > 0 && (
                      <div className="flex justify-between items-center text-green-600">
                        <span className="flex items-center gap-2">
                          Gift Card ({appliedCodes.find(c => c.promoType === 'gift_card')?.code})
                          <button onClick={() => removeCode(appliedCodes.find(c => c.promoType === 'gift_card')!.code)} className="text-muted-foreground hover:text-destructive">
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                        <span>-${giftCardAmount.toFixed(2)}</span>
                     </div>
                   )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>${shippingCost.toFixed(2)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>${(total + shippingCost).toFixed(2)}</span>
                  </div>
               </div>
                <Separator />
                <div className="space-y-2">
                    <label htmlFor="coupon-code" className="text-sm font-medium">Gift card or discount code</label>
                    <div className="flex space-x-2">
                        <Input 
                          id="coupon-code" 
                          placeholder="Enter code" 
                          value={couponCode} 
                          onChange={(e) => setCouponCode(e.target.value)}
                        />
                        <Button onClick={handleApplyCode}>Apply</Button>
                    </div>
                </div>

            </CardContent>
            <CardFooter>
              <Button asChild size="lg" className="w-full">
                <Link href="/checkout">Proceed to Checkout</Link>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}

