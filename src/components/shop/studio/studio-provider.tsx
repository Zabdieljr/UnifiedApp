'use client';

import { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import type { HeroConfig } from '@/app/(dashboard)/shop/_components/hero-section';
import type { TestimonialsConfig } from '@/app/(dashboard)/shop/_components/testimonials-section';

export type NavLink = {
    id: string;
    label: string;
    href: string;
};

export type FooterColumn = {
    id: string;
    title: string;
    links: { id: string; name: string; href: string }[];
};

export type FeatureItem = {
    id: string;
    type: 'feature' | 'image';
    title?: string;
    description?: string;
    icon?: string;
    imageUrl?: string;
    // Advanced Styling
    style?: {
        variant: 'solid' | 'glass' | 'outline' | 'gradient';
        colorTheme: 'default' | 'primary' | 'dark' | 'accent';
        hoverEffect: 'none' | 'lift' | 'scale' | 'glow';
    };
    imageStyle?: {
        aspectRatio: 'square' | 'portrait' | 'wide' | 'video';
        overlay: 'none' | 'dark' | 'gradient';
        hoverEffect: 'zoom' | 'grayscale' | 'reveal';
    };
};

export type FeaturesConfig = {
    enabled: boolean;
    title: string;
    subtitle: string;
    items: FeatureItem[];
    // Section Settings
    layout: 'grid' | 'alternating' | 'bento';
    columns: 2 | 3 | 4;
    gap: 'sm' | 'md' | 'lg';
};

export type FeaturedProductsConfig = {
    enabled: boolean;
    sectionTitle: string;
    subtitle: string;
    maxProducts: 4 | 6 | 8;
    layout: 'grid' | 'carousel';
};

export type CTABannerConfig = {
    enabled: boolean;
    title: string;
    subtitle: string;
    buttonText: string;
    buttonLink: string;
    bgStyle: 'gradient-purple' | 'gradient-blue' | 'gradient-green' | 'solid-dark' | 'solid-primary';
    position: 'after-hero' | 'after-products' | 'before-footer';
};

export type NewsletterConfig = {
    enabled: boolean;
    title: string;
    subtitle: string;
    buttonText: string;
    bgStyle: 'gradient' | 'solid' | 'transparent';
};

export type SiteConfig = {
    header: {
        siteName: string;
        logoUrl: string;
        navLinks: NavLink[];
        announcementBar: {
            enabled: boolean;
            text: string;
        };
    };
    footer: {
        tagline: string;
        columns: FooterColumn[];
        socials: {
            instagram: string;
            facebook: string;
            youtube: string;
            github: string;
        };
        copyright: string;
    };
    homepage: {
        hero: HeroConfig;
        featuredProducts: FeaturedProductsConfig;
        ctaBanner: CTABannerConfig;
        features: FeaturesConfig;
        testimonials: TestimonialsConfig;
        newsletter: NewsletterConfig;
    };
};

const defaultConfig: SiteConfig = {
    header: {
        siteName: 'Premium Select Naturals',
        logoUrl: '',
        navLinks: [{ id: '1', label: 'Shop', href: '/shop' }],
        announcementBar: { enabled: false, text: '' },
    },
    footer: {
        tagline: 'Pure Ingredients, Naturally Powerful.',
        columns: [
            {
                id: '1',
                title: 'Support',
                links: [
                    { id: '1a', name: '(800) 720-0277', href: 'tel:800-720-0277' },
                    { id: '1b', name: 'Contact Us', href: '#' },
                    { id: '1c', name: 'Shipping', href: '/shop' },
                ],
            },
            {
                id: '2',
                title: 'Company',
                links: [
                    { id: '2a', name: 'Our Story', href: '#' },
                    { id: '2b', name: 'Our Approach', href: '#' },
                ],
            },
            {
                id: '3',
                title: 'Shop',
                links: [
                    { id: '3a', name: 'All Products', href: '/shop' },
                    { id: '3b', name: 'Best Sellers', href: '/shop' },
                    { id: '3c', name: 'Account Login', href: '/login' },
                ],
            },
        ],
        socials: { instagram: '#', facebook: '#', youtube: '#', github: '#' },
        copyright: '© {year} Premium Select Naturals. All Rights Reserved.',
    },
    homepage: {
        hero: {
            title: 'The Power of Natural Elements',
            subtitle: 'Feel the difference that pure, organic ingredients can make. Our range is designed to nourish your body from the inside out.',
            imageUrl: '',
            overlayOpacity: 50,
            ctaText: 'Shop Now',
            ctaLink: '/shop',
        },
        featuredProducts: {
            enabled: true,
            sectionTitle: 'Featured Collection',
            subtitle: 'Discover our most popular products',
            maxProducts: 4,
            layout: 'grid',
        },
        ctaBanner: {
            enabled: true,
            title: 'Ready to Transform Your Health?',
            subtitle: 'Join thousands of satisfied customers on their wellness journey.',
            buttonText: 'Shop All Products',
            buttonLink: '/shop',
            bgStyle: 'gradient-purple',
            position: 'after-products',
        },
        features: {
            enabled: true,
            title: 'Consciously crafted from farm to bottle.',
            subtitle: 'We believe better health starts with the best ingredients, so our products are impeccably sourced, crafted with plants at the peak of their potency, and purely processed.',
            items: [
                { id: '1', type: 'feature', title: 'Organic & Non-GMO', description: 'All ingredients are sourced from certified organic farms.', icon: 'Leaf', style: { variant: 'solid', colorTheme: 'default', hoverEffect: 'lift' } },
                { id: '2', type: 'image', imageUrl: 'https://picsum.photos/seed/plant-illustration/400/400', imageStyle: { aspectRatio: 'square', overlay: 'none', hoverEffect: 'zoom' } },
                { id: '3', type: 'feature', title: 'Full-Spectrum Nourishment', description: 'Whole-plant extracts for maximum bioavailability.', icon: 'Sun', style: { variant: 'solid', colorTheme: 'default', hoverEffect: 'lift' } },
                { id: '4', type: 'image', imageUrl: 'https://picsum.photos/seed/mother-child/400/600', imageStyle: { aspectRatio: 'portrait', overlay: 'dark', hoverEffect: 'reveal' } },
                { id: '5', type: 'feature', title: 'Sustainably Sourced', description: 'Ethically harvested from around the world.', icon: 'Droplets', style: { variant: 'solid', colorTheme: 'default', hoverEffect: 'lift' } },
                { id: '6', type: 'image', imageUrl: 'https://picsum.photos/seed/green-leaves/600/400', imageStyle: { aspectRatio: 'wide', overlay: 'gradient', hoverEffect: 'grayscale' } },
            ],
            layout: 'grid',
            columns: 3,
            gap: 'md',
        },
        testimonials: { sectionTitle: 'What Our Customers Say', enabled: true },
        newsletter: {
            enabled: true,
            title: 'Stay in the Loop',
            subtitle: 'Subscribe to our newsletter for exclusive offers, wellness tips, and new product announcements.',
            buttonText: 'Subscribe',
            bgStyle: 'gradient',
        },
    },
};

type StudioContextType = {
    config: SiteConfig;
    updateHeader: (updates: Partial<SiteConfig['header']>) => void;
    updateFooter: (updates: Partial<SiteConfig['footer']>) => void;
    updateHomepage: (updates: Partial<SiteConfig['homepage']>) => void;
    updateFeatures: (updates: Partial<FeaturesConfig>) => void;
    updateFeatureItem: (itemId: string, updates: Partial<FeatureItem>) => void;
    addFeatureItem: (type: 'feature' | 'image') => void;
    removeFeatureItem: (itemId: string) => void;
    isDirty: boolean;
    resetConfig: (newConfig: SiteConfig) => void;
    getConfig: () => SiteConfig;
};

const StudioContext = createContext<StudioContextType | null>(null);

export function StudioProvider({ children, initialConfig }: { children: ReactNode; initialConfig?: SiteConfig }) {
    const [config, setConfig] = useState<SiteConfig>(initialConfig || defaultConfig);
    const [savedConfig, setSavedConfig] = useState<SiteConfig>(initialConfig || defaultConfig);

    const isDirty = JSON.stringify(config) !== JSON.stringify(savedConfig);

    const updateHeader = useCallback((updates: Partial<SiteConfig['header']>) => {
        setConfig((prev) => ({ ...prev, header: { ...prev.header, ...updates } }));
    }, []);

    const updateFooter = useCallback((updates: Partial<SiteConfig['footer']>) => {
        setConfig((prev) => ({ ...prev, footer: { ...prev.footer, ...updates } }));
    }, []);

    const updateHomepage = useCallback((updates: Partial<SiteConfig['homepage']>) => {
        setConfig((prev) => ({ ...prev, homepage: { ...prev.homepage, ...updates } }));
    }, []);

    const updateFeatures = useCallback((updates: Partial<FeaturesConfig>) => {
        setConfig((prev) => ({
            ...prev,
            homepage: { ...prev.homepage, features: { ...prev.homepage.features, ...updates } },
        }));
    }, []);

    const updateFeatureItem = useCallback((itemId: string, updates: Partial<FeatureItem>) => {
        setConfig((prev) => ({
            ...prev,
            homepage: {
                ...prev.homepage,
                features: {
                    ...prev.homepage.features,
                    items: prev.homepage.features.items.map((item) =>
                        item.id === itemId ? { ...item, ...updates } : item
                    ),
                },
            },
        }));
    }, []);

    const addFeatureItem = useCallback((type: 'feature' | 'image') => {
        const newItem: FeatureItem = {
            id: Date.now().toString(),
            type,
            title: type === 'feature' ? 'New Feature' : undefined,
            description: type === 'feature' ? 'Feature description' : undefined,
            icon: type === 'feature' ? 'Leaf' : undefined,
            imageUrl: type === 'image' ? 'https://picsum.photos/seed/placeholder/400/400' : undefined,
        };
        setConfig((prev) => ({
            ...prev,
            homepage: {
                ...prev.homepage,
                features: { ...prev.homepage.features, items: [...prev.homepage.features.items, newItem] },
            },
        }));
    }, []);

    const removeFeatureItem = useCallback((itemId: string) => {
        setConfig((prev) => ({
            ...prev,
            homepage: {
                ...prev.homepage,
                features: {
                    ...prev.homepage.features,
                    items: prev.homepage.features.items.filter((item) => item.id !== itemId),
                },
            },
        }));
    }, []);

    const resetConfig = useCallback((newConfig: SiteConfig) => {
        setConfig(newConfig);
        setSavedConfig(newConfig);
    }, []);

    const getConfig = useCallback(() => config, [config]);

    return (
        <StudioContext.Provider
            value={{
                config,
                updateHeader,
                updateFooter,
                updateHomepage,
                updateFeatures,
                updateFeatureItem,
                addFeatureItem,
                removeFeatureItem,
                isDirty,
                resetConfig,
                getConfig,
            }}
        >
            {children}
        </StudioContext.Provider>
    );
}

export function useStudio() {
    const context = useContext(StudioContext);
    if (!context) {
        throw new Error('useStudio must be used within a StudioProvider');
    }
    return context;
}

export { defaultConfig };

