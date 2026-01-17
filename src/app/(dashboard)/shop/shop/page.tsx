
'use client';

import { useState } from 'react';
import { FilterSidebar, type Filters } from './_components/filter-sidebar';
import { ProductList } from './_components/product-list';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export const dynamic = 'force-dynamic';

export default function ShopPage() {
  const [filters, setFilters] = useState<Filters>({ categories: [], forms: [] });
  const [sortBy, setSortBy] = useState('best-selling');

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tight text-foreground font-headline">
          Foundational Wellness
        </h1>
        <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
          Explore our curated collection of foundational wellness products, designed to support your body&apos;s natural balance and vitality. From immune support to daily nutrients, find everything you need to build a strong foundation for your health.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-8">
        <FilterSidebar
          filters={filters}
          onFilterChange={setFilters}
          className="md:col-span-1"
          data-tour="shop-categories"
        />
        <main className="md:col-span-3 lg:col-span-4">
          <div className="flex justify-end mb-4">
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="best-selling">Best Selling</SelectItem>
                <SelectItem value="newest">Newest Arrivals</SelectItem>
                <SelectItem value="rating">Top Rated</SelectItem>
                <SelectItem value="price-asc">Price: Low to High</SelectItem>
                <SelectItem value="price-desc">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div data-tour="product-grid">
            <ProductList filters={filters} sortBy={sortBy} />
          </div>
        </main>
      </div>
    </div>
  );
}

