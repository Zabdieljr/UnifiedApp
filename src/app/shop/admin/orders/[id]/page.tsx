'use client';

import { useFirestore, useCollection, useUser } from '@/firebase';
import { collectionGroup, query, where, limit } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, MapPin, CreditCard, User, ShoppingBag, Calendar } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ShipStationManager } from '@/components/shop/admin/shipstation-manager';
import { format } from 'date-fns';
import { Separator } from '@/components/ui/separator';
import { useMemo } from 'react';

export default function AdminOrderDetailsPage() {
    const { id } = useParams();
    const firestore = useFirestore(); // Using hook to get firestore instance
    const { user, isUserLoading, userRole } = useUser();

    // Fetch the order. Order ID is unique so we search for it.
    // Note: we need to cast 'id' to string if it comes as array
    const orderId = Array.isArray(id) ? id[0] : id;

    const orderQuery = useMemo(() => {
        return firestore && userRole === 'Admin'
            ? query(collectionGroup(firestore, 'orders'), where('id', '==', orderId), limit(1))
            : null;
    }, [firestore, userRole, orderId]);

    const { data: orders, isLoading: isQueryLoading } = useCollection(orderQuery);
    const order = orders?.[0];

    const isLoading = isUserLoading || isQueryLoading;

    if (isLoading) {
        return <div className="p-8 flex justify-center">Loading order details...</div>;
    }

    if (!order) {
        return (
            <div className="p-8 space-y-4">
                <h1 className="text-2xl font-bold">Order not found</h1>
                <Button asChild>
                    <Link href="/shop/admin/orders">Back to Orders</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href="/shop/admin/orders">
                                <ArrowLeft className="h-4 w-4 mr-2" />
                                Manage Orders
                            </Link>
                        </Button>
                        <Button asChild variant="ghost" size="sm">
                            <Link href="/shop/admin">
                                Admin Dashboard
                            </Link>
                        </Button>
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight font-headline">Order #{order.id.slice(0, 8)}</h1>
                        <p className="text-muted-foreground flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            {order.orderDate?.seconds ? format(new Date(order.orderDate.seconds * 1000), 'MMMM d, yyyy h:mm a') : 'Date unavailable'}
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Order Items */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><ShoppingBag className="h-5 w-5" /> Items</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-4">
                                {order.items?.map((item: any, idx: number) => (
                                    <li key={idx} className="flex justify-between items-start border-b pb-4 last:border-0 last:pb-0">
                                        <div>
                                            <p className="font-medium">{item.name}</p>
                                            <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                                        </div>
                                        <p className="font-medium">${item.price?.toFixed(2)}</p>
                                    </li>
                                ))}
                            </ul>
                            <Separator className="my-4" />
                            <div className="flex justify-between items-center font-bold text-lg">
                                <span>Total</span>
                                <span>${order.total?.toFixed(2)}</span>
                            </div>
                        </CardContent>
                    </Card>

                    {/* ShipStation Manager */}
                    <ShipStationManager order={order} />
                </div>

                {/* Sidebar */}
                <div className="space-y-8">
                    {/* Customer Info */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" /> Customer</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="space-y-1">
                                    <p className="font-medium">{order.shippingAddress?.name}</p>
                                    <p className="text-sm text-muted-foreground">{order.email}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Shipping Info */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5" /> Shipping Address</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <address className="not-italic text-sm space-y-1">
                                <p>{order.shippingAddress?.address}</p>
                                <p>{order.shippingAddress?.city}, {order.shippingAddress?.zip}</p>
                                <p>{order.shippingAddress?.country}</p>
                            </address>
                        </CardContent>
                    </Card>

                    {/* Payment Info */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5" /> Payment</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Status:</span>
                                <span className="font-medium">{order.status}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Processor:</span>
                                <span className="font-medium">NMI</span>
                            </div>
                            {order.transactionId && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Ref:</span>
                                    <span className="font-mono text-xs">{order.transactionId}</span>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
