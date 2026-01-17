"use client";

import { useCart } from "@/lib/shop/cart-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import Image from "next/image";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, X, CreditCard, Apple, Waves } from "lucide-react";
import { useUser, useDoc, useFirestore, useMemoFirebase } from "@/firebase";
import NMIForm from "./_components/nmi-form";
import TestCardInfo from "./_components/test-card-info";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { doc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/shop/products';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const dynamic = 'force-dynamic';

const checkoutSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  firstName: z.string().min(1, "First name is required."),
  lastName: z.string().min(1, "Last name is required."),
  address: z.string().min(5, "Please enter a valid address."),
  city: z.string().min(2, "Please enter a city."),
  zip: z.string().min(4, "Please enter a valid postal code."),
  country: z.string().min(2, "Please enter a country."),
  shippingMethod: z.enum(['standard', 'expedited', 'priority']).default('standard'),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

const SHIPPING_OPTIONS = {
  standard: { label: 'Standard Shipping (5-7 days)', price: 5.00, threshold: 100 },
  expedited: { label: 'Expedited Shipping (2-3 days)', price: 15.00 },
  priority: { label: 'Priority Shipping (Next Day)', price: 25.00 },
};

// Dummy Google Pay icon
const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M10.151,12.332c0,1.385,1.08,2.353,2.449,2.353c1.393,0,2.424-0.968,2.424-2.353c0-1.385-1.031-2.353-2.424-2.353C11.231,9.979,10.151,10.947,10.151,12.332z" />
    <path d="M21.571,10.143c0-0.457-0.038-0.905-0.114-1.324h-9.289v2.545h5.368c-0.229,1.648-1.781,4.24-5.368,4.24c-3.229,0-5.857-2.61-5.857-5.829c0-3.22,2.629-5.829,5.857-5.829c1.863,0,3.029,0.781,3.724,1.448l2.029-1.933C17.461,2.9,15.166,2,12.169,2C7.3,2,3.429,5.871,3.429,10.743c0,4.871,3.871,8.743,8.743,8.743c5.171,0,8.429-3.6,8.429-8.571C21.6,10.514,21.571,10.329,21.571,10.143z" />
  </svg>
)

