

'use client';

import { useParams } from 'next/navigation';
import { doc, collection, query } from 'firebase/firestore';
import { Star } from 'lucide-react';
import { useDoc, useFirestore, useMemoFirebase, useCollection, useUser } from '@/firebase';
import type { Product, Review } from '@/lib/shop/products';
import { useMemo } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';

import { Breadcrumbs } from './_components/breadcrumbs';
import { ProductGallery } from './_components/product-gallery';
import { PurchaseOptions } from './_components/purchase-options';
import { ProductActions } from './_components/product-actions';
import { InfoAccordion } from './_components/info-accordion';
import { RelatedProducts } from './_components/related-products';
import { AlsoAvailableIn } from './_components/also-available-in';
import { ProductBadges } from './_components/product-badges';
import { PrimaryIngredients } from './_components/primary-ingredients';
import { ProductSynergySection } from './_components/product-synergy';
import { InfoBox } from './_components/info-box';
import { ReviewsSection } from './_components/reviews-section';
import { FrequentlyBoughtTogether } from './_components/frequently-bought-together';
import { cn } from '@/lib/utils';
import { ReviewForm } from './_components/review-form';

export const dynamic = 'force-dynamic';

export default function ProductDetailPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const params = useParams();
  const id = params.id as string;

  const productRef = useMemoFirebase(
    () => (firestore && id ? doc(firestore, 'products', id) : null),
    [firestore, id]
  );
  const reviewsQuery = useMemoFirebase(
    () => (firestore && id ? query(collection(firestore, `products/${id}/reviews`)) : null),
    [firestore, id]
  );

  const { data: product, isLoading: isLoadingProduct } = useDoc<Product>(productRef);
  const { data: reviews, isLoading: isLoadingReviews } = useCollection<Review>(reviewsQuery);

  const isLoading = isLoadingProduct || isLoadingReviews;

  const { reviewCount, averageRating } = useMemo(() => {
    if (!reviews || reviews.length === 0) {
      return { reviewCount: 0, averageRating: 0 };
    }
    const totalRating = reviews.reduce((acc, review) => acc + review.rating, 0);
    return {
      reviewCount: reviews.length,
      averageRating: totalRating / reviews.length,
    };
  }, [reviews]);

  if (isLoading) {
    return <ProductPageSkeleton />;
  }

  if (!product) {
    return (
      <div className="container mx-auto py-12 px-4 text-center">
        <h1 className="text-2xl font-bold">Product Not Found</h1>
        <p className="text-muted-foreground mt-2">We couldn't find the product you're looking for.</p>
      </div>
    );
  }

  const hasDiscount = product.discountPrice && product.discountPrice < product.price;

  return (
    <>
      <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <Breadcrumbs product={product} />
        <div className="grid md:grid-cols-2 gap-12 items-start mt-6">
          <div className="flex flex-col gap-4">
            <ProductGallery product={product} />
          </div>
          <div className="flex flex-col gap-4">
            <h1 className="text-4xl font-bold tracking-tight font-headline">{product.name}</h1>

            <div className="flex items-baseline gap-2">
              {hasDiscount ? (
                <>
                  <p className="text-3xl font-semibold text-destructive">${product.discountPrice?.toFixed(2)}</p>
                  <p className="text-2xl font-medium text-muted-foreground line-through">${product.price.toFixed(2)}</p>
                </>
              ) : (
                <p className="text-3xl font-semibold text-foreground">${product.price.toFixed(2)}</p>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {reviewCount > 0 && (
                <>
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={cn("h-5 w-5", i < Math.floor(averageRating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300')} />
                    ))}
                  </div>
                  <span className="text-muted-foreground text-sm">({reviewCount} reviews)</span>
                </>
              )}
              <span className="text-muted-foreground text-sm ml-2 pl-3 border-l">{product.size}</span>
              <span className="text-muted-foreground text-sm ml-2 pl-3 border-l">SKU: {product.sku}</span>
            </div>

            <ProductBadges badges={product.badges || []} />

            <p className="text-base text-muted-foreground leading-relaxed pt-4">{product.description}</p>

            <PurchaseOptions product={product} />

            <ProductActions product={product} />

            <Separator className="my-2" />

            {product.infoBox && product.infoBox.enabled && (
              <InfoBox infoBox={product.infoBox} />
            )}

            {product.availableIn && product.availableIn.length > 0 && (
              <AlsoAvailableIn product={product} />
            )}

            <div className="mt-6">
              <InfoAccordion />
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground p-4 border rounded-lg bg-muted/30">
              <Star className="h-6 w-6 text-primary flex-shrink-0" />
              <div>
                <p className="font-bold text-foreground">SATISFACTION GUARANTEE</p>
                <p>Receive a full refund if you aren&apos;t 100% satisfied with a first-time purchase.</p>
              </div>
            </div>

          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <ProductSynergySection />
        <FrequentlyBoughtTogether currentProduct={product} />
      </div>

      <Separator className="my-12" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <ReviewsSection productId={product.id} />
        {user && <ReviewForm productId={product.id} productName={product.name} />}
      </div>

      <Separator className="my-12" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <RelatedProducts currentProductId={product.id} />
      </div>
      <Separator className="my-12" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <PrimaryIngredients product={product} />
      </div>
    </>
  );
}

function ProductPageSkeleton() {
  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <Skeleton className="h-5 w-1/3 mb-6" />
      <div className="grid md:grid-cols-2 gap-12 items-start">
        <div className="flex flex-col gap-4">
          <Skeleton className="aspect-square w-full rounded-lg" />
          <div className="grid grid-cols-4 gap-2">
            <Skeleton className="aspect-square w-full rounded-lg" />
            <Skeleton className="aspect-square w-full rounded-lg" />
            <Skeleton className="aspect-square w-full rounded-lg" />
            <Skeleton className="aspect-square w-full rounded-lg" />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-8 w-1/4" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  )
}
