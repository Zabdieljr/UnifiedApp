'use server';

import { adminDb } from '@/firebase/admin';
import { Timestamp } from 'firebase-admin/firestore';
import { TopContributor, CommunityHealthScore, ActivityHeatmapData } from '@/types/analytics';
import { requirePermission } from '@/lib/security/require-auth';

export interface AnalyticsData {
    totalMembers: number;
    newMembersThisMonth: number;
    memberGrowthRate: number;
    totalPosts: number;
    postsGrowthRate: number;
    totalComments: number;
    totalReactions: number;
    reactionsGrowthRate: number;
    retentionRate: number;
    healthScore: CommunityHealthScore;
    previousHealthScore: number;
    topContributors: TopContributor[];
    engagementTrend: { date: string; value: number }[];
    memberGrowthTrend: { date: string; value: number }[];
    activityHeatmap: ActivityHeatmapData[];
}

// Calculate the period start date based on the period string
function getPeriodStartDate(period: string): Date {
    const now = new Date();
    switch (period) {
        case '7d':
            return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        case '30d':
            return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        case '90d':
            return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        case '365d':
            return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        default:
            return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
}

// Get previous period for comparison
function getPreviousPeriodDates(period: string): { start: Date; end: Date } {
    const periodStart = getPeriodStartDate(period);
    const now = new Date();
    const periodLength = now.getTime() - periodStart.getTime();
    return {
        start: new Date(periodStart.getTime() - periodLength),
        end: periodStart,
    };
}

export async function getAnalyticsDataAction(idToken: string, period: string = '30d'): Promise<{ data: AnalyticsData | null; error?: string }> {
    const caller = await requirePermission(idToken, 'Analytics', 'view');
    if ('error' in caller) return { data: null, error: caller.error };
    try {
        const periodStart = getPeriodStartDate(period);
        const previousPeriod = getPreviousPeriodDates(period);
        const periodStartTimestamp = Timestamp.fromDate(periodStart);
        const prevPeriodStartTimestamp = Timestamp.fromDate(previousPeriod.start);
        const prevPeriodEndTimestamp = Timestamp.fromDate(previousPeriod.end);

        // Fetch all users
        const usersSnapshot = await adminDb.collection('users').get();
        const totalMembers = usersSnapshot.size;

        // Count new members in current period
        const newMembersSnapshot = await adminDb.collection('users')
            .where('createdAt', '>=', periodStartTimestamp)
            .get();
        const newMembersThisMonth = newMembersSnapshot.size;

        // Count new members in previous period for comparison
        const prevNewMembersSnapshot = await adminDb.collection('users')
            .where('createdAt', '>=', prevPeriodStartTimestamp)
            .where('createdAt', '<', prevPeriodEndTimestamp)
            .get();
        const prevNewMembers = prevNewMembersSnapshot.size;

        // Calculate growth rate
        const memberGrowthRate = prevNewMembers > 0
            ? Math.round(((newMembersThisMonth - prevNewMembers) / prevNewMembers) * 100 * 10) / 10
            : newMembersThisMonth > 0 ? 100 : 0;

        // Fetch all posts
        const postsSnapshot = await adminDb.collection('posts').get();
        const totalPosts = postsSnapshot.size;

        // Count posts in current period
        const currentPostsSnapshot = await adminDb.collection('posts')
            .where('createdAt', '>=', periodStartTimestamp)
            .get();
        const currentPeriodPosts = currentPostsSnapshot.size;

        // Count posts in previous period
        const prevPostsSnapshot = await adminDb.collection('posts')
            .where('createdAt', '>=', prevPeriodStartTimestamp)
            .where('createdAt', '<', prevPeriodEndTimestamp)
            .get();
        const prevPeriodPosts = prevPostsSnapshot.size;

        const postsGrowthRate = prevPeriodPosts > 0
            ? Math.round(((currentPeriodPosts - prevPeriodPosts) / prevPeriodPosts) * 100 * 10) / 10
            : currentPeriodPosts > 0 ? 100 : 0;

        // Calculate total reactions from posts
        let totalReactions = 0;
        let totalComments = 0;
        const userStats: Record<string, { posts: number; reactions: number; comments: number }> = {};
        const dailyActivity: Record<string, number> = {};
        const hourlyActivity: Record<string, number> = {};

        postsSnapshot.docs.forEach(doc => {
            const data = doc.data();
            const authorId = data.authorId;

            // Count reactions
            if (data.reactions) {
                const reactionSum = Object.values(data.reactions as Record<string, number>).reduce((sum: number, count: number) => sum + count, 0);
                totalReactions += reactionSum;
            }

            // Track user stats
            if (authorId) {
                if (!userStats[authorId]) {
                    userStats[authorId] = { posts: 0, reactions: 0, comments: 0 };
                }
                userStats[authorId].posts++;
            }

            // Track daily activity for engagement trend
            if (data.createdAt) {
                const date = data.createdAt.toDate();
                if (date >= periodStart) {
                    const dateKey = date.toISOString().split('T')[0];
                    dailyActivity[dateKey] = (dailyActivity[dateKey] || 0) + 1;

                    // Track hourly activity for heatmap
                    const dayOfWeek = date.getDay();
                    const hour = date.getHours();
                    const heatmapKey = `${dayOfWeek}-${hour}`;
                    hourlyActivity[heatmapKey] = (hourlyActivity[heatmapKey] || 0) + 1;
                }
            }
        });

        // Calculate total comments from all posts
        for (const postDoc of postsSnapshot.docs) {
            try {
                const commentsSnapshot = await adminDb
                    .collection('posts')
                    .doc(postDoc.id)
                    .collection('comments')
                    .get();
                totalComments += commentsSnapshot.size;

                // Track comment authors
                commentsSnapshot.docs.forEach(commentDoc => {
                    const commentData = commentDoc.data();
                    const authorId = commentData.authorId;
                    if (authorId) {
                        if (!userStats[authorId]) {
                            userStats[authorId] = { posts: 0, reactions: 0, comments: 0 };
                        }
                        userStats[authorId].comments++;
                    }
                });
            } catch {
                // Skip if comments subcollection doesn't exist
            }
        }

        // Calculate health scores
        const avgPostsPerMember = totalMembers > 0 ? totalPosts / totalMembers : 0;
        const avgCommentsPerPost = totalPosts > 0 ? totalComments / totalPosts : 0;
        const avgReactionsPerPost = totalPosts > 0 ? totalReactions / totalPosts : 0;

        // Simple health score calculation (scale 0-100) with NaN protection
        const engagementScore = Math.min(100, Math.round((avgCommentsPerPost * 10 + avgReactionsPerPost * 2))) || 50;
        const growthScore = Math.min(100, Math.round(Math.max(0, 50 + memberGrowthRate))) || 50;
        const retentionRateCalc = Math.max(0, Math.min(100, 100 - (totalMembers > 0 ? 0 : 100))) || 100;
        const contentQualityScore = Math.min(100, Math.round((avgPostsPerMember * 20 + avgReactionsPerPost * 3))) || 50;
        const overallScore = Math.round((engagementScore + growthScore + retentionRateCalc + contentQualityScore) / 4) || 50;

        // Build top contributors list
        const userIds = Object.keys(userStats);
        const tempContributors: { userId: string; stats: typeof userStats[string]; userData: any }[] = [];

        for (const userId of userIds.slice(0, 20)) {
            const stats = userStats[userId];
            try {
                const userDoc = await adminDb.collection('users').doc(userId).get();
                if (userDoc.exists) {
                    tempContributors.push({
                        userId,
                        stats,
                        userData: userDoc.data(),
                    });
                }
            } catch {
                // Skip if user doesn't exist
            }
        }

        // Sort by score and build final list with rank
        tempContributors.sort((a, b) => {
            const scoreA = a.stats.posts * 10 + a.stats.comments * 3 + a.stats.reactions;
            const scoreB = b.stats.posts * 10 + b.stats.comments * 3 + b.stats.reactions;
            return scoreB - scoreA;
        });

        const topContributors: TopContributor[] = tempContributors.slice(0, 10).map((tc, index) => ({
            rank: index + 1,
            userId: tc.userId,
            displayName: tc.userData?.displayName || tc.userData?.name || 'Anonymous',
            photoURL: tc.userData?.photoURL,
            role: tc.userData?.role || 'Member',
            score: tc.stats.posts * 10 + tc.stats.comments * 3 + tc.stats.reactions,
            postsCount: tc.stats.posts,
            commentsCount: tc.stats.comments,
            helpfulAnswers: 0, // Not tracked currently
            streak: 0, // Not tracked currently
            badges: [], // Empty for now, can be populated from user badges
        }));

        // Build engagement trend
        const engagementTrend: { date: string; value: number }[] = [];
        const sortedDates = Object.keys(dailyActivity).sort();
        for (const dateKey of sortedDates) {
            engagementTrend.push({
                date: dateKey,
                value: dailyActivity[dateKey],
            });
        }

        // Fill in missing dates with 0
        if (engagementTrend.length > 0) {
            const filledTrend: { date: string; value: number }[] = [];
            const startDate = periodStart;
            const endDate = new Date();
            for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
                const dateKey = d.toISOString().split('T')[0];
                const existing = engagementTrend.find(t => t.date === dateKey);
                filledTrend.push({
                    date: dateKey,
                    value: existing?.value || 0,
                });
            }
            engagementTrend.length = 0;
            engagementTrend.push(...filledTrend);
        }

        // Build activity heatmap
        const activityHeatmap: ActivityHeatmapData[] = [];
        const maxActivity = Math.max(1, ...Object.values(hourlyActivity));
        for (let day = 0; day < 7; day++) {
            for (let hour = 0; hour < 24; hour++) {
                const key = `${day}-${hour}`;
                const actualValue = hourlyActivity[key] || 0;
                activityHeatmap.push({
                    day,
                    hour,
                    value: actualValue / maxActivity, // Normalized 0-1
                    actualValue,
                });
            }
        }

        // Build member growth trend
        const memberGrowthTrend: { date: string; value: number }[] = [];
        const membersByDate: Record<string, number> = {};
        usersSnapshot.docs.forEach(doc => {
            const data = doc.data();
            if (data.createdAt) {
                const date = data.createdAt.toDate();
                if (date >= periodStart) {
                    const dateKey = date.toISOString().split('T')[0];
                    membersByDate[dateKey] = (membersByDate[dateKey] || 0) + 1;
                }
            }
        });

        const sortedMemberDates = Object.keys(membersByDate).sort();
        for (const dateKey of sortedMemberDates) {
            memberGrowthTrend.push({
                date: dateKey,
                value: membersByDate[dateKey],
            });
        }

        return {
            data: {
                totalMembers,
                newMembersThisMonth,
                memberGrowthRate,
                totalPosts,
                postsGrowthRate,
                totalComments,
                totalReactions,
                reactionsGrowthRate: 0, // Can be calculated similarly if needed
                retentionRate: retentionRateCalc,
                healthScore: {
                    overall: overallScore,
                    engagement: engagementScore,
                    growth: growthScore,
                    retention: retentionRateCalc,
                    contentQuality: contentQualityScore,
                    calculatedAt: new Date(),
                },
                previousHealthScore: Math.max(0, overallScore - 5), // Simulated previous
                topContributors: topContributors.slice(0, 5),
                engagementTrend,
                memberGrowthTrend,
                activityHeatmap,
            },
        };
    } catch (error: any) {
        console.error('Error fetching analytics data:', error);
        return { data: null, error: error.message };
    }
}
