'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export type TitlePosition = 'top-left' | 'top-center' | 'top-right' | 'center-left' | 'center' | 'center-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
export type TextEffect = 'none' | 'shadow' | 'glow' | 'gradient' | 'underline' | 'bounce' | 'typewriter';
export type ImageEffect = 'none' | 'zoom' | 'blur' | 'ken-burns' | 'grayscale' | 'sepia' | 'vignette';

export type HeroConfig = {
    title: string;
    subtitle: string;
    imageUrl: string;
    overlayOpacity: number;
    ctaText: string;
    ctaLink: string;
    titlePosition?: TitlePosition;
    textEffect?: TextEffect;
    imageEffect?: ImageEffect;
    edgePadding?: number; // pixels from edge when not centered
};

interface HeroSectionProps {
    studioMode?: boolean;
    config?: HeroConfig;
    isLoading?: boolean;
}

const defaultConfig: HeroConfig = {
    title: 'The Power of Natural Elements',
    subtitle: 'Feel the difference that pure, organic ingredients can make. Our range is designed to nourish your body from the inside out.',
    imageUrl: '',
    overlayOpacity: 50,
    ctaText: 'Shop Now',
    ctaLink: '/shop/shop',
    titlePosition: 'center',
    textEffect: 'shadow',
    imageEffect: 'none',
    edgePadding: 40,
};

// Text effect styles
const textEffectStyles: Record<TextEffect, string> = {
    'none': '',
    'shadow': '[text-shadow:_2px_2px_8px_rgba(0,0,0,0.8)]',
    'glow': '[text-shadow:_0_0_20px_rgba(168,85,247,0.8),_0_0_40px_rgba(168,85,247,0.4)]',
    'gradient': 'bg-gradient-to-r from-purple-400 via-pink-400 to-amber-400 bg-clip-text text-transparent',
    'underline': 'underline decoration-4 decoration-primary underline-offset-8',
    'bounce': 'animate-bounce',
    'typewriter': 'animate-typewriter overflow-hidden whitespace-nowrap border-r-4 border-white',
};

// Image effect styles
const imageEffectClasses: Record<ImageEffect, string> = {
    'none': '',
    'zoom': 'hover:scale-105 transition-transform duration-700',
    'blur': 'blur-[2px]',
    'ken-burns': 'animate-ken-burns',
    'grayscale': 'grayscale hover:grayscale-0 transition-all duration-500',
    'sepia': 'sepia hover:sepia-0 transition-all duration-500',
    'vignette': '',
};

// Get position styles as inline CSS for precise control
function getPositionStyles(position: TitlePosition, padding: number): React.CSSProperties {
    const base: React.CSSProperties = {
        position: 'absolute',
        zIndex: 20,
        maxWidth: '800px',
    };

    // Vertical alignment
    if (position.startsWith('top')) {
        base.top = padding;
    } else if (position.startsWith('bottom')) {
        base.bottom = padding;
    } else {
        base.top = '50%';
        base.transform = 'translateY(-50%)';
    }

    // Horizontal alignment
    if (position.endsWith('left')) {
        base.left = padding;
        base.textAlign = 'left';
    } else if (position.endsWith('right')) {
        base.right = padding;
        base.textAlign = 'right';
    } else {
        base.left = '50%';
        if (base.transform) {
            base.transform = 'translate(-50%, -50%)';
        } else {
            base.transform = 'translateX(-50%)';
        }
        base.textAlign = 'center';
    }

    return base;
}

export function HeroSection({ studioMode = false, config, isLoading = false }: HeroSectionProps) {
    const data = { ...defaultConfig, ...config };
    const position = data.titlePosition || 'center';
    const textEffect = data.textEffect || 'shadow';
    const imageEffect = data.imageEffect || 'none';
    const edgePadding = data.edgePadding ?? 40;

    const positionStyles = getPositionStyles(position, edgePadding);

    return (
        <section className="relative rounded-lg overflow-hidden min-h-[400px] mb-16">
            {isLoading && <Skeleton className="absolute inset-0" />}
            {data.imageUrl && (
                <Image
                    src={data.imageUrl}
                    alt={data.title}
                    fill
                    className={cn("object-cover", imageEffectClasses[imageEffect])}
                    priority
                />
            )}
            {/* Vignette effect */}
            {imageEffect === 'vignette' && (
                <div className="absolute inset-0 z-[5]" style={{ background: 'radial-gradient(circle, transparent 40%, rgba(0,0,0,0.7) 100%)' }} />
            )}
            {/* Overlay */}
            <div
                className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/50 to-black/80 z-10"
                style={{ opacity: data.overlayOpacity / 100 }}
            />
            {/* Content positioned absolutely */}
            <div style={positionStyles} className="text-white px-4">
                {isLoading ? (
                    <>
                        <Skeleton className="h-12 w-96" />
                        <Skeleton className="h-6 w-64 mt-6" />
                    </>
                ) : (
                    <>
                        <h1 className={cn(
                            "text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl font-headline transition-all duration-300",
                            textEffectStyles[textEffect],
                        )}>
                            {data.title}
                        </h1>
                        <p className={cn(
                            "mt-6 max-w-2xl text-lg text-neutral-200",
                            textEffect === 'shadow' && '[text-shadow:_1px_1px_4px_rgba(0,0,0,0.6)]'
                        )}>
                            {data.subtitle}
                        </p>
                        {!studioMode && (
                            <div className="mt-8">
                                <Button size="lg" asChild className="shadow-lg hover:shadow-xl transition-shadow">
                                    <Link href={data.ctaLink}>{data.ctaText}</Link>
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </div>
            {/* Spacer for min-height */}
            <div className="h-[400px]" />
        </section>
    );
}

