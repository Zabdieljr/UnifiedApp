'use client';

// ============================================
// Creator Analytics Types
// ============================================

/**
 * Time range for analytics
 */
export type AnalyticsTimeRange = '24h' | '7d' | '30d' | '90d' | 'all';

/**
 * Data point for time series
 */
export interface TimeSeriesDataPoint {
    date: string;
    value: number;
}

/**
 * Overview stats card data
 */
export interface StatCard {
    id: string;
    label: string;
    value: number;
    previousValue?: number;
    change?: number; // Percentage change
    trend: 'up' | 'down' | 'neutral';
    format: 'number' | 'currency' | 'duration' | 'percentage';
}

/**
 * Stream analytics
 */
export interface StreamAnalytics {
    totalStreams: number;
    totalMinutesStreamed: number;
    averageViewers: number;
    peakViewers: number;
    totalViews: number;
    uniqueViewers: number;
    averageWatchTime: number; // seconds
    chatMessagesReceived: number;
    reactionsReceived: number;
    newFollowers: number;
    viewersByStream: TimeSeriesDataPoint[];
    viewerRetention: number[]; // Percentage at intervals
    topStreams: {
        id: string;
        title: string;
        date: Date;
        viewers: number;
        duration: number;
    }[];
}

/**
 * Consultation analytics
 */
export interface ConsultationAnalytics {
    totalConsultations: number;
    totalMinutes: number;
    completedSessions: number;
    cancelledSessions: number;
    noShowSessions: number;
    averageRating: number;
    totalRatings: number;
    creditsEarned: number;
    repeatClients: number;
    newClients: number;
    sessionsOverTime: TimeSeriesDataPoint[];
    earningsOverTime: TimeSeriesDataPoint[];
    ratingDistribution: { rating: number; count: number }[];
    topClients: {
        id: string;
        name: string;
        sessions: number;
        totalMinutes: number;
    }[];
}

/**
 * Content analytics
 */
export interface ContentAnalytics {
    totalPosts: number;
    totalViews: number;
    totalLikes: number;
    totalComments: number;
    totalShares: number;
    engagementRate: number;
    postsOverTime: TimeSeriesDataPoint[];
    engagementOverTime: TimeSeriesDataPoint[];
    topPosts: {
        id: string;
        title: string;
        views: number;
        likes: number;
        date: Date;
    }[];
}

/**
 * Audience demographics
 */
export interface AudienceDemographics {
    totalFollowers: number;
    newFollowers: number;
    followerGrowth: number; // Percentage
    followersByDay: TimeSeriesDataPoint[];
    topLocations: { country: string; count: number; percentage: number }[];
    deviceBreakdown: { device: string; percentage: number }[];
    peakHours: { hour: number; viewers: number }[];
}

/**
 * Earnings/Revenue analytics
 */
export interface EarningsAnalytics {
    totalEarnings: number;
    pendingPayout: number;
    lifetimeEarnings: number;
    consultationEarnings: number;
    streamTips: number;
    subscriptionRevenue: number;
    earningsOverTime: TimeSeriesDataPoint[];
    earningsBySource: { source: string; amount: number; percentage: number }[];
}

/**
 * Complete creator dashboard data
 */
export interface CreatorDashboardData {
    timeRange: AnalyticsTimeRange;
    overview: StatCard[];
    streams: StreamAnalytics;
    consultations: ConsultationAnalytics;
    content: ContentAnalytics;
    audience: AudienceDemographics;
    earnings: EarningsAnalytics;
    lastUpdated: Date;
}

// ============================================
// Helper Functions
// ============================================

export function formatAnalyticsNumber(value: number, format: StatCard['format']): string {
    switch (format) {
        case 'currency':
            return `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        case 'duration':
            const hours = Math.floor(value / 60);
            const minutes = value % 60;
            return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
        case 'percentage':
            return `${value.toFixed(1)}%`;
        default:
            if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
            if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
            return value.toLocaleString();
    }
}

export function calculateChange(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
}

export function getTrendDirection(change: number): StatCard['trend'] {
    if (change > 0) return 'up';
    if (change < 0) return 'down';
    return 'neutral';
}

export const TIME_RANGE_OPTIONS: { value: AnalyticsTimeRange; label: string }[] = [
    { value: '24h', label: 'Last 24 hours' },
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: 'all', label: 'All time' },
];
