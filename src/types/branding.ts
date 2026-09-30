/**
 * Custom Branding Types
 * Defining the data structures for community branding customization
 */

// Color palette for theming
export interface ColorPalette {
    primary: string;
    primaryForeground: string;
    secondary: string;
    secondaryForeground: string;
    accent: string;
    accentForeground: string;
    background: string;
    foreground: string;
    muted: string;
    mutedForeground: string;
    card: string;
    cardForeground: string;
    border: string;
    destructive: string;
    destructiveForeground: string;
}

// Typography settings
export interface TypographyConfig {
    fontFamily: string;
    headingFontFamily?: string;
    baseFontSize: number; // in px
    lineHeight: number;
    headingWeight: number;
    bodyWeight: number;
}

// Border and shape settings
export interface ShapeConfig {
    borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
    shadowIntensity: 'none' | 'subtle' | 'medium' | 'strong';
}

// Theme configuration
export interface ThemeConfig {
    name: string;
    mode: 'light' | 'dark' | 'system';
    colors: ColorPalette;
    darkColors?: ColorPalette; // Optional dark mode overrides
    typography: TypographyConfig;
    shape: ShapeConfig;
}

// Brand identity
export interface BrandIdentity {
    name: string;
    tagline?: string;
    logoUrl?: string;
    logoDarkUrl?: string; // Optional dark mode logo
    faviconUrl?: string;
    ogImageUrl?: string; // Open Graph image for social sharing
}

// Custom terminology for community features
export interface CustomTerminology {
    members: string; // e.g., "Members", "Tribe", "Family"
    posts: string; // e.g., "Posts", "Stories", "Updates"
    community: string; // e.g., "Community", "Hub", "Space"
    courses: string; // e.g., "Courses", "Academy", "Learning"
    shop: string; // e.g., "Shop", "Store", "Marketplace"
}

// Social links configuration
export interface SocialLinks {
    website?: string;
    instagram?: string;
    facebook?: string;
    twitter?: string;
    youtube?: string;
    linkedin?: string;
    tiktok?: string;
    discord?: string;
}

// Footer configuration
export interface FooterConfig {
    showPoweredBy: boolean;
    copyright: string;
    columns: FooterColumn[];
}

export interface FooterColumn {
    id: string;
    title: string;
    links: { id: string; label: string; href: string }[];
}

// Login page configuration
export interface LoginPageConfig {
    layout: 'centered' | 'split-left' | 'split-right';
    backgroundType: 'gradient' | 'image';
    backgroundImage?: string;
    gradientFrom?: string;
    gradientTo?: string;
    animationType?: 'none' | 'floating' | 'pulse' | 'kenburns' | 'shimmer' | 'particles';
    overlayOpacity?: number; // 0-100
    welcomeText?: string;
    showTagline?: boolean;
    showBrandingOnImage?: boolean; // Show logo/name on top of image
    // Form-side logo options
    showFormLogo?: boolean;
    logoSize?: 'small' | 'medium' | 'large' | 'xlarge';
    logoAnimation?: 'none' | 'bounce' | 'pulse' | 'spin' | 'float';
    // Image fitting options
    imageFit?: 'cover' | 'contain' | 'fill' | 'none';
    imagePosition?: 'center' | 'top' | 'bottom' | 'left' | 'right';
    imageScale?: number; // 50-200 (percentage zoom)
}

// Industry packs a brand can switch on
export interface BrandModules {
    /** Pests, pest ID, moon phase and the farming AI advisor */
    agriculture?: boolean;
}

// Complete brand configuration
export interface BrandConfig {
    id: string;
    theme: ThemeConfig;
    identity: BrandIdentity;
    terminology: CustomTerminology;
    socialLinks: SocialLinks;
    footer: FooterConfig;
    loginPage: LoginPageConfig;
    /** Optional industry packs (off unless enabled). See src/lib/brand/packs.ts */
    modules?: BrandModules;
    createdAt?: { seconds: number; nanoseconds: number };
    updatedAt?: { seconds: number; nanoseconds: number };
}

