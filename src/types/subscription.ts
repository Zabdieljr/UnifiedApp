// Subscription system types

export type BillingCycle = 'monthly' | 'yearly';

export type SubscriptionTierId = 'seed' | 'sprout' | 'bloom' | 'harvest';

export interface PlanFeature {
    name: string;
    included: boolean;
    highlight?: boolean;
    tooltip?: string;
}

export interface SubscriptionTier {
    id: SubscriptionTierId;
    name: string;
    tagline: string;
    icon: string;
    monthlyPrice: number;
    yearlyPrice: number;
    features: PlanFeature[];
    recommended?: boolean;
    gradient?: string;
    badge?: string;
}

export interface UserSubscription {
    id: string;
    userId: string;
    tierId: SubscriptionTierId;
    billingCycle: BillingCycle;
    status: 'active' | 'paused' | 'cancelled' | 'past_due' | 'trialing';
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    cancelAtPeriodEnd: boolean;
    createdAt: Date;
    pauseUntil?: Date;
    pausedAt?: Date;
}

// Default subscription tiers
export const SUBSCRIPTION_TIERS: SubscriptionTier[] = [
    {
        id: 'seed',
        name: 'Free',
        tagline: 'Start your journey',
        icon: '⭐',
        monthlyPrice: 0,
        yearlyPrice: 0,
        features: [
            { name: 'Community Access', included: true },
            { name: 'Browse Academy', included: true },
            { name: 'Watch Live Streams', included: true },
            { name: 'Basic Profile', included: true },
            { name: 'Premium Courses', included: false },
            { name: 'Live Studio Access', included: false },
            { name: 'Analytics Dashboard', included: false },
            { name: 'Priority Support', included: false },
        ],
    },
    {
        id: 'sprout',
        name: 'Pro',
        tagline: 'Level up your skills',
        icon: '⚡',
        monthlyPrice: 9.99,
        yearlyPrice: 99.99,
        badge: 'Popular',
        features: [
            { name: 'Community Access', included: true },
            { name: 'Browse Academy', included: true },
            { name: 'Watch Live Streams', included: true },
            { name: 'Premium Profile Badge', included: true, highlight: true },
            { name: 'Premium Courses', included: true, highlight: true },
            { name: 'Live Studio Access', included: false },
            { name: 'Basic Analytics', included: true },
            { name: 'Email Support', included: true },
        ],
        gradient: 'from-emerald-500 to-teal-600',
    },
    {
        id: 'bloom',
        name: 'Business',
        tagline: 'Lead & create',
        icon: '💼',
        monthlyPrice: 29.99,
        yearlyPrice: 299.99,
        recommended: true,
        features: [
            { name: 'Everything in Pro', included: true },
            { name: 'Live Studio Access', included: true, highlight: true },
            { name: 'Zero Transaction Fees', included: true, highlight: true },
            { name: 'Advanced Analytics', included: true, highlight: true },
            { name: 'Custom Branding', included: true },
            { name: 'Priority Support', included: true },
            { name: 'Early Feature Access', included: true },
            { name: 'API Access', included: false },
        ],
        gradient: 'from-violet-500 to-purple-600',
        badge: 'Best Value',
    },
    {
        id: 'harvest',
        name: 'Enterprise',
        tagline: 'Enterprise excellence',
        icon: '🏢',
        monthlyPrice: 99.99,
        yearlyPrice: 999.99,
        features: [
            { name: 'Everything in Business', included: true },
            { name: 'White-label Solution', included: true, highlight: true },
            { name: 'Dedicated Account Manager', included: true, highlight: true },
            { name: 'Custom Integrations', included: true, highlight: true },
            { name: 'SLA Guarantee', included: true },
            { name: 'Advanced API Access', included: true },
            { name: 'Team Management', included: true },
            { name: 'Custom Contracts', included: true },
        ],
        gradient: 'from-amber-500 to-orange-600',
        badge: 'Enterprise',
    },
];

// Helper functions
export function getTierById(tierId: SubscriptionTierId): SubscriptionTier | undefined {
    return SUBSCRIPTION_TIERS.find(t => t.id === tierId);
}

export function calculateYearlySavings(tier: SubscriptionTier): number {
    const monthlyTotal = tier.monthlyPrice * 12;
    return monthlyTotal - tier.yearlyPrice;
}

export function calculateSavingsPercentage(tier: SubscriptionTier): number {
    if (tier.monthlyPrice === 0) return 0;
    const savings = calculateYearlySavings(tier);
    return Math.round((savings / (tier.monthlyPrice * 12)) * 100);
}

export function formatPrice(amount: number): string {
    if (amount === 0) return 'Free';
    return `$${amount.toFixed(2)}`;
}

