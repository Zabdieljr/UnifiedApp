

'use client';

import { useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ProductGridItem } from './product-grid-item';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Product, Category } from '@/lib/shop/products';
import { collection, query, where, Query } from 'firebase/firestore';
import type { Filters } from './filter-sidebar';

interface ProductListProps {
  filters: Filters;
  sortBy: string;
}

export function ProductList({ filters, sortBy }: ProductListProps) {
  const firestore = useFirestore();

  const categoriesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'categories') : null, [firestore]);
  const { data: categories, isLoading: isLoadingCategories } = useCollection<Category>(categoriesQuery);

  const categoryIdMap = useMemo(() => {
    if (!categories) return {};
    return categories.reduce((acc, category) => {
      acc[category.name] = category.id;
      return acc;
    }, {} as Record<string, string>);
  }, [categories]);

  const productsQuery = useMemoFirebase(() => {
    if (!firestore) return null;

    // If categories are needed for filtering but not yet loaded, wait.
    if (filters.categories.length > 0 && isLoadingCategories) {
      return null;
    }

    let q: Query = collection(firestore, 'products');

    // Always filter for active products
    q = query(q, where('status', '==', 'active'));

    if (filters.categories.length > 0) {
      const categoryIds = filters.categories.map(name => categoryIdMap[name]).filter(id => !!id);
      if (categoryIds.length > 0) {
        q = query(q, where('categoryId', 'in', categoryIds));
      } else {
        // If category names are selected but no corresponding IDs are found, return a query that finds nothing.
        return query(collection(firestore, 'products'), where('id', '==', 'non-existent-placeholder'));
      }
    }

    if (filters.forms.length > 0) {
      q = query(q, where('form', 'in', filters.forms));
    }

    return q;
  }, [firestore, filters, categoryIdMap, isLoadingCategories]);

  const { data: products, isLoading: isLoadingProducts } = useCollection<Product>(productsQuery);

  const sortedProducts = useMemo(() => {
    if (!products) return [];

    // Apply price filter
    let filtered = [...products];
    if (filters.priceRange) {
      filtered = filtered.filter(p => {
        const price = p.discountPrice || p.price;
        return price >= filters.priceRange!.min && price <= filters.priceRange!.max;
      });
    }

    // Sort
    if (sortBy === 'price-asc') {
      filtered.sort((a, b) => (a.discountPrice || a.price) - (b.discountPrice || b.price));
    } else if (sortBy === 'price-desc') {
      filtered.sort((a, b) => (b.discountPrice || b.price) - (a.discountPrice || a.price));
    } else if (sortBy === 'newest') {
      // Sort by featured first (as proxy for newest), then by name
      filtered.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    } else if (sortBy === 'rating') {
      // Sort by featured first (as proxy for top rated)
      filtered.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
    }
    // "best-selling" is default, no specific sort needed
    return filtered;
  }, [products, sortBy, filters.priceRange]);

  const isLoading = isLoadingProducts || (productsQuery === null && (filters.categories.length > 0 && isLoadingCategories));


  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={`skeleton-${i}`} className="flex flex-col gap-2 text-center">
            <Skeleton className="h-56 w-full" />
            <Skeleton className="h-6 w-3/4 mx-auto" />
            <Skeleton className="h-4 w-1/2 mx-auto" />
            <Skeleton className="h-4 w-1/4 mx-auto" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (!products || sortedProducts.length === 0) {
    return (
      <div className="text-center col-span-full py-12">
        <h3 className="text-2xl font-semibold">No Products Found</h3>
        <p className="text-muted-foreground mt-2">
          Try adjusting your filters or check back later.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
      {sortedProducts.map(product => (
        <ProductGridItem key={product.id} product={product} />
      ))}
    </div>
  );
}

