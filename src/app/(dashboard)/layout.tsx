
'use client';

// Force dynamic rendering on the dashboard to prevent Firebase auth errors during CI/CD builds
export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { signOut, User } from 'firebase/auth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AvatarWithStatus } from '@/components/ui/avatar-with-status';
import { StatusToggleMenu } from '@/components/ui/status-toggle-menu';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    SidebarProvider,
    Sidebar,
    SidebarContent,
    SidebarInset,
    SidebarTrigger,
} from '@/components/ui/sidebar';
import { DashboardNav } from '@/components/dashboard-nav';
import { Button } from '@/components/ui/button';
import { Search, Loader2, Bell, ShoppingCart, Scale } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState } from 'react';
import { updateLastSignInTimeAction } from '@/app/actions';
import { getUnreadNotificationCountAction } from '@/app/actions/notification-actions';
import { PendingApprovalPage } from '@/components/pending-approval-page';
import { useUser, useFirebase, useRTDB, useRole } from '@/firebase';
import { FloatingChat } from '@/components/chat/floating-chat';
import { SubscriptionProvider } from '@/context/subscription-context';
import { ref, onValue, off, serverTimestamp, onDisconnect, set } from 'firebase/database';
import { useCart } from '@/lib/shop/cart-context';
import { CartProvider } from '@/lib/shop/cart-context';
import { FavoritesProvider } from '@/lib/shop/favorites-context';
import { ConsentGate } from '@/components/legal/consent-gate';
import { PermissionGate } from '@/components/auth/permission-gate';


