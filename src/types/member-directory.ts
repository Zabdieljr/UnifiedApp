/**
 * Member Directory Types
 * Defining the data structures for the searchable member directory feature
 */

import { Timestamp } from 'firebase/firestore';

// Member profile for directory display
export interface MemberProfile {
    id: string;
    uid: string;
    displayName: string;
    name?: string;
    email: string;
    photoURL?: string;
    bio?: string;
    role: string;
    expertise?: string[];
    interests?: string[];
    location?: string;
    website?: string;
    socialLinks?: {
        twitter?: string;
        linkedin?: string;
        instagram?: string;
    };
    badges?: MemberBadge[];
    isVerified?: boolean;
    isOnline?: boolean;
    lastActive?: Timestamp | { seconds: number; nanoseconds: number };
    joinedAt?: Timestamp | { seconds: number; nanoseconds: number };
    followersCount?: number;
    followingCount?: number;
    postsCount?: number;
    // AI-generated insights
    tags?: string[];
    primaryInterest?: string;
}

// Badge system for member achievements
export interface MemberBadge {
    id: string;
    name: string;
    icon: string;
    color: string;
    description?: string;
    earnedAt?: Timestamp;
}

// Search and filter options
export interface DirectoryFilters {
    searchQuery: string;
    roles: string[];
    expertise: string[];
    interests: string[];
    location?: string;
    isOnline?: boolean;
    isVerified?: boolean;
    sortBy: 'name' | 'recent' | 'active' | 'followers';
    sortOrder: 'asc' | 'desc';
}

// Available filter options (populated dynamically)
export interface FilterOptions {
    availableRoles: string[];
    availableExpertise: string[];
    availableInterests: string[];
    availableLocations: string[];
}

// Member card display variant
export type MemberCardVariant = 'default' | 'compact' | 'detailed';

// Directory view mode
export type DirectoryViewMode = 'grid' | 'list';

// Predefined expertise areas
export const EXPERTISE_OPTIONS = [
    'Agriculture',
    'Animal Husbandry',
    'Business',
    'Community Building',
    'Education',
    'Environment',
    'Health & Wellness',
    'Marketing',
    'Nutrition',
    'Organic Farming',
    'Sustainability',
    'Technology',
] as const;

// Predefined interest areas
export const INTEREST_OPTIONS = [
    'Gardening',
    'Homesteading',
    'Natural Products',
    'Permaculture',
    'Regenerative Agriculture',
    'Self-Sufficiency',
    'Traditional Medicine',
    'Urban Farming',
    'Wildlife Conservation',
] as const;

// Badge presets
export const BADGE_PRESETS: Record<string, Omit<MemberBadge, 'id' | 'earnedAt'>> = {
    'founding-member': {
        name: 'Founding Member',
        icon: '⭐',
        color: 'gold',
        description: 'Among the first to join our community',
    },
    'top-contributor': {
        name: 'Top Contributor',
        icon: '🏆',
        color: 'purple',
        description: 'Consistently provides valuable content',
    },
    'verified-expert': {
        name: 'Verified Expert',
        icon: '✓',
        color: 'blue',
        description: 'Verified expertise in their field',
    },
    'helpful-member': {
        name: 'Helpful Member',
        icon: '🤝',
        color: 'green',
        description: 'Known for helping others',
    },
    'active-participant': {
        name: 'Active Participant',
        icon: '🔥',
        color: 'orange',
        description: 'Highly active in community discussions',
    },
};