export function canAccessFeature(
    userTier: SubscriptionTierId,
    requiredTier: SubscriptionTierId
): boolean {
    const tierOrder: SubscriptionTierId[] = ['seed', 'sprout', 'bloom', 'harvest'];
    const userIndex = tierOrder.indexOf(userTier);
    const requiredIndex = tierOrder.indexOf(requiredTier);
    return userIndex >= requiredIndex;
}

// ============================================
// COMPREHENSIVE FEATURE ACCESS MATRIX
// ============================================

export type FeatureId =
    // Core (Seed)
    | 'community_access'
    | 'basic_profile'
    | 'bookmarks'
    | 'view_comments'
    | 'reactions'
    // Content (Seed)
    | 'browse_academy'
    | 'free_courses'
    | 'watch_streams'
    // Communication (Sprout)
    | 'post_comments'
    | 'direct_messages'
    | 'create_posts'
    // Sprout
    | 'premium_courses'
    | 'premium_badge'
    | 'basic_analytics'
    | 'email_support'
    | 'video_consultations'
    | 'course_certificates'
    | 'download_resources'
    // Bloom (Creator)
    | 'live_studio'
    | 'create_courses'
    | 'zero_fees'
    | 'advanced_analytics'
    | 'custom_branding'
    | 'priority_support'
    | 'early_access'
    | 'monetization'
    | 'audio_rooms'
    // Harvest (Enterprise)
    | 'api_access'
    | 'white_label'
    | 'account_manager'
    | 'custom_integrations'
    | 'sla_guarantee'
    | 'team_management'
    | 'unlimited_credits'
    | 'bulk_enrollment'
    | 'sso';

export interface PlatformFeature {
    id: FeatureId;
    name: string;
    description: string;
    category: 'core' | 'content' | 'creator' | 'analytics' | 'support' | 'enterprise';
    requiredTier: SubscriptionTierId;
    icon?: string;
}

// Master list of all platform features with their required tier
export const PLATFORM_FEATURES: PlatformFeature[] = [
    // ============================================
    // CORE FEATURES (Seed - Free)
    // ============================================
    { id: 'community_access', name: 'Community Access', description: 'Browse and view community discussions', category: 'core', requiredTier: 'seed' },
    { id: 'basic_profile', name: 'Basic Profile', description: 'Create your profile', category: 'core', requiredTier: 'seed' },
    { id: 'bookmarks', name: 'Bookmarks', description: 'Save content for later', category: 'core', requiredTier: 'seed' },
    { id: 'view_comments', name: 'View Comments', description: 'Read comments on posts', category: 'core', requiredTier: 'seed' },
    { id: 'reactions', name: 'Reactions', description: 'React to posts with likes', category: 'core', requiredTier: 'seed' },

    // ============================================
    // CONTENT ACCESS (Seed - Free)
    // ============================================
    { id: 'browse_academy', name: 'Browse Academy', description: 'View course catalog', category: 'content', requiredTier: 'seed' },
    { id: 'free_courses', name: 'Free Courses', description: 'Access free course content', category: 'content', requiredTier: 'seed' },
    { id: 'watch_streams', name: 'Watch Live Streams', description: 'View live broadcasts', category: 'content', requiredTier: 'seed' },

    // ============================================
    // COMMUNICATION (Sprout)
    // ============================================
    { id: 'post_comments', name: 'Post Comments', description: 'Write comments on posts', category: 'core', requiredTier: 'sprout' },
    { id: 'direct_messages', name: 'Direct Messages', description: 'Send private messages', category: 'core', requiredTier: 'sprout' },
    { id: 'create_posts', name: 'Create Posts', description: 'Publish posts in community', category: 'core', requiredTier: 'sprout' },

    // ============================================
    // SPROUT FEATURES
    // ============================================
    { id: 'premium_courses', name: 'Premium Courses', description: 'Access premium course content', category: 'content', requiredTier: 'sprout' },
    { id: 'premium_badge', name: 'Premium Badge', description: 'Show your premium status', category: 'core', requiredTier: 'sprout' },
    { id: 'basic_analytics', name: 'Basic Analytics', description: 'View engagement stats', category: 'analytics', requiredTier: 'sprout' },
    { id: 'email_support', name: 'Email Support', description: 'Get help via email', category: 'support', requiredTier: 'sprout' },
    { id: 'video_consultations', name: 'Video Consultations', description: 'Book 1-on-1 video calls', category: 'content', requiredTier: 'sprout' },
    { id: 'course_certificates', name: 'Course Certificates', description: 'Earn completion certificates', category: 'content', requiredTier: 'sprout' },
    { id: 'download_resources', name: 'Download Resources', description: 'Download course materials', category: 'content', requiredTier: 'sprout' },

    // ============================================
    // BLOOM FEATURES (Creator tier)
    // ============================================
    { id: 'live_studio', name: 'Live Studio Access', description: 'Create live streams', category: 'creator', requiredTier: 'bloom' },
    { id: 'create_courses', name: 'Create Courses', description: 'Build and sell courses', category: 'creator', requiredTier: 'bloom' },
    { id: 'zero_fees', name: 'Zero Transaction Fees', description: 'Keep 100% of earnings', category: 'creator', requiredTier: 'bloom' },
    { id: 'advanced_analytics', name: 'Advanced Analytics', description: 'Detailed insights', category: 'analytics', requiredTier: 'bloom' },
    { id: 'custom_branding', name: 'Custom Branding', description: 'Personalize your page', category: 'creator', requiredTier: 'bloom' },
    { id: 'priority_support', name: 'Priority Support', description: 'Fast-track support', category: 'support', requiredTier: 'bloom' },
    { id: 'early_access', name: 'Early Feature Access', description: 'Try new features first', category: 'core', requiredTier: 'bloom' },
    { id: 'monetization', name: 'Monetization', description: 'Earn from content', category: 'creator', requiredTier: 'bloom' },
    { id: 'audio_rooms', name: 'Host Audio Rooms', description: 'Create live audio rooms', category: 'creator', requiredTier: 'bloom' },

    // ============================================
    // HARVEST FEATURES (Enterprise)
    // ============================================
    { id: 'api_access', name: 'API Access', description: 'Integrate with external systems', category: 'enterprise', requiredTier: 'harvest' },
    { id: 'white_label', name: 'White-label Solution', description: 'Full branding customization', category: 'enterprise', requiredTier: 'harvest' },
    { id: 'account_manager', name: 'Dedicated Account Manager', description: 'Personal support contact', category: 'enterprise', requiredTier: 'harvest' },
    { id: 'custom_integrations', name: 'Custom Integrations', description: 'Tailored connections', category: 'enterprise', requiredTier: 'harvest' },
    { id: 'sla_guarantee', name: 'SLA Guarantee', description: '99.9% uptime guarantee', category: 'enterprise', requiredTier: 'harvest' },
    { id: 'team_management', name: 'Team Management', description: 'Manage team members', category: 'enterprise', requiredTier: 'harvest' },
    { id: 'unlimited_credits', name: 'Unlimited Credits', description: 'No credit limits', category: 'enterprise', requiredTier: 'harvest' },
    { id: 'bulk_enrollment', name: 'Bulk Enrollment', description: 'Enroll multiple users', category: 'enterprise', requiredTier: 'harvest' },
    { id: 'sso', name: 'Single Sign-On', description: 'Enterprise SSO', category: 'enterprise', requiredTier: 'harvest' },
];