export default function CheckoutPage() {
  const { cartItems, subtotal, total, discount, giftCardAmount, appliedCodes, removeCode, applyCode } = useCart();
  const [couponCode, setCouponCode] = useState('');
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const [isClient, setIsClient] = useState(false);
  const firestore = useFirestore();

  const userDocRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient && cartItems.length === 0) {
      router.replace('/shop/cart');
    }
  }, [cartItems, router, isClient]);

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      address: "",
      city: "",
      zip: "",
      country: "United States",
      shippingMethod: "standard",
    },
    mode: 'onTouched'
  });

  useEffect(() => {
    if (userProfile) {
      form.setValue('email', userProfile.email || "");
      const defaultAddress = userProfile.shippingAddresses?.find(a => a.isDefault);
      if (defaultAddress) {
        const nameParts = defaultAddress.name.split(' ');
        form.setValue('firstName', nameParts[0] || '');
        form.setValue('lastName', nameParts.slice(1).join(' ') || '');
        form.setValue('address', defaultAddress.address);
        form.setValue('city', defaultAddress.city);
        form.setValue('zip', defaultAddress.zip);
        form.setValue('country', defaultAddress.country);
      }
    } else if (user) {
      form.setValue('email', user.email || "");
    }
  }, [user, userProfile, form]);

  const handleApplyCode = async () => {
    if (!couponCode.trim()) return;
    const result = await applyCode(couponCode);
    if (result.success) {
      toast({ title: result.message });
      setCouponCode('');
    } else {
      toast({ variant: 'destructive', title: result.message });
    }
  }

  const shippingMethod = form.watch('shippingMethod');

  const calculateShippingCost = () => {
    let cost = SHIPPING_OPTIONS[shippingMethod]?.price || 0;

    // Logic for free standard shipping over threshold
    if (shippingMethod === 'standard' && subtotal > SHIPPING_OPTIONS.standard.threshold) {
      cost = 0;
    }
    return cost;
  }

  const shippingCost = calculateShippingCost();
  const finalTotal = total + shippingCost;

  if (!isClient || cartItems.length === 0) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <FormProvider {...form}>
        <div className="grid lg:grid-cols-2 gap-12 items-start">

          {/* Left Column: Form */}
          <div className="lg:col-span-1 order-2 lg:order-1 space-y-8">
            <h1 className="text-3xl font-bold tracking-tight lg:hidden">Checkout</h1>

            <Form {...form}>
              <form className="space-y-6">
                {/* Contact Information */}
                <Card>
                  <CardHeader><CardTitle>Contact Information</CardTitle></CardHeader>
                  <CardContent>
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} placeholder="me@example.com" /></FormControl><FormMessage /></FormItem>
                    )} />
                  </CardContent>
                </Card>

                {/* Shipping Information */}
                <Card>
                  <CardHeader><CardTitle>Shipping Information</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField control={form.control} name="firstName" render={({ field }) => (
                        <FormItem><FormLabel>First name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="lastName" render={({ field }) => (
                        <FormItem><FormLabel>Last name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                    <div>
                      <FormField control={form.control} name="address" render={({ field }) => (
                        <FormItem><FormLabel>Address</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <FormField control={form.control} name="city" render={({ field }) => (
                        <FormItem className="col-span-2"><FormLabel>City</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="zip" render={({ field }) => (
                        <FormItem><FormLabel>Zip code</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                    <div>
                      <FormField control={form.control} name="country" render={({ field }) => (
                        <FormItem><FormLabel>Country</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                  </CardContent>
                </Card>

                {/* Payment Method */}
                <Card>
                  <CardHeader><CardTitle>Payment Method</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <Tabs defaultValue="card">
                      <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="card"><CreditCard className="mr-2" /> Card</TabsTrigger>
                        <TabsTrigger value="apple" disabled><Apple className="mr-2 h-5 w-5" /> Pay</TabsTrigger>
                        <TabsTrigger value="google" disabled><GoogleIcon className="mr-2 h-5 w-5" /> Pay</TabsTrigger>
                      </TabsList>
                      <TabsContent value="card" className="pt-4 space-y-4">
                        <TestCardInfo />
                        <NMIForm />
                      </TabsContent>
                      <TabsContent value="apple">
                        <div className="text-center p-8 text-muted-foreground">Apple Pay is not available.</div>
                      </TabsContent>
                      <TabsContent value="google">
                        <div className="text-center p-8 text-muted-foreground">Google Pay is not available.</div>
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </form>
            </Form>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-1 order-1 lg:order-2">
            <div className="sticky top-24 bg-muted/30 p-8 rounded-lg border">
              <h2 className="text-xl font-semibold mb-6">Order Summary</h2>
              <div className="space-y-4">
                {cartItems.map(item => (
                  <div key={item.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="relative h-16 w-16 rounded-md overflow-hidden border">
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
                        <div className="absolute -top-2 -right-2 bg-secondary text-secondary-foreground text-xs rounded-full h-6 w-6 flex items-center justify-center font-bold">
                          {item.quantity}
                        </div>
                      </div>
                      <div>
                        <p className="font-semibold">{item.name}</p>
                      </div>
                    </div>
                    <p>${(item.price * item.quantity).toFixed(2)}</p>
                  </div>
                ))}
              </div>

              <Separator className="my-6" />

              <div className="space-y-2">
                <label htmlFor="coupon-code-checkout" className="text-sm font-medium">Gift card or discount code</label>
                <div className="flex space-x-2">
                  <Input
                    id="coupon-code-checkout"
                    placeholder="Enter code"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  />
                  <Button type="button" onClick={handleApplyCode} variant="secondary">Apply</Button>
                </div>
              </div>

              <Separator className="my-6" />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <p className="text-muted-foreground">Subtotal</p>
                  <p>${subtotal.toFixed(2)}</p>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span className="flex items-center gap-2">
                      Discount ({appliedCodes.find(c => c.promoType === 'discount')?.code})
                      <button type="button" onClick={() => removeCode(appliedCodes.find(c => c.promoType === 'discount')!.code)} className="text-muted-foreground hover:text-destructive">
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                    <span>-${discount.toFixed(2)}</span>
                  </div>
                )}

                {giftCardAmount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span className="flex items-center gap-2">
                      Gift Card ({appliedCodes.find(c => c.promoType === 'gift_card')?.code})
                      <button type="button" onClick={() => removeCode(appliedCodes.find(c => c.promoType === 'gift_card')!.code)} className="text-muted-foreground hover:text-destructive">
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                    <span>-${giftCardAmount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between">
                  <p className="text-muted-foreground">Shipping</p>
                  <p>${shippingCost.toFixed(2)}</p>
                </div>

                <div className="space-y-3 pt-4">
                  <p className="text-sm font-medium">Select Shipping Method</p>
                  <FormField
                    control={form.control}
                    name="shippingMethod"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        {Object.entries(SHIPPING_OPTIONS).map(([key, option]) => (
                          <div
                            key={key}
                            className={`flex items-center justify-between p-3 rounded-md border cursor-pointer transition-colors ${field.value === key ? 'border-primary bg-primary/5' : 'hover:border-slate-400'
                              }`}
                            onClick={() => field.onChange(key)}
                          >
                            <div className="flex items-center gap-2">
                              <div
                                className={`h-4 w-4 rounded-full border border-primary flex items-center justify-center ${field.value === key ? 'bg-primary' : ''
                                  }`}
                              >
                                {field.value === key && <div className="h-2 w-2 rounded-full bg-white" />}
                              </div>
                              <span className="text-sm">{option.label}</span>
                            </div>
                            <span className="text-sm font-medium">
                              {key === 'standard' &&
                                'threshold' in option &&
                                subtotal > (option as any).threshold
                                ? 'Free'
                                : `$${option.price.toFixed(2)}`}
                            </span>
                          </div>
                        ))}
                      </FormItem>
                    )}
                  />
                </div>

                <Separator className="my-4" />

                <div className="flex justify-between font-bold text-lg">
                  <p>Total</p>
                  <p>${finalTotal.toFixed(2)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </FormProvider>
    </div>
  );
}

