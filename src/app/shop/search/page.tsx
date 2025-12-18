
'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { ProductGridItem } from '../shop/_components/product-grid-item';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Product } from '@/lib/shop/products';
import { collection, query, where } from 'firebase/firestore';
import { useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

function SearchResults() {
  const searchParams = useSearchParams();
  const queryParam = searchParams.get('q') || '';
  const firestore = useFirestore();

  const productsQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'products'), where('status', '==', 'active')) : null),
    [firestore]
  );
  
  const { data: allProducts, isLoading } = useCollection<Product>(productsQuery);

  const filteredProducts = useMemo(() => {
    if (!allProducts) return [];
    if (!queryParam) return [];
    
    const lowercasedQuery = queryParam.toLowerCase();
    return allProducts.filter(product => 
      product.name.toLowerCase().includes(lowercasedQuery) ||
      product.description.toLowerCase().includes(lowercasedQuery)
    );
  }, [allProducts, queryParam]);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {queryParam ? (
        <>
          <h1 className="text-3xl font-bold tracking-tight font-headline mb-2">
            Search Results for "{queryParam}"
          </h1>
          <p className="text-muted-foreground mb-8">
            {isLoading ? 'Searching...' : `${filteredProducts.length} products found.`}
          </p>
        </>
      ) : (
        <div className="text-center py-12">
            <Search className="mx-auto h-16 w-16 text-muted-foreground" />
            <h3 className="text-2xl font-semibold mt-4">Search For Products</h3>
            <p className="text-muted-foreground mt-2">
                Use the search bar in the header to find what you're looking for.
            </p>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-2 text-center">
              <Skeleton className="h-56 w-full" />
              <Skeleton className="h-6 w-3/4 mx-auto" />
              <Skeleton className="h-4 w-1/2 mx-auto" />
              <Skeleton className="h-4 w-1/4 mx-auto" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {filteredProducts.map(product => (
            <ProductGridItem key={product.id} product={product} />
          ))}
        </div>
      ) : (
        queryParam && !isLoading && (
          <div className="text-center col-span-full py-12">
            <Search className="mx-auto h-16 w-16 text-muted-foreground" />
            <h3 className="text-2xl font-semibold mt-4">No Products Found</h3>
            <p className="text-muted-foreground mt-2">
              Your search for "{queryParam}" did not match any products.
            </p>
          </div>
        )
      )}
    </div>
  );
}

export default function SearchPage() {
    return (
        <Suspense fallback={<div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">Loading...</div>}>
            <SearchResults />
        </Suspense>
    )
}

