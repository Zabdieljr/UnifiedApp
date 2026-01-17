
'use client';

import { useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Product } from '@/lib/shop/products';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/lib/shop/cart-context';
import { useToast } from '@/hooks/use-toast';

interface AlsoAvailableInProps {
  product: Product;
}

export function AlsoAvailableIn({ product }: AlsoAvailableInProps) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const { addToCart } = useCart();

  const relatedProductIds = useMemo(
    () => product.availableIn?.map((p) => p.id) || [],
    [product]
  );

  const relatedProductsQuery = useMemoFirebase(
    () =>
      firestore && relatedProductIds.length > 0
        ? query(collection(firestore, 'products'), where('id', 'in', relatedProductIds))
        : null,
    [firestore, relatedProductIds]
  );

  const { data: relatedProducts, isLoading } = useCollection<Product>(relatedProductsQuery);

  const handleAddToCart = (productToAdd: Product) => {
    addToCart({
      id: productToAdd.id,
      name: productToAdd.name,
      price: productToAdd.price,
      image: productToAdd.image,
    });
    toast({
      title: 'Added to cart',
      description: `${productToAdd.name} has been added.`,
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  if (!relatedProducts || relatedProducts.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold font-headline">Also Available In</h3>
      <div className="space-y-2">
        {relatedProducts.map((related) => (
          <div
            key={related.id}
            className="flex items-center gap-4 rounded-lg border p-3"
          >
            <Link href={`/shop/products/${related.id}`} className="flex-shrink-0">
              <div className="relative h-14 w-14 rounded-md overflow-hidden border">
                <Image
                  src={related.image}
                  alt={related.name}
                  fill
                  className="object-cover"
                />
              </div>
            </Link>
            <div className="flex-grow">
              <Link
                href={`/shop/products/${related.id}`}
                className="font-medium hover:text-primary"
              >
                {related.name}
              </Link>
              <p className="text-sm text-muted-foreground">${related.price.toFixed(2)}</p>
            </div>
            <Button
              size="icon"
              variant="outline"
              onClick={() => handleAddToCart(related)}
              aria-label={`Add ${related.name} to cart`}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
