
'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { Product } from '@/lib/shop/products';
import { PlaceHolderImages } from '@/lib/placeholder-images';

interface ProductGalleryProps {
  product: Product;
}

export function ProductGallery({ product }: ProductGalleryProps) {
  const productImages = [
    product.image,
    ...PlaceHolderImages.filter(p => p.id !== product.id).slice(0, 4).map(p => p.imageUrl)
  ];

  const [mainImage, setMainImage] = useState(product.image);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-square w-full rounded-lg overflow-hidden shadow-lg border">
        <Image
          src={mainImage}
          alt={product.name}
          fill
          priority
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 50vw"
        />
        {product.id === '1' && (
          <div className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded-full -rotate-12">New Formula!</div>
        )}
      </div>

      <Carousel className="w-full">
        <CarouselContent>
          {productImages.map((image, index) => (
            <CarouselItem key={index} className="basis-1/4">
              <Card
                className={cn("overflow-hidden cursor-pointer", mainImage === image && "border-primary")}
                onClick={() => setMainImage(image)}
              >
                <CardContent className="p-0 aspect-square relative">
                  <Image
                    src={image}
                    alt={`${product.name} thumbnail ${index + 1}`}
                    fill
                    sizes="(max-width: 768px) 25vw, 15vw"
                    className="object-cover"
                  />
                </CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className='-left-4' />
        <CarouselNext className='-right-4' />
      </Carousel>
    </div>
  );
}
