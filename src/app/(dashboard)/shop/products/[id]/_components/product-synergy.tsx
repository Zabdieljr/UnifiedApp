
'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from '@/components/ui/carousel';
import { cn } from '@/lib/utils';
import Autoplay from "embla-carousel-autoplay";
import { Mountain } from 'lucide-react';

const synergySlides = [
    {
        title: 'Pure Fruit Synergy',
        text: "Exemplary of our formulation philosophy, Pure Radiance C® challenges the status quo by bringing together nature's finest vitamin C-rich ingredients for powerful, antioxidant-infused support that's also gentle on your stomach.",
    },
    {
        title: 'Beyond the Bottle',
        text: "Our commitment to purity extends beyond our ingredients. We use sustainable packaging and ethical sourcing to ensure our products are as good for the planet as they are for your body.",
    }
]

export function ProductSynergySection() {
  const synergyImage = PlaceHolderImages.find(p => p.id === 'green-leaves');
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!api) {
      return;
    }

    setCurrent(api.selectedScrollSnap());

    const onSelect = () => {
      setCurrent(api.selectedScrollSnap());
    };

    api.on('select', onSelect);

    return () => {
      api.off('select', onSelect);
    };
  }, [api]);

  if (!synergyImage) {
    // Gracefully handle if the image isn't found, though it should be in the seed data.
    return null;
  }

  return (
    <section className="py-16 sm:py-24 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl font-headline">
            Superior Vitamin C
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Made exclusively from organic superfruits and elevated by natural antioxidants, 
            Pure Radiance C® offers 100% natural vitamin C that uplifts your body and the world.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center max-w-6xl mx-auto">
          <div className="relative rounded-2xl overflow-hidden aspect-square transition-transform duration-500 ease-in-out hover:scale-105 bg-muted">
            <Image
              src={synergyImage.imageUrl}
              alt={synergyImage.description}
              fill
              className="object-cover"
              data-ai-hint={synergyImage.imageHint}
              sizes="(max-width: 768px) 100vw, 50vw"
            />
             <div className="absolute inset-0 flex items-center justify-center bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity">
                <Mountain className="h-12 w-12 text-white" />
            </div>
          </div>
            <Carousel 
                setApi={setApi}
                plugins={[
                    Autoplay({
                      delay: 4000,
                      stopOnInteraction: true,
                    }),
                ]}
                className="w-full h-full"
            >
                <CarouselContent>
                    {synergySlides.map((slide, index) => (
                        <CarouselItem key={index}>
                             <Card className="bg-muted/30 border-border/20 h-full flex flex-col justify-center aspect-square">
                                <CardContent className="p-8 text-center flex flex-col items-center justify-center">
                                <h3 className="font-headline text-2xl font-semibold mb-4">
                                    {slide.title}
                                </h3>
                                <p className="text-muted-foreground mb-6">
                                    {slide.text}
                                </p>
                                </CardContent>
                            </Card>
                        </CarouselItem>
                    ))}
                </CarouselContent>
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex justify-center items-center gap-2">
                    {synergySlides.map((_, index) => (
                        <button 
                            key={index}
                            onClick={() => api?.scrollTo(index)}
                            className={cn(
                                "h-1.5 rounded-full transition-all duration-300",
                                current === index ? "w-8 bg-primary" : "w-1.5 bg-border"
                            )}
                            aria-label={`Go to slide ${index + 1}`}
                         />
                    ))}
                </div>
            </Carousel>
        </div>
      </div>
    </section>
  );
}
