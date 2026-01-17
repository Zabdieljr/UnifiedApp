'use client';

import { useCart } from '@/lib/shop/cart-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ShoppingCart, Plus, Minus, Trash2, Truck, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const FREE_SHIPPING_THRESHOLD = 100;

function CartSidebarItem({ item }: { item: { id: string; name: string; price: number; image: string; quantity: number } }) {
    const { updateQuantity, removeFromCart } = useCart();

    const handleIncrement = () => updateQuantity(item.id, item.quantity + 1);
    const handleDecrement = () => {
        if (item.quantity <= 1) {
            removeFromCart(item.id);
        } else {
            updateQuantity(item.id, item.quantity - 1);
        }
    };

    return (
        <div className="flex gap-3 py-3 group">
            {/* Thumbnail */}
            <Link href={`/shop/products/${item.id}`} className="relative h-16 w-16 flex-shrink-0 rounded-md overflow-hidden border bg-muted">
                <Image src={item.image} alt={item.name} fill className="object-cover" />
            </Link>

            {/* Details */}
            <div className="flex-1 min-w-0">
                <Link href={`/shop/products/${item.id}`} className="text-sm font-medium line-clamp-2 hover:text-primary transition-colors">
                    {item.name}
                </Link>
                <p className="text-base font-bold text-primary mt-1">${item.price.toFixed(2)}</p>

                {/* Quantity Controls */}
                <div className="flex items-center gap-1 mt-2">
                    <Button
                        variant="outline"
                        size="icon"
                        className="h-6 w-6"
                        onClick={handleDecrement}
                    >
                        {item.quantity <= 1 ? <Trash2 className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                    </Button>
                    <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                    <Button
                        variant="outline"
                        size="icon"
                        className="h-6 w-6"
                        onClick={handleIncrement}
                    >
                        <Plus className="h-3 w-3" />
                    </Button>
                </div>
            </div>
        </div>
    );
}

export function CartSidebar() {
    const { cartItems, subtotal, isLoading } = useCart();
    const pathname = usePathname();

    // Hide on cart/checkout pages
    const hiddenPaths = ['/shop/cart', '/shop/checkout', '/shop/order-confirmation'];
    const shouldHide = hiddenPaths.some(path => pathname.startsWith(path));

    if (shouldHide || isLoading) return null;

    const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
    const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

    // Empty cart state
    if (cartItems.length === 0) {
        return (
            <Card className="w-72 sticky top-24 hidden xl:block">
                <CardContent className="py-8 text-center">
                    <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground mt-3">Your cart is empty</p>
                    <Button asChild size="sm" variant="outline" className="mt-4">
                        <Link href="/shop/shop">Start Shopping</Link>
                    </Button>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="w-72 sticky top-24 hidden xl:flex flex-col max-h-[calc(100vh-120px)]">
            {/* Header */}
            <CardHeader className="pb-2 pt-4 px-4">
                <div className="flex items-center justify-between">
                    <div>
                        <span className="text-sm text-muted-foreground">Subtotal</span>
                        <p className="text-2xl font-bold text-primary">${subtotal.toFixed(2)}</p>
                    </div>
                    <div className="text-right">
                        <span className="text-xs font-medium bg-primary/10 text-primary px-2 py-1 rounded-full">
                            {itemCount} {itemCount === 1 ? 'item' : 'items'}
                        </span>
                    </div>
                </div>

                {/* Free Shipping Progress */}
                {amountToFreeShipping > 0 ? (
                    <div className="mt-3">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Truck className="h-3.5 w-3.5" />
                            <span>${amountToFreeShipping.toFixed(2)} away from FREE shipping</span>
                        </div>
                        <div className="mt-1.5 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-primary/80 to-primary transition-all duration-500"
                                style={{ width: `${freeShippingProgress}%` }}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="mt-3 flex items-center gap-2 text-xs text-green-600 font-medium">
                        <Truck className="h-3.5 w-3.5" />
                        <span>✓ You qualify for FREE shipping!</span>
                    </div>
                )}
            </CardHeader>

            <Separator />

            {/* Cart Items */}
            <ScrollArea className="flex-1 px-4">
                <div className="divide-y">
                    {cartItems.slice(0, 5).map(item => (
                        <CartSidebarItem key={item.id} item={item} />
                    ))}
                </div>
                {cartItems.length > 5 && (
                    <p className="text-xs text-muted-foreground text-center py-2">
                        +{cartItems.length - 5} more items in cart
                    </p>
                )}
            </ScrollArea>

            <Separator />

            {/* Footer */}
            <CardFooter className="flex-col gap-2 p-4">
                <Button asChild className="w-full" size="sm">
                    <Link href="/shop/cart" className="flex items-center justify-center gap-2">
                        Go to Cart
                        <ChevronRight className="h-4 w-4" />
                    </Link>
                </Button>
                <Button asChild variant="outline" className="w-full" size="sm">
                    <Link href="/shop/checkout">Proceed to Checkout</Link>
                </Button>
            </CardFooter>
        </Card>
    );
}
