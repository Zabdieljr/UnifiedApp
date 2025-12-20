'use client';

// ============================================
// Analytics Types - Community Health & Engagement
// ============================================

/**
 * Overall community health score (0-100)
 */
export interface CommunityHealthScore {
    overall: number;
    engagement: number;
    growth: number;
    retention: number;
    contentQuality: number;
    calculatedAt: Date;
}

/**
 * Time-series data point for charts
 */
export interface TimeSeriesDataPoint {
    date: string; // ISO date string
    value: number;
    label?: string;
}

/**
 * Engagement metrics summary
 */
export interface EngagementMetrics {
    totalPosts: number;
    totalComments: number;
    totalReactions: number;
    totalShares: number;
    avgPostsPerDay: number;
    avgCommentsPerPost: number;
    avgReactionsPerPost: number;
    topReactedPosts: PostMetric[];
    topCommentedPosts: PostMetric[];
}

/**
 * Post-level metric for top performers
 */
export interface PostMetric {
    postId: string;
    title?: string;
    authorName: string;
    authorPhotoURL?: string;
    value: number;
    createdAt: Date;
}

/**
 * Member engagement analytics
 */
export interface MemberEngagement {
    userId: string;
    displayName: string;
    photoURL?: string;
    role: string;
    postsCount: number;
    commentsCount: number;
    reactionsGiven: number;
    reactionsReceived: number;
    followersCount: number;
    engagementScore: number;
    lastActiveAt?: Date;
    trend: 'up' | 'down' | 'stable';
}

/**
 * Growth metrics over time
 */
export interface GrowthMetrics {
    totalMembers: number;
    newMembersThisWeek: number;
    newMembersThisMonth: number;
    memberGrowthRate: number; // Percentage
    churnRate: number; // Percentage
    retentionRate: number; // Percentage
    memberGrowthTrend: TimeSeriesDataPoint[];
    dailyActiveUsers: TimeSeriesDataPoint[];
    weeklyActiveUsers: TimeSeriesDataPoint[];
    monthlyActiveUsers: TimeSeriesDataPoint[];
}

/**
 * Content performance metrics
 */
export interface ContentPerformance {
    totalContent: number;
    publishedThisWeek: number;
    publishedThisMonth: number;
    avgEngagementRate: number;
    topPerformingTopics: TopicMetric[];
    contentByType: ContentTypeBreakdown[];
    engagementByDayOfWeek: DayOfWeekMetric[];
    engagementByTimeOfDay: TimeOfDayMetric[];
}

/**
 * Topic performance metric
 */
export interface TopicMetric {
    topicId: string;
    topicName: string;
    postsCount: number;
    totalEngagement: number;
    avgEngagement: number;
    color?: string;
}

/**
 * Content type breakdown
 */
export interface ContentTypeBreakdown {
    type: 'discussion' | 'question' | 'announcement' | 'poll' | 'article' | 'other';
    count: number;
    percentage: number;
    avgEngagement: number;
}

/**
 * Day of week engagement metric
 */
export interface DayOfWeekMetric {
    day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
    postsCount: number;
    engagementScore: number;
}

/**
 * Time of day engagement metric
 */
export interface TimeOfDayMetric {
    hour: number; // 0-23
    postsCount: number;
    avgEngagement: number;
}

/**
 * Activity heatmap data (hour x day of week)
 */
export interface ActivityHeatmapData {
    day: number; // 0-6 (Sunday-Saturday)
    hour: number; // 0-23
    value: number; // Normalized 0-1
    actualValue: number; // Raw count
}

/**
 * Top contributors leaderboard
 */
export interface TopContributor {
    rank: number;
    userId: string;
    displayName: string;
    photoURL?: string;
    role: string;
    score: number;
    postsCount: number;
    commentsCount: number;
    helpfulAnswers: number;
    streak: number; // Days active in a row
    badges: ContributorBadge[];
}

/**
 * Contributor achievement badge
 */
export interface ContributorBadge {
    id: string;
    name: string;
    icon: string;
    color: string;
    earnedAt: Date;
}

/**
 * Dashboard period filter options
 */
export type AnalyticsPeriod = '7d' | '30d' | '90d' | '365d' | 'all';

/**
 * Complete analytics dashboard data
 */
export interface AnalyticsDashboardData {
    healthScore: CommunityHealthScore;
    engagement: EngagementMetrics;
    growth: GrowthMetrics;
    content: ContentPerformance;
    topContributors: TopContributor[];
    activityHeatmap: ActivityHeatmapData[];
    period: AnalyticsPeriod;
    generatedAt: Date;
}

/**
 * Analytics filter state
 */
export interface AnalyticsFilters {
    period: AnalyticsPeriod;
    compareWith?: AnalyticsPeriod;
    topicId?: string;
    roleFilter?: string;
}

// ============================================
// Chart Color Palettes
// ============================================

export const ANALYTICS_COLORS = {
    primary: '#8B5CF6', // Violet
    secondary: '#06B6D4', // Cyan
    accent: '#F59E0B', // Amber
    success: '#10B981', // Emerald
    warning: '#F97316', // Orange
    danger: '#EF4444', // Red
    muted: '#6B7280', // Gray
    gradient: {
        start: '#8B5CF6',
        end: '#EC4899',
    },
};

export const CHART_COLORS = [
    '#8B5CF6', // Violet
    '#06B6D4', // Cyan
    '#10B981', // Emerald
    '#F59E0B', // Amber
    '#EF4444', // Red
    '#EC4899', // Pink
    '#3B82F6', // Blue
    '#84CC16', // Lime
];

// ============================================
// Health Score Thresholds
// ============================================

export const HEALTH_SCORE_THRESHOLDS = {
    excellent: 80,
    good: 60,
    average: 40,
    poor: 20,
};

export const getHealthScoreLabel = (score: number): string => {
    if (score >= HEALTH_SCORE_THRESHOLDS.excellent) return 'Excellent';
    if (score >= HEALTH_SCORE_THRESHOLDS.good) return 'Good';
    if (score >= HEALTH_SCORE_THRESHOLDS.average) return 'Average';
    if (score >= HEALTH_SCORE_THRESHOLDS.poor) return 'Poor';
    return 'Critical';
};

export const getHealthScoreColor = (score: number): string => {
    if (score >= HEALTH_SCORE_THRESHOLDS.excellent) return ANALYTICS_COLORS.success;
    if (score >= HEALTH_SCORE_THRESHOLDS.good) return ANALYTICS_COLORS.primary;
    if (score >= HEALTH_SCORE_THRESHOLDS.average) return ANALYTICS_COLORS.warning;
    if (score >= HEALTH_SCORE_THRESHOLDS.poor) return ANALYTICS_COLORS.danger;
    return ANALYTICS_COLORS.danger;
};