function DashboardMain({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const { toast } = useToast();
    const { auth } = useFirebase();
    const rtdb = useRTDB();
    const { user, isUserLoading } = useUser();
    const { userRole, isRoleLoading } = useRole();
    const { cartItems } = useCart();
    const cartItemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const [isSignInTimeUpdated, setIsSignInTimeUpdated] = useState(false);
    const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

    useEffect(() => {
        if (!isUserLoading && !user) {
            router.replace('/');
        }
    }, [isUserLoading, user, router]);

    useEffect(() => {
        if (!isRoleLoading && userRole === 'Investor' && pathname !== '/investors') {
            router.replace('/investors');
        }
    }, [isRoleLoading, userRole, pathname, router]);

    useEffect(() => {
        if (user && !isSignInTimeUpdated) {
            user.getIdToken().then(idToken => {
                updateLastSignInTimeAction(idToken);
                setIsSignInTimeUpdated(true);
            }).catch(error => {
                console.error("Failed to update last sign-in time:", error);
            });
        }
    }, [user, isSignInTimeUpdated]);

    // Fetch unread notification count
    useEffect(() => {
        if (!user) return;

        const fetchCount = async () => {
            const result = await getUnreadNotificationCountAction(user.uid);
            setUnreadNotificationCount(result.count || 0);
        };

        fetchCount();
        // Poll every 30 seconds
        const interval = setInterval(fetchCount, 30000);
        return () => clearInterval(interval);
    }, [user]);

    useEffect(() => {
        if (!user || !rtdb) return;

        const userStatusDatabaseRef = ref(rtdb, '/presence/' + user.uid);
        const infoConnectedRef = ref(rtdb, '.info/connected');

        let listener = onValue(infoConnectedRef, (snapshot) => {
            if (snapshot.val() === false) {
                return;
            }
            onDisconnect(userStatusDatabaseRef).set({
                state: 'offline',
                lastSeen: serverTimestamp(),
            }).then(() => {
                set(userStatusDatabaseRef, {
                    state: 'online',
                    lastSeen: serverTimestamp(),
                });
            });
        });

        return () => {
            if (infoConnectedRef && listener) {
                off(infoConnectedRef, 'value', listener);
            }
        };
    }, [user, rtdb]);

    const handleLogout = async () => {
        try {
            // Attempt to update presence (non-blocking - don't let this fail the logout)
            if (user && rtdb) {
                try {
                    const userStatusDatabaseRef = ref(rtdb, '/presence/' + user.uid);
                    await set(userStatusDatabaseRef, {
                        state: 'offline',
                        lastSeen: serverTimestamp(),
                    });
                } catch (presenceError) {
                    console.warn('Failed to update presence on logout:', presenceError);
                    // Continue with logout even if presence update fails
                }
            }
            if (auth) {
                await signOut(auth);
            }
            router.push('/');
            toast({
                title: 'Logged Out',
                description: 'You have been successfully logged out.',
            });
        } catch (error) {
            console.error('Logout Error:', error);
            toast({
                variant: 'destructive',
                title: 'Logout Failed',
                description: 'An error occurred while logging out. Please try again.',
            });
        }
    };

    const getInitials = (name: string | null | undefined) => {
        if (!name) return 'U';
        const names = name.split(' ');
        if (names.length > 1) {
            return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    // The main loading state is now handled by the FirebaseProvider
    if (isUserLoading || !user) {
        return null; // or a minimal layout skeleton if you prefer
    }

    const isPending = userRole === 'pending';

    return (
        <SidebarProvider>
            {!isPending && (
                <Sidebar data-tour="sidebar">
                    <SidebarContent>
                        <DashboardNav userRole={userRole} />
                    </SidebarContent>
                </Sidebar>
            )}
            <SidebarInset>
                <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6">
                    {!isPending && <SidebarTrigger className="md:hidden" />}
                    <div className="w-full flex-1">
                        {!isPending && (
                            <form>
                                <div className="relative" data-tour="search">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        type="search"
                                        placeholder="Search..."
                                        className="w-full appearance-none bg-background pl-8 shadow-none md:w-2/3 lg:w-1/3"
                                    />
                                </div>
                            </form>
                        )}
                    </div>
                    {/* Shopping Cart */}
                    {!isPending && (
                        <Link href="/shop/cart">
                            <Button variant="ghost" size="icon" className="relative">
                                <ShoppingCart className="h-5 w-5" />
                                {cartItemCount > 0 && (
                                    <Badge
                                        variant="destructive"
                                        className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full p-0 text-xs"
                                    >
                                        {cartItemCount > 9 ? '9+' : cartItemCount}
                                    </Badge>
                                )}
                            </Button>
                        </Link>
                    )}
                    {/* Notification Bell */}
                    {!isPending && (
                        <Link href="/notifications" data-tour="notifications">
                            <Button variant="ghost" size="icon" className="relative">
                                <Bell className="h-5 w-5" />
                                {unreadNotificationCount > 0 && (
                                    <Badge
                                        variant="destructive"
                                        className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full p-0 text-xs"
                                    >
                                        {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                                    </Badge>
                                )}
                            </Button>
                        </Link>
                    )}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="rounded-full p-0" data-tour="user-menu">
                                <AvatarWithStatus
                                    src={user?.photoURL}
                                    fallback={getInitials(user?.displayName)}
                                    alt={user?.displayName || 'User'}
                                    size="md"
                                    showToggle={false}
                                />
                                <span className="sr-only">Toggle user menu</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>
                                <div className="font-medium">{user?.displayName || "My Account"}</div>
                                <div className="text-xs text-muted-foreground">{user?.email}</div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <StatusToggleMenu />
                            <DropdownMenuSeparator />
                            {!isPending && (
                                <DropdownMenuItem asChild>
                                    <Link href="/settings">Settings</Link>
                                </DropdownMenuItem>
                            )}
                            {!isPending && <DropdownMenuItem>Support</DropdownMenuItem>}
                            {!isPending && <DropdownMenuSeparator />}
                            {!isPending && (
                                <DropdownMenuItem asChild>
                                    <Link href="/legal/platform-tos" className="flex items-center gap-2">
                                        <Scale className="h-3 w-3" />
                                        Terms & Privacy
                                    </Link>
                                </DropdownMenuItem>
                            )}
                            {!isPending && <DropdownMenuSeparator />}
                            <DropdownMenuItem onClick={handleLogout}>Logout</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </header>
                <main className="flex-1 p-4 sm:p-6 bg-background">
                    {isPending ? (
                        <PendingApprovalPage userName={user?.displayName} />
                    ) : (
                        <ConsentGate>
                            <PermissionGate>
                                {children}
                            </PermissionGate>
                        </ConsentGate>
                    )}
                </main>
                {!isPending && user && <FloatingChat />}
            </SidebarInset>
        </SidebarProvider>
    );
}


export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <CartProvider>
            <FavoritesProvider>
                <SubscriptionProvider>
                    <DashboardMain>{children}</DashboardMain>
                </SubscriptionProvider>
            </FavoritesProvider>
        </CartProvider>
    );
}

