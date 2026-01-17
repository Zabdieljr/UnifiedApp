
'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { Card } from '@/components/ui/card';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Product } from '@/lib/shop/products';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Star } from 'lucide-react';
import { useCart } from '@/lib/shop/cart-context';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export function RelatedProducts({ currentProductId }: { currentProductId: string }) {
  const firestore = useFirestore();
  const productsQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'products'), where('status', '==', 'active')) : null),
    [firestore]
  );
  const { data: products, isLoading } = useCollection<Product>(productsQuery);
  const { addToCart } = useCart();
  const { toast } = useToast();

  const relatedProducts = useMemo(() => {
    if (!products) return [];
    // Simple logic: filter out current product and take a few others.
    return products.filter((p) => p.id !== currentProductId).slice(0, 5);
  }, [products, currentProductId]);

  const handleAddToCart = (product: Product) => {
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
    });
    toast({
      title: "Added to cart",
      description: `${product.name} has been added.`,
    });
  };


  return (
    <div className="w-full py-12">
      <h2 className="text-2xl font-bold mb-6 text-center font-headline">Pair it With</h2>
      <TooltipProvider>
        <Carousel
          opts={{
            align: 'start',
          }}
          className="w-full max-w-4xl mx-auto"
        >
          <CarouselContent>
            {isLoading &&
              Array.from({ length: 3 }).map((_, i) => (
                <CarouselItem key={i} className="md:basis-1/2 lg:basis-1/3">
                  <Card className="p-4">
                    <Skeleton className="aspect-square w-full rounded-lg mb-4" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/2 mt-2" />
                    <Skeleton className="h-4 w-1/4 mt-1" />
                    <Skeleton className="h-9 w-full mt-4" />
                  </Card>
                </CarouselItem>
              ))}

            {relatedProducts.map((product) => (
              <CarouselItem key={product.id} className="md:basis-1/2 lg:basis-1/3">
                <div className="p-1 h-full">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Card className="text-center p-4 h-full flex flex-col items-center">
                        <Link href={`/shop/products/${product.id}`} className="block mb-4 flex-shrink-0">
                          <div className="relative aspect-square w-32 h-32 mx-auto">
                            <Image
                              src={product.image}
                              alt={product.name}
                              fill
                              className="object-contain"
                              sizes="(max-width: 768px) 30vw, 15vw"
                            />
                          </div>
                        </Link>
                        <div className="flex flex-col flex-grow justify-between w-full">
                          <div>
                            <h3 className="font-semibold text-sm hover:text-primary">
                              <Link href={`/shop/products/${product.id}`}>{product.name}</Link>
                            </h3>
                            <div className="flex justify-center items-center gap-1 my-2">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                              ))}
                              <span className="text-xs text-muted-foreground ml-1">(757 Reviews)</span>
                            </div>
                            <p className="text-sm font-medium">${product.price.toFixed(2)}</p>
                          </div>
                          <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => handleAddToCart(product)}>Add</Button>
                        </div>
                      </Card>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-xs bg-background border p-4 shadow-lg rounded-lg">
                      <p className="text-sm text-foreground">{product.description}</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-12" />
          <CarouselNext className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-12" />
        </Carousel>
      </TooltipProvider>
    </div>
  );
}
