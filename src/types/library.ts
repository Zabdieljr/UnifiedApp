/**
 * Library Document Types
 * Complete type definitions for the Secure Document Library
 */

// ============================================
// Visual Customization
// ============================================

/** Gradient presets for landing page hero */
export const GRADIENT_PRESETS = {
    sunset: { from: '#f97316', via: '#ec4899', to: '#8b5cf6', label: 'Sunset' },
    ocean: { from: '#06b6d4', via: '#3b82f6', to: '#6366f1', label: 'Ocean' },
    forest: { from: '#22c55e', via: '#10b981', to: '#14b8a6', label: 'Forest' },
    midnight: { from: '#1e293b', via: '#581c87', to: '#1e293b', label: 'Midnight' },
    fire: { from: '#eab308', via: '#f97316', to: '#ef4444', label: 'Fire' },
    aurora: { from: '#4ade80', via: '#22d3d1', to: '#3b82f6', label: 'Aurora' },
    rose: { from: '#f43f5e', via: '#ec4899', to: '#a855f7', label: 'Rose' },
    slate: { from: '#475569', via: '#64748b', to: '#94a3b8', label: 'Slate' },
} as const;

export type GradientPreset = keyof typeof GRADIENT_PRESETS;

/** Type for gradient preset values */
export type GradientPresetValue = { from: string; via: string; to: string; label: string };

/** Safe helper to get a gradient preset with proper typing */
export function getGradientPreset(key: string | undefined): GradientPresetValue {
    if (key && key in GRADIENT_PRESETS) {
        return GRADIENT_PRESETS[key as GradientPreset];
    }
    return GRADIENT_PRESETS.ocean;
}

/** Hero visual style options */
export type HeroStyle = 'gradient' | 'image' | 'video';

/** Hero animation effects */
export type HeroEffect = 'none' | 'particles' | 'waves' | 'aurora' | 'spotlight';

/** Card hover animation effects */
export type CardEffect = 'none' | 'glow' | 'shimmer' | 'float';

// ============================================
// Access & Pricing
// ============================================

/** Document access type */
export type AccessType = 'free' | 'paid' | 'subscription' | 'role' | 'external';

/** Represents a document in the secure library */
export interface LibraryDocument {
    id: string;
    title: string;
    description?: string;
    /** Extended description for landing page */
    longDescription?: string;
    /** Tagline for hero section */
    tagline?: string;
    /** Firebase Storage URL for the PDF */
    url: string;

    // ========== Visual Customization ==========
    /** Thumbnail image for library grid cards */
    thumbnailUrl?: string;
    /** Hero background image (if heroStyle is 'image') */
    heroImageUrl?: string;
    /** Hero video URL (if heroStyle is 'video') */
    heroVideoUrl?: string;
    /** Hero visual style */
    heroStyle?: HeroStyle;
    /** Gradient preset name (if heroStyle is 'gradient') */
    gradientPreset?: GradientPreset;
    /** Custom gradient colors (overrides preset) */
    customGradient?: { from: string; via?: string; to: string };
    /** Hero animation effect */
    heroEffect?: HeroEffect;
    /** Card hover effect */
    cardEffect?: CardEffect;

    // ========== Content Metadata ==========
    /** Document language */
    language?: string;
    /** Category for filtering */
    category?: string;
    /** Key highlights shown as bullet points */
    highlights?: string[];
    /** Author name */
    author?: string;
    /** Number of pages */
    pageCount?: number;
    /** Estimated reading time in minutes */
    readingTime?: number;
    /** File size in bytes */
    fileSize?: number;
    /** View count */
    viewCount?: number;

    // ========== Access & Pricing ==========
    /** Access type: free, paid (one-time), subscription, or role-based */
    accessType: AccessType;
    /** Price in cents (for 'paid' type) */
    price?: number;
    /** Currency code (default: USD) */
    currency?: string;
    /** Required subscription plan ID (for 'subscription' type) */
    requiredSubscription?: string;
    /** Required roles (for 'role' type, or combined with other types) */
    allowedRoles?: string[];
    /** Whether to show a preview/teaser for non-authorized users */
    showTeaser?: boolean;

    // ========== Timestamps ==========
    createdAt: string;
    updatedAt: string;
    createdBy: string;
}

/** Document purchase record */
export interface LibraryPurchase {
    id: string;
    userId: string;
    documentId: string;
    amount: number;
    currency: string;
    paymentId: string;
    purchasedAt: string;
}

// ============================================
// Languages
// ============================================

export const SUPPORTED_LANGUAGES = [
    'English',
    'Spanish',
] as const;

export type SupportedLanguage = typeof SUPPORTED_LANGUAGES[number];

// ============================================
// Categories
// ============================================

export const LIBRARY_CATEGORIES = [
    'Guides',
    'Research',
    'Manuals',
    'Templates',
    'Reports',
    'Courses',
    'Ebooks',
    'Other'
] as const;

export type LibraryCategory = typeof LIBRARY_CATEGORIES[number];

// ============================================
// Effect Options (for Studio UI)
// ============================================

export const HERO_EFFECTS = [
    { value: 'none', label: 'None', description: 'Clean, no animation', icon: '✨' },
    { value: 'particles', label: 'Particles', description: 'Floating particles', icon: '🌟' },
    { value: 'waves', label: 'Waves', description: 'Animated wave pattern', icon: '🌊' },
    { value: 'aurora', label: 'Aurora', description: 'Northern lights effect', icon: '🌌' },
    { value: 'spotlight', label: 'Spotlight', description: 'Mouse-following light', icon: '💡' },
] as const;

export const CARD_EFFECTS = [
    { value: 'none', label: 'None', description: 'Standard hover', icon: '📄' },
    { value: 'glow', label: 'Glow', description: 'Soft color glow', icon: '✨' },
    { value: 'shimmer', label: 'Shimmer', description: 'Shine animation', icon: '💎' },
    { value: 'float', label: 'Float', description: 'Gentle floating', icon: '🎈' },
] as const;

export const ACCESS_TYPES = [
    { value: 'free', label: 'Free', description: 'Available to all users', icon: '🆓' },
    { value: 'paid', label: 'Paid', description: 'One-time purchase', icon: '💰' },
    { value: 'subscription', label: 'Subscription', description: 'Requires active subscription', icon: '🔄' },
    { value: 'role', label: 'Role-Based', description: 'Specific roles only', icon: '🔐' },
    { value: 'external', label: 'External Purchase', description: 'Granted via Magic Drop (external shop buyers)', icon: '🛒' },
] as const;
