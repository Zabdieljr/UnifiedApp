
'use client';

import Image from 'next/image';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import type { Product } from '@/lib/shop/products';

interface PrimaryIngredientsProps {
  product: Product;
}

export function PrimaryIngredients({ product }: PrimaryIngredientsProps) {
  if (!product.primaryIngredients || !product.ingredientsImage) {
    return null;
  }

  return (
    <div className="py-12">
      <h2 className="text-3xl font-bold text-center mb-10 font-headline tracking-tight">
        Primary Ingredients
      </h2>
      <div className="grid md:grid-cols-3 gap-12 items-center">
        <div className="relative aspect-square">
          <Image
            src={product.ingredientsImage}
            alt="Primary ingredients illustration"
            fill
            className="object-contain"
          />
        </div>
        <div className="md:col-span-2">
          <Accordion type="single" collapsible defaultValue={product.primaryIngredients[0]?.name}>
            {product.primaryIngredients.map((ingredient) => (
              <AccordionItem value={ingredient.name} key={ingredient.name}>
                <AccordionTrigger className="text-lg font-semibold text-left hover:no-underline">
                  {ingredient.name}
                </AccordionTrigger>
                <AccordionContent className="text-base text-muted-foreground">
                  {ingredient.description}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </div>
  );
}
