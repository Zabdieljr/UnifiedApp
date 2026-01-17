'use client';

import { useCollection, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { Product } from '@/lib/shop/products';
import { collection, query, where, doc, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { FeatureSection } from './_components/feature-section';
import { HeroSection } from './_components/hero-section';
import { TestimonialsSection } from './_components/testimonials-section';
import { CTABanner } from './_components/cta-banner';
import { NewsletterSection } from './_components/newsletter-section';
import { ProductGridItem } from './shop/_components/product-grid-item';
import { unstable_noStore as noStore } from 'next/cache';
import type { SiteConfig } from '@/components/shop/studio/studio-provider';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import Autoplay from 'embla-carousel-autoplay';
import { useRef } from 'react';

type Testimonial = {
  id: string;
  name: string;
  title: string;
  quote: string;
  avatar: string;
};

export default function HomePage() {
  noStore();
  const firestore = useFirestore();

  // Fetch site config published from Studio
  const siteConfigRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'site_config', 'global') : null),
    [firestore]
  );
  const { data: siteConfig, isLoading: isLoadingConfig } = useDoc<SiteConfig>(siteConfigRef);

  // Use config from Studio or fallback defaults
  // Override ctaLink to ensure it points to the product listing page
  const heroConfig = siteConfig?.homepage?.hero
    ? { ...siteConfig.homepage.hero, ctaLink: '/shop/shop' }
    : undefined;
  const featuredProductsConfig = siteConfig?.homepage?.featuredProducts || {
    enabled: true,
    sectionTitle: 'Featured Collection',
    subtitle: 'Discover our most popular products',
    maxProducts: 8 as const, // Increased default to allow for carousel testing
    layout: 'grid' as const,
  };
  const ctaBannerConfig = siteConfig?.homepage?.ctaBanner;
  const featuresConfig = siteConfig?.homepage?.features || {
    enabled: true,
    title: '',
    subtitle: '',
    items: [],
    layout: 'grid',
    columns: 3,
    gap: 'md'
  };
  const testimonialsConfig = siteConfig?.homepage?.testimonials || { enabled: true, sectionTitle: 'What Our Customers Say' };

  // Products query with limit from config
  const productsQuery = useMemoFirebase(
    () =>
      firestore
        ? query(
          collection(firestore, 'products'),
          where('featured', '==', true),
          limit(featuredProductsConfig.maxProducts)
        )
        : null,
    [firestore, featuredProductsConfig.maxProducts]
  );

  const testimonialsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'testimonials') : null),
    [firestore]
  );

  const { data: products, isLoading: isLoadingProducts } = useCollection<Product>(productsQuery);
  const { data: testimonials, isLoading: isLoadingTestimonials } = useCollection<Testimonial>(testimonialsQuery);

  // Determine CTA Banner position
  const ctaPosition = ctaBannerConfig?.position || 'after-products';

  const plugin = useRef(
    Autoplay({ delay: 3000, stopOnInteraction: true })
  )

  const showCarousel = !isLoadingProducts && products && products.length > 4;

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Hero Section */}
      {isLoadingConfig ? (
        <section className="relative text-center py-20 mb-16 rounded-lg overflow-hidden min-h-[400px]">
          <Skeleton className="absolute inset-0" />
        </section>
      ) : (
        <HeroSection config={heroConfig} />
      )}

      {/* CTA Banner - after-hero position */}
      {ctaPosition === 'after-hero' && <CTABanner config={ctaBannerConfig} />}

      {/* Featured Products */}
      {featuredProductsConfig.enabled && (
        <section id="featured-collection" className="mb-24">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold font-headline tracking-tight">{featuredProductsConfig.sectionTitle}</h2>
            {featuredProductsConfig.subtitle && (
              <p className="text-muted-foreground mt-2">{featuredProductsConfig.subtitle}</p>
            )}
          </div>

          {!isLoadingProducts && (!products || products.length === 0) && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No featured products found.</p>
            </div>
          )}

          {/* Carousel View */}
          {showCarousel && (
            <Carousel
              plugins={[plugin.current]}
              className="w-full max-w-6xl mx-auto"
              onMouseEnter={plugin.current.stop}
              onMouseLeave={plugin.current.reset}
              opts={{
                align: "start",
                loop: true,
              }}
            >
              <CarouselContent>
                {products!.map((product) => (
                  <CarouselItem key={product.id} className="md:basis-1/2 lg:basis-1/4">
                    <div className="p-1">
                      <ProductGridItem product={product} />
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className="hidden md:flex" />
              <CarouselNext className="hidden md:flex" />
            </Carousel>
          )}

          {/* Grid View (Fallback or < 4 items) */}
          {!showCarousel && (
            <div className={`grid gap-8 ${!isLoadingProducts && products && products.length === 1 ? 'grid-cols-1 place-items-center max-w-sm mx-auto' :
              'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
              }`}>
              {isLoadingProducts &&
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex flex-col gap-2 text-center">
                    <Skeleton className="h-56 w-full" />
                    <Skeleton className="h-6 w-3/4 mx-auto" />
                    <Skeleton className="h-4 w-1/2 mx-auto" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ))}
              {!isLoadingProducts && products && products.length <= 4 && products.map(product => (
                <ProductGridItem key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* CTA Banner - after-products position */}
      {ctaPosition === 'after-products' && <CTABanner config={ctaBannerConfig} />}

      {/* Features Section */}
      {featuresConfig.enabled && <FeatureSection config={featuresConfig} />}

      {/* CTA Banner - before-footer position */}
      {ctaPosition === 'before-footer' && <CTABanner config={ctaBannerConfig} />}

      {/* Testimonials Section */}
      {testimonialsConfig.enabled && (
        <TestimonialsSection config={testimonialsConfig} testimonials={testimonials || []} isLoading={isLoadingTestimonials} />
      )}

      {/* Newsletter Section */}
      <NewsletterSection config={siteConfig?.homepage?.newsletter} />
    </div>
  );
}

