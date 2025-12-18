'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CTABannerConfig } from '@/components/shop/studio/studio-provider';

interface CTABannerProps {
    studioMode?: boolean;
    config?: CTABannerConfig;
}

const bgStyles: Record<CTABannerConfig['bgStyle'], string> = {
    'gradient-purple': 'bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600',
    'gradient-blue': 'bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-500',
    'gradient-green': 'bg-gradient-to-r from-emerald-600 via-green-500 to-lime-500',
    'solid-dark': 'bg-neutral-900',
    'solid-primary': 'bg-primary',
};

const defaultConfig: CTABannerConfig = {
    enabled: true,
    title: 'Ready to Transform Your Health?',
    subtitle: 'Join thousands of satisfied customers on their wellness journey.',
    buttonText: 'Shop All Products',
    buttonLink: '/shop',
    bgStyle: 'gradient-purple',
    position: 'after-products',
};

export function CTABanner({ studioMode = false, config }: CTABannerProps) {
    const data = { ...defaultConfig, ...config };

    if (!data.enabled && !studioMode) return null;

    return (
        <section className={cn(
            "py-16 sm:py-24 relative overflow-hidden",
            bgStyles[data.bgStyle]
        )}>
            {/* Decorative elements */}
            <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-white rounded-full blur-3xl" />
                <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-white rounded-full blur-3xl" />
            </div>

            <div className="container mx-auto px-4 relative z-10">
                <div className="text-center max-w-3xl mx-auto">
                    <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white font-headline mb-4 [text-shadow:_2px_2px_8px_rgba(0,0,0,0.3)]">
                        {data.title}
                    </h2>
                    <p className="text-lg sm:text-xl text-white/90 mb-8 max-w-2xl mx-auto">
                        {data.subtitle}
                    </p>
                    {!studioMode && (
                        <Button
                            size="lg"
                            variant="secondary"
                            asChild
                            className="shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105"
                        >
                            <Link href={data.buttonLink}>{data.buttonText}</Link>
                        </Button>
                    )}
                </div>
            </div>
        </section>
    );
}

