'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { Product } from '@/lib/shop/products';

interface BreadcrumbsProps {
  product: Product;
}

export function Breadcrumbs({ product }: BreadcrumbsProps) {
  return (
    <nav className="flex items-center text-sm text-muted-foreground">
      <Link href="/" className="hover:text-primary">
        Home
      </Link>
      <ChevronRight className="h-4 w-4 mx-1" />
      <Link href="/shop" className="hover:text-primary">
        Shop
      </Link>
      <ChevronRight className="h-4 w-4 mx-1" />
      <span className="text-foreground font-medium">{product.name}</span>
    </nav>
  );
}
