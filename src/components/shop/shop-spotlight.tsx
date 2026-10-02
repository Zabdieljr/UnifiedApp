'use client';

import { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import {
    ShoppingBag,
    ChevronLeft,
    ChevronRight,
    Star,
    Tag,
    Sparkles,
    ArrowRight,
    Flame,
    ShoppingCart
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';
import type { Product } from '@/lib/shop/products';

interface ShopSpotlightProps {
    maxProducts?: number;
}

export function ShopSpotlight({ maxProducts = 5 }: ShopSpotlightProps) {
    const t = useTranslations('spotlight');
    const tc = useTranslations('common');
    const [activeIndex, setActiveIndex] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const autoPlayRef = useRef<NodeJS.Timeout | null>(null);
    const firestore = useFirestore();

    // Fetch featured products
    const productsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(
            collection(firestore, 'products'),
            where('featured', '==', true),
            where('status', '==', 'active'),
            limit(maxProducts)
        );
    }, [firestore, maxProducts]);

    const { data: products, isLoading: loading } = useCollection<Product>(productsQuery);

    // Auto-rotate carousel
    useEffect(() => {
        if (!isHovered && products && products.length > 1) {
            autoPlayRef.current = setInterval(() => {
                setActiveIndex(prev => (prev + 1) % products.length);
            }, 5000);
        }
        return () => {
            if (autoPlayRef.current) clearInterval(autoPlayRef.current);
        };
    }, [products?.length, isHovered]);

    const goNext = () => products && setActiveIndex(prev => (prev + 1) % products.length);
    const goPrev = () => products && setActiveIndex(prev => (prev - 1 + products.length) % products.length);



    if (loading) {
        return (
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500/5 via-background to-teal-500/5 border border-border/50 p-8">
                <div className="flex items-center justify-center h-64">
                    <div className="animate-pulse flex flex-col items-center gap-4">
                        <ShoppingBag className="w-12 h-12 text-emerald-500/50" />
                        <div className="h-4 w-32 bg-muted rounded" />
                    </div>
                </div>
            </div>
        );
    }

    if (!products || products.length === 0) return null;

    const activeProduct = products[activeIndex];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500/10 via-background to-teal-500/10 border border-border/50"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Header */}
            <div className="relative z-10 flex items-center justify-between p-6 pb-0">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500">
                        <ShoppingBag className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="font-bold text-lg flex items-center gap-2">
                            {t('shop')}
                            <Sparkles className="w-4 h-4 text-yellow-500" />
                        </h2>
                        <p className="text-xs text-muted-foreground">{t('shopTag')}</p>
                    </div>
                </div>
                <Link href="/shop">
                    <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground hover:text-emerald-600">
                        {tc('viewAll')}
                        <ArrowRight className="w-4 h-4" />
                    </Button>
                </Link>
            </div>

            {/* Main Content */}
            <div className="relative p-6">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeProduct.id}
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                        transition={{ duration: 0.3 }}
                        className="flex flex-col md:flex-row gap-6"
                    >
                        {/* Product Image */}
                        <Link
                            href={`/shop/products/${activeProduct.id}`}
                            className="relative w-full md:w-48 aspect-square rounded-xl overflow-hidden group shrink-0"
                        >
                            <Image
                                src={activeProduct.image || '/placeholder-product.png'}
                                alt={activeProduct.name}
                                fill
                                priority={true}
                                sizes="(max-width: 768px) 100vw, 200px"
                                className="object-cover transition-transform duration-500 group-hover:scale-110"
                            />
                            {/* Gradient Overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                            {/* Badges */}
                            <div className="absolute top-3 left-3 flex gap-2">
                                {activeProduct.discountPrice && (
                                    <Badge className="bg-red-500 text-white border-0">
                                        {t('sale')}
                                    </Badge>
                                )}
                                {activeProduct.featured && (
                                    <Badge variant="secondary" className="bg-black/50 backdrop-blur-sm text-white border-0">
                                        {t('featured')}
                                    </Badge>
                                )}
                            </div>

                            {/* Trending Badge */}
                            <div className="absolute bottom-3 left-3">
                                <Badge className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-0 gap-1">
                                    <Flame className="w-3 h-3" />
                                    {t('hot')}
                                </Badge>
                            </div>
                        </Link>

                        {/* Product Info */}
                        <div className="flex-1 flex flex-col">
                            <Link href={`/shop/products/${activeProduct.id}`}>
                                <h3 className="text-xl font-bold hover:text-emerald-600 transition-colors line-clamp-2">
                                    {activeProduct.name}
                                </h3>
                            </Link>

                            <p className="text-muted-foreground text-sm mt-2 line-clamp-2">
                                {activeProduct.description}
                            </p>

                            {/* Price */}
                            <div className="flex items-center gap-3 mt-4">
                                {activeProduct.discountPrice ? (
                                    <>
                                        <span className="text-2xl font-bold text-emerald-600">
                                            ${activeProduct.discountPrice.toFixed(2)}
                                        </span>
                                        <span className="text-lg text-muted-foreground line-through">
                                            ${activeProduct.price.toFixed(2)}
                                        </span>
                                    </>
                                ) : (
                                    <span className="text-2xl font-bold text-emerald-600">
                                        ${activeProduct.price.toFixed(2)}
                                    </span>
                                )}
                            </div>

                            {/* Stats */}
                            <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                                    <span className="font-medium text-foreground">4.8</span>
                                </div>
                                {activeProduct.stockQuantity !== undefined && (
                                    <div className="flex items-center gap-1">
                                        <Tag className="w-4 h-4" />
                                        <span>{activeProduct.stockQuantity > 10 ? t('inStock') : t('onlyLeft', { count: activeProduct.stockQuantity })}</span>
                                    </div>
                                )}
                            </div>

                            {/* CTA */}
                            <div className="mt-auto pt-4">
                                <Link href={`/shop/products/${activeProduct.id}`}>
                                    <Button className="w-full md:w-auto gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700">
                                        <ShoppingCart className="w-4 h-4" />
                                        {t('viewProduct')}
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Navigation Dots */}
            {products.length > 1 && (
                <div className="flex items-center justify-center gap-2 pb-6">
                    {products.map((_, idx) => (
                        <button
                            key={idx}
                            onClick={() => setActiveIndex(idx)}
                            className={`h-2 rounded-full transition-all duration-300 ${idx === activeIndex
                                ? 'w-8 bg-emerald-500'
                                : 'w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50'
                                }`}
                        />
                    ))}
                </div>
            )}

            {/* Navigation Arrows */}
            {products.length > 1 && isHovered && (
                <>
                    <motion.button
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        onClick={goPrev}
                        className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 backdrop-blur-sm border border-border/50 hover:bg-background shadow-lg"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </motion.button>
                    <motion.button
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        onClick={goNext}
                        className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 backdrop-blur-sm border border-border/50 hover:bg-background shadow-lg"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </motion.button>
                </>
            )}

            {/* Decorative Elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-emerald-500/20 to-transparent rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-teal-500/20 to-transparent rounded-full blur-3xl pointer-events-none" />
        </motion.div>
    );
}