// Brand presets
export const BRAND_PRESETS: Record<string, Partial<ThemeConfig>> = {
    midnight: {
        name: 'Midnight',
        mode: 'dark',
        colors: {
            primary: '#8B5CF6',
            primaryForeground: '#FFFFFF',
            secondary: '#1E1B4B',
            secondaryForeground: '#E0E7FF',
            accent: '#A78BFA',
            accentForeground: '#1E1B4B',
            background: '#0F0F23',
            foreground: '#F8FAFC',
            muted: '#1E293B',
            mutedForeground: '#94A3B8',
            card: '#1E1B4B',
            cardForeground: '#F8FAFC',
            border: '#334155',
            destructive: '#EF4444',
            destructiveForeground: '#FFFFFF',
        },
    },
    sunrise: {
        name: 'Sunrise',
        mode: 'light',
        colors: {
            primary: '#F97316',
            primaryForeground: '#FFFFFF',
            secondary: '#FEF3C7',
            secondaryForeground: '#92400E',
            accent: '#FB923C',
            accentForeground: '#7C2D12',
            background: '#FFFBF5',
            foreground: '#1C1917',
            muted: '#FEF3C7',
            mutedForeground: '#78716C',
            card: '#FFFFFF',
            cardForeground: '#1C1917',
            border: '#FED7AA',
            destructive: '#DC2626',
            destructiveForeground: '#FFFFFF',
        },
    },
    forest: {
        name: 'Forest',
        mode: 'light',
        colors: {
            primary: '#16A34A',
            primaryForeground: '#FFFFFF',
            secondary: '#DCFCE7',
            secondaryForeground: '#166534',
            accent: '#22C55E',
            accentForeground: '#14532D',
            background: '#F0FDF4',
            foreground: '#14532D',
            muted: '#D1FAE5',
            mutedForeground: '#4D7C0F',
            card: '#FFFFFF',
            cardForeground: '#14532D',
            border: '#BBF7D0',
            destructive: '#DC2626',
            destructiveForeground: '#FFFFFF',
        },
    },
    ocean: {
        name: 'Ocean',
        mode: 'light',
        colors: {
            primary: '#0EA5E9',
            primaryForeground: '#FFFFFF',
            secondary: '#E0F2FE',
            secondaryForeground: '#0369A1',
            accent: '#38BDF8',
            accentForeground: '#0C4A6E',
            background: '#F0F9FF',
            foreground: '#0C4A6E',
            muted: '#BAE6FD',
            mutedForeground: '#0369A1',
            card: '#FFFFFF',
            cardForeground: '#0C4A6E',
            border: '#7DD3FC',
            destructive: '#DC2626',
            destructiveForeground: '#FFFFFF',
        },
    },
};

// Default brand configuration
export const DEFAULT_BRAND_CONFIG: BrandConfig = {
    id: 'default',
    theme: {
        name: 'Default',
        mode: 'system',
        colors: {
            primary: '#8B5CF6',
            primaryForeground: '#FFFFFF',
            secondary: '#F4F4F5',
            secondaryForeground: '#18181B',
            accent: '#A78BFA',
            accentForeground: '#18181B',
            background: '#FFFFFF',
            foreground: '#09090B',
            muted: '#F4F4F5',
            mutedForeground: '#71717A',
            card: '#FFFFFF',
            cardForeground: '#09090B',
            border: '#E4E4E7',
            destructive: '#EF4444',
            destructiveForeground: '#FFFFFF',
        },
        typography: {
            fontFamily: 'Inter, sans-serif',
            baseFontSize: 16,
            lineHeight: 1.5,
            headingWeight: 700,
            bodyWeight: 400,
        },
        shape: {
            borderRadius: 'md',
            shadowIntensity: 'subtle',
        },
    },
    identity: {
        name: 'My Community',
        tagline: 'Connect, share, and grow together',
    },
    terminology: {
        members: 'Members',
        posts: 'Posts',
        community: 'Community',
        courses: 'Academy',
        shop: 'Shop',
    },
    socialLinks: {},
    footer: {
        showPoweredBy: true,
        copyright: '© {year} All rights reserved.',
        columns: [],
    },
    loginPage: {
        layout: 'split-right',
        backgroundType: 'gradient',
        gradientFrom: '#8B5CF6',
        gradientTo: '#D8B4FE',
        animationType: 'floating',
        overlayOpacity: 0,
        welcomeText: 'Welcome Back',
        showTagline: true,
        showBrandingOnImage: false,
        showFormLogo: true,
        logoSize: 'medium',
        logoAnimation: 'float',
        imageFit: 'contain',
        imagePosition: 'center',
        imageScale: 100,
    },
};

// Font options
export const FONT_OPTIONS = [
    { value: 'Inter, sans-serif', label: 'Inter' },
    { value: 'Roboto, sans-serif', label: 'Roboto' },
    { value: 'Outfit, sans-serif', label: 'Outfit' },
    { value: 'Poppins, sans-serif', label: 'Poppins' },
    { value: 'Nunito, sans-serif', label: 'Nunito' },
    { value: 'Montserrat, sans-serif', label: 'Montserrat' },
    { value: 'Playfair Display, serif', label: 'Playfair Display' },
    { value: 'Merriweather, serif', label: 'Merriweather' },
] as const;

// Border radius options
export const BORDER_RADIUS_OPTIONS = [
    { value: 'none', label: 'None', css: '0' },
    { value: 'sm', label: 'Small', css: '0.25rem' },
    { value: 'md', label: 'Medium', css: '0.5rem' },
    { value: 'lg', label: 'Large', css: '0.75rem' },
    { value: 'xl', label: 'Extra Large', css: '1rem' },
    { value: 'full', label: 'Full', css: '9999px' },
] as const;