// Get feature by ID
export function getFeatureById(featureId: FeatureId): PlatformFeature | undefined {
    return PLATFORM_FEATURES.find(f => f.id === featureId);
}

// Check if user tier has access to a specific feature
export function hasFeatureAccess(userTier: SubscriptionTierId, featureId: FeatureId): boolean {
    const feature = getFeatureById(featureId);
    if (!feature) return false;
    return canAccessFeature(userTier, feature.requiredTier);
}

// Get all features available for a tier (including inherited from lower tiers)
export function getFeaturesForTier(tierId: SubscriptionTierId): PlatformFeature[] {
    return PLATFORM_FEATURES.filter(f => canAccessFeature(tierId, f.requiredTier));
}

// Get features grouped by category
export function getFeaturesByCategory(): Record<string, PlatformFeature[]> {
    return PLATFORM_FEATURES.reduce((acc, feature) => {
        if (!acc[feature.category]) acc[feature.category] = [];
        acc[feature.category].push(feature);
        return acc;
    }, {} as Record<string, PlatformFeature[]>);
}

// Build feature matrix for display
export function buildFeatureMatrix(): { feature: PlatformFeature; access: Record<SubscriptionTierId, boolean> }[] {
    const tiers: SubscriptionTierId[] = ['seed', 'sprout', 'bloom', 'harvest'];

    return PLATFORM_FEATURES.map(feature => ({
        feature,
        access: tiers.reduce((acc, tier) => {
            acc[tier] = canAccessFeature(tier, feature.requiredTier);
            return acc;
        }, {} as Record<SubscriptionTierId, boolean>),
    }));
}

// Feature categories with display names
export const FEATURE_CATEGORIES = {
    core: { name: 'Core Features', icon: '🎯' },
    content: { name: 'Content Access', icon: '📚' },
    creator: { name: 'Creator Tools', icon: '🎨' },
    analytics: { name: 'Analytics', icon: '📊' },
    support: { name: 'Support', icon: '💬' },
    enterprise: { name: 'Enterprise', icon: '🏢' },
};
