

// ============================================
// Credits & Payment System Types
// ============================================

/**
 * User's credit wallet
 */
export interface CreditWallet {
    userId: string;
    balance: number;
    lifetimeEarned: number;
    lifetimeSpent: number;
    bonusCredits: number;
    expiringCredits: number;
    expiringDate?: Date;
    lastTopUp?: Date;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Credit transaction types
 */
export type TransactionType =
    | 'purchase'       // Bought credits
    | 'consultation'   // Spent on consultation
    | 'refund'         // Refunded from cancelled
    | 'bonus'          // Promotional bonus
    | 'gift-sent'      // Gifted to someone
    | 'gift-received'  // Received as gift
    | 'referral'       // Referral reward
    | 'subscription'   // Monthly subscription credits
    | 'achievement'    // Earned from achievement
    | 'expiry';        // Credits expired

/**
 * Credit transaction record
 */
export interface CreditTransaction {
    id: string;
    userId: string;
    type: TransactionType;
    amount: number; // Positive for credit, negative for debit
    balance: number; // Balance after transaction
    description: string;
    metadata?: {
        consultationId?: string;
        consultantId?: string;
        packageId?: string;
        giftFromUserId?: string;
        giftToUserId?: string;
        referralUserId?: string;
        achievementId?: string;
    };
    createdAt: Date;
}

/**
 * Credit package for purchase
 */
export interface CreditPackage {
    id: string;
    name: string;
    credits: number;
    bonusCredits: number;
    price: number; // USD
    pricePerCredit: number;
    savings: number; // Percentage
    popular?: boolean;
    icon: string;
    color: string;
    features: string[];
}

/**
 * Subscription tier
 */
export type SubscriptionTier = 'free' | 'starter' | 'pro' | 'enterprise';

/**
 * Subscription plan
 */
export interface SubscriptionPlan {
    id: string;
    tier: SubscriptionTier;
    name: string;
    description: string;
    monthlyPrice: number;
    yearlyPrice: number;
    creditsPerMonth: number;
    features: string[];
    highlighted?: boolean;
    badge?: string;
}

/**
 * User subscription
 */
export interface UserSubscription {
    userId: string;
    planId: string;
    tier: SubscriptionTier;
    status: 'active' | 'cancelled' | 'expired' | 'past_due';
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    cancelAtPeriodEnd: boolean;
    creditsThisPeriod: number;
    creditsUsedThisPeriod: number;
    stripeSubscriptionId?: string;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Payment method
 */
export interface PaymentMethod {
    id: string;
    type: 'card' | 'paypal' | 'bank';
    brand?: string; // visa, mastercard, etc.
    last4?: string;
    expiryMonth?: number;
    expiryYear?: number;
    isDefault: boolean;
}

/**
 * Payment intent for checkout
 */
export interface PaymentIntent {
    id: string;
    amount: number;
    currency: string;
    status: 'pending' | 'processing' | 'succeeded' | 'failed';
    packageId?: string;
    subscriptionPlanId?: string;
    clientSecret?: string;
}

/**
 * Consultation booking with payment
 */
export interface BookingWithPayment {
    consultationId: string;
    creditCost: number;
    walletBalance: number;
    creditsAfterBooking: number;
    needsTopUp: boolean;
    topUpAmount: number;
    discount?: {
        type: 'percentage' | 'fixed';
        value: number;
        code?: string;
    };
}

/**
 * User consultation stats
 */
export interface ConsultationStats {
    totalConsultations: number;
    totalMinutes: number;
    thisMonthConsultations: number;
    averageRating: number;
    topConsultants: string[];
    streak: number; // Days with consultations
    achievements: Achievement[];
}

/**
 * Achievement/Badge
 */
export interface Achievement {
    id: string;
    name: string;
    description: string;
    icon: string;
    rarity: 'common' | 'rare' | 'epic' | 'legendary';
    unlockedAt?: Date;
    progress?: number; // 0-100
    creditsReward?: number;
}

// ============================================
// Credit Packages
// ============================================

export const CREDIT_PACKAGES: CreditPackage[] = [
    {
        id: 'starter',
        name: 'Starter',
        credits: 50,
        bonusCredits: 0,
        price: 9.99,
        pricePerCredit: 0.20,
        savings: 0,
        icon: '⚡',
        color: '#6366F1',
        features: ['50 credits', 'Never expire', 'Use anytime'],
    },
    {
        id: 'plus',
        name: 'Plus',
        credits: 150,
        bonusCredits: 15,
        price: 24.99,
        pricePerCredit: 0.15,
        savings: 25,
        popular: true,
        icon: '🔥',
        color: '#8B5CF6',
        features: ['150 credits', '+15 bonus', 'Priority booking'],
    },
    {
        id: 'pro',
        name: 'Pro',
        credits: 350,
        bonusCredits: 50,
        price: 49.99,
        pricePerCredit: 0.12,
        savings: 40,
        icon: '💎',
        color: '#EC4899',
        features: ['350 credits', '+50 bonus', 'VIP support'],
    },
    {
        id: 'enterprise',
        name: 'Enterprise',
        credits: 1000,
        bonusCredits: 200,
        price: 99.99,
        pricePerCredit: 0.08,
        savings: 60,
        icon: '👑',
        color: '#F59E0B',
        features: ['1000 credits', '+200 bonus', 'Dedicated support'],
    },
];

// ============================================
// Subscription Plans
// ============================================

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
    {
        id: 'free',
        tier: 'free',
        name: 'Free',
        description: 'Get started with basic access',
        monthlyPrice: 0,
        yearlyPrice: 0,
        creditsPerMonth: 10,
        features: [
            '10 credits/month',
            'Access to all experts',
            'Basic recording',
            'Email support',
        ],
    },
    {
        id: 'starter',
        tier: 'starter',
        name: 'Starter',
        description: 'Perfect for occasional users',
        monthlyPrice: 14.99,
        yearlyPrice: 149.99,
        creditsPerMonth: 60,
        features: [
            '60 credits/month',
            'Priority booking',
            'HD recording',
            'AI summaries',
            'Chat support',
        ],
        badge: 'Save 17%',
    },
    {
        id: 'pro',
        tier: 'pro',
        name: 'Pro',
        description: 'For power users',
        monthlyPrice: 39.99,
        yearlyPrice: 399.99,
        creditsPerMonth: 200,
        highlighted: true,
        features: [
            '200 credits/month',
            'Instant booking',
            '4K recording',
            'AI summaries & action items',
            'Priority support',
            'Cancel anytime',
        ],
        badge: 'Most Popular',
    },
    {
        id: 'enterprise',
        tier: 'enterprise',
        name: 'Enterprise',
        description: 'Unlimited access for teams',
        monthlyPrice: 99.99,
        yearlyPrice: 999.99,
        creditsPerMonth: 999999, // Unlimited
        features: [
            'Unlimited consultations',
            'Team dashboard',
            'Custom integrations',
            'Dedicated account manager',
            'SLA guarantee',
        ],
        badge: 'Best Value',
    },
];

// ============================================
// Achievements
// ============================================

export const ACHIEVEMENTS: Achievement[] = [
    {
        id: 'first-call',
        name: 'First Steps',
        description: 'Complete your first consultation',
        icon: '🎉',
        rarity: 'common',
        creditsReward: 5,
    },
    {
        id: 'marathon',
        name: 'Marathon Session',
        description: 'Have a consultation over 60 minutes',
        icon: '🏃',
        rarity: 'rare',
        creditsReward: 20,
    },
    {
        id: 'streak-7',
        name: 'Weekly Warrior',
        description: 'Maintain a 7-day consultation streak',
        icon: '🔥',
        rarity: 'rare',
        creditsReward: 30,
    },
    {
        id: 'top-rated',
        name: 'Five Star Giver',
        description: 'Give 10 five-star ratings',
        icon: '⭐',
        rarity: 'common',
        creditsReward: 15,
    },
    {
        id: 'big-spender',
        name: 'Power User',
        description: 'Complete 50 consultations',
        icon: '💎',
        rarity: 'epic',
        creditsReward: 100,
    },
    {
        id: 'early-bird',
        name: 'Early Bird',
        description: 'Join a consultation 5 minutes early',
        icon: '🌅',
        rarity: 'common',
        creditsReward: 5,
    },
    {
        id: 'networker',
        name: 'Super Networker',
        description: 'Consult with 10 different experts',
        icon: '🌐',
        rarity: 'epic',
        creditsReward: 50,
    },
];

// ============================================
// Conversion Rates
// ============================================

export const CREDIT_RATES = {
    minuteRate: 2, // 2 credits per minute
    minimumBooking: 15, // 15 minutes minimum
    cancellationRefundRate: 0.8, // 80% refund on cancellation
    noShowPenalty: 0.5, // 50% penalty for no-show
};

// ============================================
// Helper Functions
// ============================================

export function calculateCreditCost(durationMinutes: number): number {
    return durationMinutes * CREDIT_RATES.minuteRate;
}

export function formatCredits(credits: number | undefined | null): string {
    if (credits == null) return '0';
    if (credits >= 1000) {
        return `${(credits / 1000).toFixed(1)}K`;
    }
    return credits.toLocaleString();
}

export function getTransactionColor(type: TransactionType): string {
    switch (type) {
        case 'purchase':
        case 'bonus':
        case 'gift-received':
        case 'referral':
        case 'subscription':
        case 'achievement':
            return '#10B981'; // Green
        case 'consultation':
        case 'gift-sent':
        case 'expiry':
            return '#EF4444'; // Red
        case 'refund':
            return '#6366F1'; // Indigo
        default:
            return '#6B7280'; // Gray
    }
}

export function getRarityColor(rarity: Achievement['rarity']): string {
    switch (rarity) {
        case 'common': return '#6B7280';
        case 'rare': return '#3B82F6';
        case 'epic': return '#8B5CF6';
        case 'legendary': return '#F59E0B';
        default: return '#6B7280';
    }
}
