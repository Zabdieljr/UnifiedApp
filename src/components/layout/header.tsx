
"use client";

import Link from 'next/link';
import { useBrand } from '@/context/brand-context';
import { ShoppingCart, Wrench, Package, LogOut, LogIn, Menu, User, Loader2, Contact, LayoutDashboard, BarChart3, ShoppingBag, FileText, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCart } from '@/lib/shop/cart-context';
import { useAuth, useUser } from '@/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AvatarWithStatus } from '@/components/ui/avatar-with-status';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet"
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { SearchBar } from '@/app/(dashboard)/shop/_components/search-bar';
import { usePermissions } from '@/hooks/use-permissions';
import { StatusToggleMenu } from '@/components/ui/status-toggle-menu';

type HeaderConfig = {
  siteName: string;
  logoUrl: string;
  navLinks: { id: string; label: string; href: string }[];
  announcementBar: { enabled: boolean; text: string };
};

interface HeaderProps {
  studioMode?: boolean;
  config?: HeaderConfig;
}

export default function Header({ studioMode = false, config }: HeaderProps) {
  const { cartItems, isLoading: isCartLoading } = useCart();
  const { user, isUserLoading, userRole } = useUser();
  const { hasPermission } = usePermissions();
  const auth = useAuth();
  const router = useRouter();
  const [isMenuOpen, setMenuOpen] = useState(false);
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleSignOut = async () => {
    await signOut(auth);
    router.push('/login');
  };

  const getInitials = (email: string | null | undefined) => {
    if (!email) return 'U';
    return email.charAt(0).toUpperCase();
  };

  // Use studio config if provided, otherwise use defaults
  const { brand } = useBrand();
  const siteName = config?.siteName || brand?.identity?.name || 'Store';
  // Always include Community link for navigation back to main app
  const defaultLinks = [
    { id: 'shop', label: 'Shop', href: '/shop' },
    { id: 'community', label: 'Community', href: '/community' },
  ];
  const navLinks = config?.navLinks
    ? [...config.navLinks.filter(l => l.label !== 'Community'), { id: 'community', label: 'Community', href: '/community' }]
    : defaultLinks;

  return (

    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        <div className="md:hidden mr-2">
          <Sheet open={isMenuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon"><Menu /></Button>
            </SheetTrigger>
            <SheetContent side="left">
              <div className='flex flex-col gap-4 py-8'>
                <Link href="/shop" className="mr-6 flex items-center space-x-2" onClick={() => setMenuOpen(false)}>
                  <Package className="h-6 w-6 text-primary" />
                  <span className="font-bold sm:inline-block text-lg font-headline">{siteName}</span>
                </Link>
                <div className="pt-4">
                  <SearchBar />
                </div>
                {navLinks.map(link => (
                  <Link key={link.label} href={link.href} className="text-lg font-medium text-foreground transition-colors hover:text-primary" onClick={() => setMenuOpen(false)}>
                    {link.label}
                  </Link>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <Link href="/shop" className="mr-6 flex items-center space-x-2">
          <Package className="h-6 w-6 text-primary" />
          <span className="font-bold hidden sm:inline-block text-lg font-headline">
            {siteName}
          </span>
        </Link>
        <nav className="flex-1 items-center gap-6 text-sm hidden md:flex">
          {navLinks.map(link => (
            <Link key={link.label} href={link.href} className="font-medium text-muted-foreground transition-colors hover:text-foreground">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-1 items-center justify-end space-x-2">
          <div className="hidden md:block">
            <SearchBar />
          </div>
          <Link href="/shop/cart">
            <Button variant="ghost" size="icon" className="relative" aria-label="Shopping Cart">
              {isCartLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <ShoppingCart className="h-5 w-5" />
                  {itemCount > 0 && (
                    <Badge
                      variant="destructive"
                      className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full p-0 text-xs"
                    >
                      {itemCount}
                    </Badge>
                  )}
                </>
              )}
            </Button>
          </Link>

          {isUserLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full p-0">
                  <AvatarWithStatus
                    src={user.photoURL}
                    fallback={getInitials(user.email)}
                    alt={user.displayName || user.email || ''}
                    size="md"
                    showToggle={false}
                  />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {user.displayName || 'User'}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email}
                    </p>
                    {userRole && <Badge variant="secondary" className="mt-2 w-fit">{userRole}</Badge>}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <StatusToggleMenu />
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/shop/profile')}>
                  <User className="mr-2 h-4 w-4" />
                  <span>My Account</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push('/orders')}>
                  <ShoppingBag className="mr-2 h-4 w-4" />
                  <span>Order History</span>
                </DropdownMenuItem>
                {userRole === 'affiliate' && (
                  <DropdownMenuItem onClick={() => router.push('/profile/affiliate')}>
                    <BarChart3 className="mr-2 h-4 w-4" />
                    <span>Affiliate</span>
                  </DropdownMenuItem>
                )}
                {hasPermission('Users', 'view') && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Admin</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => router.push('/shop/admin')}>
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      <span>Dashboard</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push('/shop/admin/studio')}>
                      <FileText className="mr-2 h-4 w-4" />
                      <span>Aetheria Studio</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push('/shop/admin/shop')}>
                      <ShoppingCart className="mr-2 h-4 w-4" />
                      <span>Manage Products</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push('/shop/admin/roles')}>
                      <Contact className="mr-2 h-4 w-4" />
                      <span>Manage Roles</span>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link href="/login">
              <Button variant="ghost">
                <LogIn className="mr-2 h-4 w-4" />
                Login
              </Button>
            </Link>
          )
          }
        </div>
      </div>
    </header>
  );
}

