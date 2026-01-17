

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Heart, Star, Loader2 } from 'lucide-react';
import type { Product, Review } from '@/lib/shop/products';
import { useFavorites } from '@/lib/shop/favorites-context';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query } from 'firebase/firestore';
import { useMemo } from 'react';

interface ProductGridItemProps {
  product: Product;
}

export function ProductGridItem({ product }: ProductGridItemProps) {
  const firestore = useFirestore();
  const reviewsQuery = useMemoFirebase(
    () => firestore ? query(collection(firestore, `products/${product.id}/reviews`)) : null,
    [firestore, product.id]
  );
  const { data: reviews } = useCollection<Review>(reviewsQuery);

  const reviewCount = reviews?.length || 0;
  const rating = useMemo(() => {
    if (!reviews || reviews.length === 0) return 0;
    const total = reviews.reduce((acc, review) => acc + review.rating, 0);
    return total / reviews.length;
  }, [reviews]);

  const hasDiscount = product.discountPrice && product.discountPrice < product.price;

  const { isFavorite, addToFavorites, removeFromFavorites, isLoading: isLoadingFavorites } = useFavorites();
  const { toast } = useToast();
  const isProductFavorite = isFavorite(product.id);

  const handleFavoriteToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isLoadingFavorites) return;

    if (isProductFavorite) {
      removeFromFavorites(product.id);
      toast({ title: 'Removed from favorites' });
    } else {
      addToFavorites(product.id);
      toast({ title: 'Added to favorites' });
    }
  };


  return (
    <div className="group relative text-center flex flex-col h-full">
      <Link href={`/shop/products/${product.id}`} className="block mb-4">
        <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gray-200">
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-cover object-center transition-opacity duration-300 group-hover:opacity-0"
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
          />
          {product.secondaryImage && (
            <Image
              src={product.secondaryImage}
              alt={`${product.name} secondary image`}
              fill
              className="object-cover object-center opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
            />
          )}
          {product.featured && (
            <div className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded-full -rotate-12 z-10">Featured</div>
          )}
          {hasDiscount && (
            <div className="absolute top-2 right-2 bg-destructive text-destructive-foreground text-xs font-bold px-2 py-1 rounded-full z-10" style={product.featured ? { top: '2.5rem' } : {}}>
              -{Math.round(((product.price - product.discountPrice!) / product.price) * 100)}%
            </div>
          )}
        </div>
      </Link>
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-2 left-2 z-10 h-8 w-8 rounded-full bg-background/50 backdrop-blur-sm hover:bg-background"
        onClick={handleFavoriteToggle}
        disabled={isLoadingFavorites}
      >
        {isLoadingFavorites ? <Loader2 className="h-4 w-4 animate-spin" /> :
          <Heart className={cn("h-4 w-4", isProductFavorite && "fill-destructive text-destructive")} />
        }
        <span className="sr-only">Add to Favorites</span>
      </Button>
      <div className="flex flex-col flex-grow">
        <h3 className="text-md font-semibold text-foreground">
          <Link href={`/shop/products/${product.id}`}>
            <span aria-hidden="true" className="absolute inset-0" />
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted-foreground flex-grow">{product.description.split('.')[0]}.</p>
        <div className="mt-2 flex justify-center items-center gap-2">
          {reviewCount > 0 && (
            <>
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={cn("h-4 w-4", i < Math.floor(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300')} />
                ))}
              </div>
              <span className="text-xs text-muted-foreground">{rating.toFixed(1)} | {reviewCount} Reviews</span>
            </>
          )}
        </div>
        {/* Stock Level Indicator */}
        {product.stockQuantity <= 5 && product.stockQuantity > 0 && (
          <div className="mt-2 text-xs font-medium text-orange-600 dark:text-orange-400 animate-pulse">
            🔥 Only {product.stockQuantity} left in stock!
          </div>
        )}
        {product.stockQuantity === 0 && (
          <div className="mt-2 text-xs font-medium text-destructive">
            Out of Stock
          </div>
        )}
        <div className="mt-2 text-md font-medium text-foreground flex justify-center items-baseline gap-2">
          {hasDiscount ? (
            <>
              <p className="text-destructive">${product.discountPrice?.toFixed(2)}</p>
              <p className="text-muted-foreground line-through text-sm">${product.price.toFixed(2)}</p>
            </>
          ) : (
            <p>${product.price.toFixed(2)}</p>
          )}
        </div>
      </div>
      <div className="mt-4">
        <Button asChild variant="outline" className="w-full">
          <Link href={`/shop/products/${product.id}`}>Learn More</Link>
        </Button>
      </div>
    </div>
  );
}

