/**
 * Consultation Package Types
 * Bulk consultation packages for discounted rates
 */

import { ConsultationType } from './video-consultation';

/**
 * Package tier with pricing
 */
export interface ConsultationPackageTier {
    id: string;
    name: string;
    sessionsCount: number;
    durationMinutes: number; // Duration per session
    creditsCost: number;
    savings: number; // Percentage saved vs buying individually
    features: string[];
    isPopular?: boolean;
    expirationDays?: number; // How many days before unused sessions expire
}

/**
 * Predefined package options
 */
export const CONSULTATION_PACKAGES: ConsultationPackageTier[] = [
    {
        id: 'starter-3',
        name: 'Starter Pack',
        sessionsCount: 3,
        durationMinutes: 30,
        creditsCost: 250,
        savings: 10,
        features: [
            '3 × 30-minute sessions',
            'Book any expert',
            'Valid for 60 days',
        ],
        expirationDays: 60,
    },
    {
        id: 'growth-5',
        name: 'Growth Pack',
        sessionsCount: 5,
        durationMinutes: 45,
        creditsCost: 550,
        savings: 15,
        features: [
            '5 × 45-minute sessions',
            'Book any expert',
            'Priority scheduling',
            'Valid for 90 days',
        ],
        isPopular: true,
        expirationDays: 90,
    },
    {
        id: 'pro-10',
        name: 'Pro Pack',
        sessionsCount: 10,
        durationMinutes: 60,
        creditsCost: 900,
        savings: 25,
        features: [
            '10 × 60-minute sessions',
            'Book any expert',
            'Priority scheduling',
            'Session recordings',
            'Valid for 180 days',
        ],
        expirationDays: 180,
    },
    {
        id: 'enterprise-20',
        name: 'Enterprise Pack',
        sessionsCount: 20,
        durationMinutes: 60,
        creditsCost: 1600,
        savings: 35,
        features: [
            '20 × 60-minute sessions',
            'Book any expert',
            'Priority scheduling',
            'Session recordings',
            'Dedicated support',
            'Valid for 365 days',
        ],
        expirationDays: 365,
    },
];

/**
 * Purchased package record in Firestore
 */
export interface UserPackage {
    id: string;
    userId: string;
    packageTierId: string;
    packageName: string;
    totalSessions: number;
    remainingSessions: number;
    durationMinutes: number;
    purchasedAt: Date;
    expiresAt: Date;
    status: 'active' | 'expired' | 'exhausted';
    sessionsUsed: PackageSessionUsage[];
    creditsPaid: number;
}

/**
 * Track individual session usage from a package
 */
export interface PackageSessionUsage {
    consultationId: string;
    usedAt: Date;
    expertId: string;
    expertName: string;
}

/**
 * Calculate package cost with individual session comparison
 */
export function calculatePackageSavings(pkg: ConsultationPackageTier): {
    individualCost: number;
    packageCost: number;
    savedCredits: number;
} {
    // Credit rate: 2 credits per minute (from CREDIT_RATES)
    const creditPerMinute = 2;
    const individualCost = pkg.sessionsCount * pkg.durationMinutes * creditPerMinute;
    const savedCredits = individualCost - pkg.creditsCost;

    return {
        individualCost,
        packageCost: pkg.creditsCost,
        savedCredits,
    };
}

/**
 * Get available packages for display
 */
export function getAvailablePackages(): ConsultationPackageTier[] {
    return CONSULTATION_PACKAGES;
}

/**
 * Find a package by ID
 */
export function getPackageById(id: string): ConsultationPackageTier | undefined {
    return CONSULTATION_PACKAGES.find(pkg => pkg.id === id);
}
