'use client';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Leaf, Droplets, Sun, Mountain } from 'lucide-react';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import type { FeaturesConfig, FeatureItem } from '@/components/shop/studio/studio-provider';

const iconMap: Record<string, React.ElementType> = {
  Leaf,
  Droplets,
  Sun,
  Mountain,
};

interface FeatureSectionProps {
  studioMode?: boolean;
  config?: FeaturesConfig;
}

const defaultConfig: FeaturesConfig = {
  enabled: true,
  title: 'Consciously crafted from farm to bottle.',
  subtitle: 'We believe better health starts with the best ingredients, so our products are impeccably sourced, crafted with plants at the peak of their potency, and purely processed.',
  items: [],
  layout: 'grid',
  columns: 3,
  gap: 'md',
};

export function FeatureSection({ studioMode = false, config }: FeatureSectionProps) {
  const data = config || defaultConfig;
  const items = data.items;
  const columns = data.columns || 3;
  const gap = data.gap === 'sm' ? 'gap-4' : data.gap === 'lg' ? 'gap-12' : 'gap-8';

  const getIconComponent = (iconName?: string) => {
    if (!iconName) return null;
    const IconComponent = iconMap[iconName];
    return IconComponent ? <IconComponent className="h-8 w-8 text-primary" /> : null;
  };

  const getGridClass = () => {
    if (data.layout === 'alternating') return 'flex flex-col space-y-16';
    if (data.layout === 'bento') return 'grid grid-cols-1 md:grid-cols-4 auto-rows-[300px]';
    // Grid layout items
    switch (columns) {
      case 2: return `grid grid-cols-1 md:grid-cols-2 ${gap}`;
      case 4: return `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 ${gap}`;
      default: return `grid grid-cols-1 md:grid-cols-3 ${gap}`;
    }
  };

  const getCardStyle = (style: FeatureItem['style']) => {
    const base = "p-6 rounded-xl transition-all duration-300 flex flex-col h-full";
    const variant = style?.variant || 'solid';
    const theme = style?.colorTheme || 'default';
    const effect = style?.hoverEffect || 'lift';

    let classes = base;

    // Variants
    if (variant === 'solid') classes += " bg-card shadow-sm border border-border/10";
    if (variant === 'glass') classes += " bg-white/10 dark:bg-black/20 backdrop-blur-md border border-white/20 shadow-lg";
    if (variant === 'outline') classes += " bg-transparent border-2 border-primary/20 hover:border-primary/50";
    if (variant === 'gradient') classes += " bg-gradient-to-br from-primary/10 to-transparent border border-primary/10";

    // Themes (simplistic implementation)
    if (theme === 'primary') classes += " bg-primary text-primary-foreground";
    if (theme === 'dark') classes += " bg-gray-900 text-white";

    // Hover Effects
    if (effect === 'lift') classes += " hover:-translate-y-2 hover:shadow-xl";
    if (effect === 'scale') classes += " hover:scale-105";
    if (effect === 'glow') classes += " hover:shadow-[0_0_30px_rgba(var(--primary-rgb),0.3)]";

    return classes;
  };

  // If no items and not in studio mode, show placeholder
  if (!studioMode && items.length === 0) {
    return (
      <section className="py-16 sm:py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center py-12">
            <p className="text-muted-foreground">Feature section content not found.</p>
            <p className="text-sm text-muted-foreground mt-2">Configure features in Aetheria Studio.</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 sm:py-24 bg-background overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl font-headline">
            {data.title}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">{data.subtitle}</p>
        </div>

        <div className={`max-w-7xl mx-auto ${getGridClass()}`}>
          {items.map((item, index) => {
            const isBentoSpan = data.layout === 'bento' && (index === 0 || index === 3); // Simple bento logic

            if (item.type === 'feature') {
              return (
                <div key={item.id} className={cn(getCardStyle(item.style), isBentoSpan ? 'md:col-span-2 md:row-span-1' : '')}>
                  <div className="flex items-center justify-center h-12 w-12 rounded-full bg-primary/10 mb-4 shrink-0">
                    {getIconComponent(item.icon)}
                  </div>
                  <h3 className="font-headline text-xl font-semibold mb-2">{item.title}</h3>
                  <p className="text-muted-foreground">{item.description}</p>
                </div>
              );
            }
            if (item.type === 'image' && item.imageUrl) {
              const imgStyle = item.imageStyle;
              const effect = imgStyle?.hoverEffect || 'zoom';
              const overlay = imgStyle?.overlay || 'none';

              // Fallback for non-existent local images to prevent 400 errors
              const imageSrc = item.imageUrl.startsWith('/images/')
                ? `https://picsum.photos/seed/${item.id}/400/400`
                : item.imageUrl;

              return (
                <div key={item.id} className={cn(
                  "relative group rounded-2xl overflow-hidden bg-muted",
                  isBentoSpan ? 'md:col-span-2 md:row-span-2' : 'min-h-[300px]',
                  imgStyle?.aspectRatio === 'square' ? 'aspect-square' : imgStyle?.aspectRatio === 'wide' ? 'aspect-video' : 'aspect-[3/4]'
                )}>
                  <Image
                    src={imageSrc}
                    alt={item.title || 'Feature image'}
                    fill
                    className={cn(
                      "object-cover transition-all duration-700",
                      effect === 'zoom' && "group-hover:scale-110",
                      effect === 'grayscale' && "grayscale group-hover:grayscale-0",
                      effect === 'reveal' && "scale-110 blur-sm group-hover:scale-100 group-hover:blur-0"
                    )}
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  {overlay !== 'none' && (
                    <div className={cn(
                      "absolute inset-0 transition-opacity duration-300",
                      overlay === 'dark' && "bg-black/40",
                      overlay === 'gradient' && "bg-gradient-to-t from-black/80 to-transparent"
                    )} />
                  )}
                  {/* Optional: Add icon/text over image if needed */}
                </div>
              );
            }
            return null;
          })}
        </div>
      </div>
    </section>
  );
}

