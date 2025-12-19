'use client';

import { useFirestore, useCollection, useUser } from '@/firebase';
import { collectionGroup, query, orderBy, limit } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, Eye } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import { useMemo } from 'react';

export default function AdminOrdersPage() {
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

    // Collection Group Query to get ALL orders
    // Only run if the user is confirmed as an admin
    const ordersQuery = useMemo(() => {
        return firestore && (user as any)?.role === 'admin'
            ? query(collectionGroup(firestore, 'orders'), orderBy('orderDate', 'desc'), limit(50))
            : null;
    }, [firestore, (user as any)?.role]);

    const { data: orders, isLoading: isQueryLoading, error } = useCollection(ordersQuery);

    const isLoading = isUserLoading || isQueryLoading;

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button asChild variant="outline" size="icon">
                        <Link href="/shop/admin">
                            <ArrowLeft className="h-4 w-4" />
                            <span className="sr-only">Back to Admin</span>
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight font-headline">Orders</h1>
                        <p className="text-muted-foreground">
                            View and manage customer orders.
                        </p>
                    </div>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Recent Orders</CardTitle>
                    <CardDescription>A list of the most recent orders across the store.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    ) : error ? (
                        <div className="text-center py-8 text-destructive">
                            <p className="font-semibold">Error loading orders</p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {(error as any).code === 'permission-denied'
                                    ? "You do not have permission to view orders. Please sure you are logged in as an admin."
                                    : error.message}
                            </p>
                            <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
                                Retry
                            </Button>
                        </div>
                    ) : !orders || orders.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            No orders found.
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Order ID</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Total</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>ShipStation</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {orders.map((order: any) => (
                                    <TableRow key={order.id}>
                                        <TableCell className="font-mono text-xs">{order.id.slice(0, 8)}...</TableCell>
                                        <TableCell>
                                            {order.orderDate?.seconds ? format(new Date(order.orderDate.seconds * 1000), 'MMM d, yyyy') : 'N/A'}
                                        </TableCell>
                                        <TableCell>{order.shippingAddress?.name || 'Guest'}</TableCell>
                                        <TableCell>${order.total?.toFixed(2) || '0.00'}</TableCell>
                                        <TableCell>
                                            <Badge variant={order.status === 'Paid' ? 'default' : order.status === 'Shipped' ? 'secondary' : 'outline'}>
                                                {order.status || 'Pending'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            {order.shipStationSync?.status === 'Synced' ? (
                                                <Badge variant="outline" className="border-green-500 text-green-500 bg-green-50/10">Synced</Badge>
                                            ) : order.shipStationSync?.status === 'Label Created' ? (
                                                <Badge variant="outline" className="border-blue-500 text-blue-500 bg-blue-50/10">Shipped</Badge>
                                            ) : (
                                                <span className="text-muted-foreground text-xs">-</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button asChild variant="ghost" size="sm">
                                                <Link href={`/shop/admin/orders/${order.id}`}>
                                                    <Eye className="h-4 w-4 mr-2" />
                                                    View
                                                </Link>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
