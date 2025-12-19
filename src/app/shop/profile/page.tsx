'use client';

import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { User, Mail, ShoppingBag, MapPin } from 'lucide-react';
import Link from 'next/link';
import type { UserProfile, ShippingAddress } from '@/lib/shop/products';

export default function ShopProfilePage() {
    const { user, isUserLoading, userRole } = useUser();
    const firestore = useFirestore();

    const userDocRef = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return doc(firestore, 'users', user.uid);
    }, [firestore, user]);

    const { data: userProfile, isLoading: isLoadingProfile } = useDoc<UserProfile>(userDocRef);

    const isLoading = isUserLoading || isLoadingProfile;

    const getInitials = (name: string | null | undefined) => {
        if (!name) return 'U';
        const parts = name.split(' ');
        if (parts.length > 1) {
            return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    if (isLoading) {
        return (
            <div className="container mx-auto py-8 px-4 max-w-2xl">
                <Skeleton className="h-10 w-48 mb-6" />
                <Card>
                    <CardHeader className="flex flex-row items-center gap-4">
                        <Skeleton className="h-16 w-16 rounded-full" />
                        <div className="space-y-2">
                            <Skeleton className="h-6 w-32" />
                            <Skeleton className="h-4 w-48" />
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-20 w-full" />
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="container mx-auto py-8 px-4 text-center">
                <p className="text-muted-foreground">Please log in to view your account.</p>
                <Link href="/login">
                    <Button className="mt-4">Log In</Button>
                </Link>
            </div>
        );
    }

    const shippingAddresses = (userProfile as any)?.shippingAddresses || [];

    return (
        <div className="container mx-auto py-8 px-4 max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight mb-6">My Account</h1>

            <div className="space-y-6">
                {/* Profile Card */}
                <Card>
                    <CardHeader className="flex flex-row items-center gap-4">
                        <Avatar className="h-16 w-16">
                            <AvatarImage src={user.photoURL || undefined} alt={user.displayName || ''} />
                            <AvatarFallback>{getInitials(user.displayName || user.email)}</AvatarFallback>
                        </Avatar>
                        <div>
                            <CardTitle>{user.displayName || 'User'}</CardTitle>
                            <CardDescription className="flex items-center gap-2">
                                <Mail className="h-4 w-4" />
                                {user.email}
                            </CardDescription>
                            {userRole && <Badge className="mt-2">{userRole}</Badge>}
                        </div>
                    </CardHeader>
                </Card>

                {/* Quick Links */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Quick Links</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-2">
                        <Link href="/orders">
                            <Button variant="outline" className="w-full justify-start">
                                <ShoppingBag className="mr-2 h-4 w-4" />
                                Order History
                            </Button>
                        </Link>
                    </CardContent>
                </Card>

                {/* Shipping Addresses */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <MapPin className="h-5 w-5" />
                            Shipping Addresses
                        </CardTitle>
                        <CardDescription>Your saved shipping addresses.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {shippingAddresses.length > 0 ? (
                            <div className="space-y-3">
                                {shippingAddresses.map((addr: ShippingAddress, index: number) => (
                                    <div key={addr.id || index} className="p-3 border rounded-lg">
                                        <p className="font-medium">{addr.name}</p>
                                        <p className="text-sm text-muted-foreground">{addr.address}</p>
                                        <p className="text-sm text-muted-foreground">
                                            {addr.city}, {addr.zip}
                                        </p>
                                        <p className="text-sm text-muted-foreground">{addr.country}</p>
                                        {addr.isDefault && <Badge variant="secondary" className="mt-2">Default</Badge>}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-muted-foreground text-sm">No shipping addresses saved.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
