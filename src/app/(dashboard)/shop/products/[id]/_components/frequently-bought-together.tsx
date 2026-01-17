'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import { Plus, ShoppingCart, Check } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Product } from '@/lib/shop/products';
import { collection, query, where, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/lib/shop/cart-context';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';

interface FrequentlyBoughtTogetherProps {
    currentProduct: Product;
}

export function FrequentlyBoughtTogether({ currentProduct }: FrequentlyBoughtTogetherProps) {
    const firestore = useFirestore();
    const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set([currentProduct.id]));
    const { addToCart } = useCart();
    const { toast } = useToast();

    // Fetch related products (simple: same category or featured)
    const relatedQuery = useMemoFirebase(
        () => firestore
            ? query(
                collection(firestore, 'products'),
                where('status', '==', 'active'),
                limit(10)
            )
            : null,
        [firestore]
    );

    const { data: products, isLoading } = useCollection<Product>(relatedQuery);

    const bundleProducts = useMemo(() => {
        if (!products) return [];
        // Get 2 related products (not current)
        return products
            .filter(p => p.id !== currentProduct.id)
            .slice(0, 2);
    }, [products, currentProduct.id]);

    const allBundleItems = [currentProduct, ...bundleProducts];

    const toggleProduct = (productId: string) => {
        const newSelected = new Set(selectedProducts);
        if (newSelected.has(productId)) {
            // Don't allow deselecting the main product
            if (productId !== currentProduct.id) {
                newSelected.delete(productId);
            }
        } else {
            newSelected.add(productId);
        }
        setSelectedProducts(newSelected);
    };

    const selectedItems = allBundleItems.filter(p => selectedProducts.has(p.id));
    const totalPrice = selectedItems.reduce((acc, p) => acc + (p.discountPrice || p.price), 0);
    const originalPrice = selectedItems.reduce((acc, p) => acc + p.price, 0);
    const savings = originalPrice - totalPrice;

    const handleAddBundle = () => {
        selectedItems.forEach(product => {
            addToCart({
                id: product.id,
                name: product.name,
                price: product.discountPrice || product.price,
                image: product.image,
            });
        });
        toast({
            title: "Bundle Added to Cart!",
            description: `${selectedItems.length} items added to your cart.`,
        });
    };

    if (isLoading) {
        return (
            <Card className="my-8">
                <CardHeader>
                    <Skeleton className="h-6 w-64" />
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                    <Skeleton className="w-24 h-24 rounded-lg" />
                    <Skeleton className="w-6 h-6" />
                    <Skeleton className="w-24 h-24 rounded-lg" />
                    <Skeleton className="w-6 h-6" />
                    <Skeleton className="w-24 h-24 rounded-lg" />
                </CardContent>
            </Card>
        );
    }

    if (bundleProducts.length === 0) return null;

    return (
        <Card className="my-8 border-2 border-dashed border-primary/20 bg-primary/5">
            <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5 text-primary" />
                    Frequently Bought Together
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex flex-wrap items-center justify-center gap-2 md:gap-4">
                    {allBundleItems.map((product, index) => (
                        <div key={product.id} className="flex items-center gap-2 md:gap-4">
                            <div
                                className={`relative p-2 rounded-lg border-2 cursor-pointer transition-all ${selectedProducts.has(product.id)
                                        ? 'border-primary bg-background'
                                        : 'border-muted opacity-50'
                                    }`}
                                onClick={() => toggleProduct(product.id)}
                            >
                                <div className="absolute -top-2 -left-2 z-10">
                                    <div className={`w-5 h-5 rounded-full flex items-center justify-center ${selectedProducts.has(product.id)
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-muted text-muted-foreground'
                                        }`}>
                                        {selectedProducts.has(product.id) ? (
                                            <Check className="w-3 h-3" />
                                        ) : null}
                                    </div>
                                </div>
                                <div className="relative w-20 h-20 md:w-24 md:h-24">
                                    <Image
                                        src={product.image}
                                        alt={product.name}
                                        fill
                                        className="object-contain"
                                        sizes="100px"
                                    />
                                </div>
                                <p className="text-xs text-center mt-1 font-medium truncate max-w-[80px] md:max-w-[96px]">
                                    {product.name}
                                </p>
                                <p className="text-xs text-center text-muted-foreground">
                                    ${(product.discountPrice || product.price).toFixed(2)}
                                </p>
                            </div>
                            {index < allBundleItems.length - 1 && (
                                <Plus className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                            )}
                        </div>
                    ))}
                </div>
            </CardContent>
            <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t pt-4">
                <div className="text-center sm:text-left">
                    <p className="text-sm text-muted-foreground">
                        Total for {selectedItems.length} items:
                    </p>
                    <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-primary">${totalPrice.toFixed(2)}</span>
                        {savings > 0 && (
                            <span className="text-sm text-muted-foreground line-through">${originalPrice.toFixed(2)}</span>
                        )}
                    </div>
                    {savings > 0 && (
                        <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                            You save ${savings.toFixed(2)}!
                        </p>
                    )}
                </div>
                <Button
                    size="lg"
                    className="w-full sm:w-auto"
                    onClick={handleAddBundle}
                    disabled={selectedItems.length === 0}
                >
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    Add {selectedItems.length} to Cart
                </Button>
            </CardFooter>
        </Card>
    );
}
