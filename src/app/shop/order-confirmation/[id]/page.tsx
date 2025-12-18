'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useFirestore, useUser } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Order } from '@/lib/shop/products';
import { Loader2, CheckCircle, Package, MapPin, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useCart } from '@/lib/shop/cart-context';

export default function OrderConfirmationPage() {
    const { id } = useParams();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const { clearCart } = useCart();
    const cartCleared = useRef(false);

    useEffect(() => {
        // Clear cart on mount to ensure checkout doesn't redirect prematurely
        if (!cartCleared.current) {
            clearCart();
            cartCleared.current = true;
        }
    }, [clearCart]);

    useEffect(() => {
        async function fetchOrder() {
            if (!firestore || !id || isUserLoading) return;

            setLoading(true);
            try {
                // Strategy: Try authenticatd user path first if user exists, then fallback to public path.
                // Or simply try both if needed, but prioritizing the most likely.

                let foundOrder: Order | null = null;

                if (user) {
                    const userOrderRef = doc(firestore, `users/${user.uid}/orders/${id}`);
                    const userOrderSnap = await getDoc(userOrderRef);
                    if (userOrderSnap.exists()) {
                        foundOrder = userOrderSnap.data() as Order;
                    }
                }

                if (!foundOrder) {
                    // Try public orders collection (for guests or fallback)
                    const publicOrderRef = doc(firestore, 'orders', id as string);
                    const publicOrderSnap = await getDoc(publicOrderRef);
                    if (publicOrderSnap.exists()) {
                        foundOrder = publicOrderSnap.data() as Order;
                    }
                }

                if (foundOrder) {
                    setOrder(foundOrder);
                } else {
                    console.error("Order not found in either user or public collection");
                }
            } catch (error) {
                console.error("Error fetching order:", error);
            } finally {
                setLoading(false);
            }
        }

        fetchOrder();
    }, [firestore, id, user, isUserLoading]);

    if (loading || isUserLoading) {
        return (
            <div className="flex h-[50vh] w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!order) {
        return (
            <div className="container mx-auto max-w-2xl py-12 text-center">
                <h1 className="text-2xl font-bold mb-4">Order Not Found</h1>
                <p className="text-muted-foreground mb-8">We couldn't find the order details you're looking for.</p>
                <Button asChild>
                    <Link href="/">Return to Home</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="container mx-auto max-w-3xl py-12 px-4">
            <div className="bg-card border rounded-lg p-8 shadow-sm text-center mb-8">
                <div className="flex justify-center mb-4">
                    <CheckCircle className="h-16 w-16 text-green-500" />
                </div>
                <h1 className="text-3xl font-bold mb-2">Order Confirmed!</h1>
                <p className="text-muted-foreground">
                    Thank you for your purchase. Your order <span className="font-mono font-medium text-foreground">#{order.id}</span> has been received.
                </p>
            </div>

            <div className="grid gap-8 md:grid-cols-2">
                <div className="space-y-6">
                    <div className="bg-card border rounded-lg p-6">
                        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                            <Package className="h-5 w-5" /> Order Items
                        </h2>
                        <div className="space-y-4">
                            {order.items.map((item, index) => (
                                <div key={index} className="flex justify-between items-center border-b pb-2 last:border-0 last:pb-0">
                                    <div>
                                        <p className="font-medium">{item.name}</p>
                                        <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                                    </div>
                                    <p className="font-medium">${(item.price * item.quantity).toFixed(2)}</p>
                                </div>
                            ))}
                            <div className="flex justify-between items-center pt-4 font-bold text-lg">
                                <span>Total</span>
                                <span>${order.totalAmount.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-card border rounded-lg p-6">
                        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                            <MapPin className="h-5 w-5" /> Shipping Details
                        </h2>
                        <address className="not-italic text-muted-foreground">
                            <p className="font-medium text-foreground">{order.shippingAddress.name}</p>
                            <p>{order.shippingAddress.address}</p>
                            <p>{order.shippingAddress.city}, {order.shippingAddress.zip}</p>
                            <p>{order.shippingAddress.country}</p>
                        </address>
                    </div>

                    <div className="bg-card border rounded-lg p-6">
                        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                            <CreditCard className="h-5 w-5" /> Payment Status
                        </h2>
                        <div className="flex justify-between">
                            <span>Transaction ID:</span>
                            <span className="font-mono text-sm">{order.transactionId}</span>
                        </div>
                        <div className="flex justify-between mt-2">
                            <span>Status:</span>
                            <span className="text-green-600 font-medium">{order.status}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-12 flex justify-center gap-4">
                <Button asChild size="lg" variant="outline">
                    <Link href="/">Continue Shopping</Link>
                </Button>
                <Button asChild size="lg">
                    <Link href={`/profile/orders/${order.id}`}>Track Order</Link>
                </Button>
            </div>
        </div>
    );
}
