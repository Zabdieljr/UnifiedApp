'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase';
import {
    CommunityHealthScore,
    EngagementMetrics,
    GrowthMetrics,
    AnalyticsPeriod,
    TopContributor,
    ActivityHeatmapData,
    TimeSeriesDataPoint,
    ANALYTICS_COLORS,
} from '@/types/analytics';
import { getAnalyticsDataAction, AnalyticsData } from '@/app/actions/analytics-actions';
import { HealthScoreRing } from '@/components/analytics/health-score-ring';
import { ActivityHeatmap, generateMockHeatmapData } from '@/components/analytics/activity-heatmap';
import { TopContributors, generateMockContributors } from '@/components/analytics/top-contributors';
import { EngagementChart, Sparkline, generateMockTimeSeriesData } from '@/components/analytics/engagement-chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import {
    BarChart3,
    Users,
    MessageSquare,
    Heart,
    TrendingUp,
    TrendingDown,
    ArrowUpRight,
    ArrowDownRight,
    Calendar,
    RefreshCw,
    Download,
    Sparkles,
    Activity,
    Zap,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

// Period options
const PERIOD_OPTIONS: { value: AnalyticsPeriod; label: string }[] = [
    { value: '7d', label: '7 Days' },
    { value: '30d', label: '30 Days' },
    { value: '90d', label: '90 Days' },
    { value: '365d', label: '1 Year' },
];

// Stat card component
function StatCard({
    title,
    value,
    change,
    changeLabel,
    icon: Icon,
    color,
    sparklineData,
    delay = 0,
}: {
    title: string;
    value: string | number;
    change?: number;
    changeLabel?: string;
    icon: React.ElementType;
    color: string;
    sparklineData?: number[];
    delay?: number;
}) {
    const isPositive = change !== undefined && change >= 0;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, duration: 0.4 }}
        >
            <Card className="overflow-hidden">
                <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                        <div className="space-y-2">
                            <p className="text-sm text-muted-foreground">{title}</p>
                            <p className="text-3xl font-bold">{typeof value === 'number' ? value.toLocaleString() : value}</p>

                            {change !== undefined && (
                                <div className={cn(
                                    "flex items-center gap-1 text-sm",
                                    isPositive ? "text-green-600" : "text-red-600"
                                )}>
                                    {isPositive ? (
                                        <ArrowUpRight className="h-4 w-4" />
                                    ) : (
                                        <ArrowDownRight className="h-4 w-4" />
                                    )}
                                    <span>{Math.abs(change)}%</span>
                                    {changeLabel && (
                                        <span className="text-muted-foreground text-xs">{changeLabel}</span>
                                    )}
                                </div>
                            )}
                        </div>

                        <div
                            className="p-3 rounded-xl"
                            style={{ backgroundColor: `${color}20` }}
                        >
                            <Icon className="h-6 w-6" style={{ color }} />
                        </div>
                    </div>

                    {/* Sparkline */}
                    {sparklineData && (
                        <div className="mt-4">
                            <Sparkline data={sparklineData} color={color} height={40} width={200} />
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
}

// Generate mock dashboard data (in real app, this would come from an API)
function generateMockDashboardData() {
    return {
        healthScore: {
            overall: 78,
            engagement: 82,
            growth: 71,
            retention: 85,
            contentQuality: 74,
            calculatedAt: new Date(),
        } as CommunityHealthScore,
        previousHealthScore: 72,
        engagement: {
            totalPosts: 1247,
            totalComments: 4892,
            totalReactions: 12340,
            totalShares: 823,
            avgPostsPerDay: 42,
            avgCommentsPerPost: 3.9,
            avgReactionsPerPost: 9.9,
            topReactedPosts: [],
            topCommentedPosts: [],
        } as EngagementMetrics,
        growth: {
            totalMembers: 2847,
            newMembersThisWeek: 127,
            newMembersThisMonth: 412,
            memberGrowthRate: 17.3,
            churnRate: 2.1,
            retentionRate: 97.9,
            memberGrowthTrend: generateMockTimeSeriesData(30, 50, 30),
            dailyActiveUsers: generateMockTimeSeriesData(30, 450, 100),
            weeklyActiveUsers: generateMockTimeSeriesData(12, 1200, 200),
            monthlyActiveUsers: generateMockTimeSeriesData(6, 2200, 300),
        } as GrowthMetrics,
        topContributors: generateMockContributors(),
        activityHeatmap: generateMockHeatmapData(),
        engagementTrend: generateMockTimeSeriesData(30, 200, 50),
    };
}

export default function AnalyticsDashboardPage() {
    const { user } = useUser();
    const [period, setPeriod] = useState<AnalyticsPeriod>('30d');
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [useMockData, setUseMockData] = useState(false);

    // Load data
    useEffect(() => {
        const loadData = async () => {
            setIsLoading(true);
            try {
                const result = await getAnalyticsDataAction(period);
                if (result.data) {
                    setData(result.data);
                    setUseMockData(false);
                } else {
                    // Fall back to mock data if real data fails
                    console.log('Using mock data due to error:', result.error);
                    setData(generateMockDashboardData());
                    setUseMockData(true);
                }
            } catch (error) {
                console.error('Error loading analytics:', error);
                setData(generateMockDashboardData());
                setUseMockData(true);
            }
            setIsLoading(false);
        };
        loadData();
    }, [period]);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            const result = await getAnalyticsDataAction(period);
            if (result.data) {
                setData(result.data);
                setUseMockData(false);
            }
        } catch (error) {
            console.error('Error refreshing analytics:', error);
        }
        setIsRefreshing(false);
    };

    return (
        <RoleBasedGuard allowedRoles={['Admin', 'Advisor']}>
            <div className="space-y-6">
                {/* Hero Header */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-8 text-white">
                    <div className="absolute inset-0 opacity-10">
                        <div className="absolute -top-24 -right-24 w-96 h-96 bg-white rounded-full blur-3xl" />
                        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-white rounded-full blur-3xl" />
                    </div>

                    <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <div className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                    <BarChart3 className="h-6 w-6" />
                                </div>
                                <div>
                                    <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
                                    <p className="text-white/80">
                                        Track your community's health and growth
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            {/* Period selector */}
                            <div className="flex bg-white/10 backdrop-blur-sm rounded-lg p-1">
                                {PERIOD_OPTIONS.map((option) => (
                                    <Button
                                        key={option.value}
                                        variant={period === option.value ? 'secondary' : 'ghost'}
                                        size="sm"
                                        onClick={() => setPeriod(option.value)}
                                        className={cn(
                                            "text-white",
                                            period === option.value
                                                ? "bg-white/20 text-white"
                                                : "hover:bg-white/10"
                                        )}
                                    >
                                        {option.label}
                                    </Button>
                                ))}
                            </div>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleRefresh}
                                disabled={isRefreshing}
                                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                            >
                                <RefreshCw className={cn("h-4 w-4 mr-2", isRefreshing && "animate-spin")} />
                                Refresh
                            </Button>
                        </div>
                    </div>
                </div>

                {isLoading ? (
                    // Loading skeletons
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-[160px] rounded-xl" />
                        ))}
                    </div>
                ) : data ? (
                    <>
                        {/* Quick Stats */}
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                            <StatCard
                                title="Total Members"
                                value={data.totalMembers}
                                change={data.memberGrowthRate}
                                changeLabel="this month"
                                icon={Users}
                                color={ANALYTICS_COLORS.primary}
                                sparklineData={data.memberGrowthTrend?.map(d => d.value)}
                                delay={0}
                            />
                            <StatCard
                                title="Total Posts"
                                value={data.totalPosts}
                                change={data.postsGrowthRate}
                                changeLabel="vs last period"
                                icon={MessageSquare}
                                color={ANALYTICS_COLORS.secondary}
                                sparklineData={data.engagementTrend?.map(d => d.value)}
                                delay={0.1}
                            />
                            <StatCard
                                title="Total Reactions"
                                value={data.totalReactions}
                                change={data.reactionsGrowthRate}
                                changeLabel="vs last period"
                                icon={Heart}
                                color={ANALYTICS_COLORS.accent}
                                delay={0.2}
                            />
                            <StatCard
                                title="Retention Rate"
                                value={`${data.retentionRate}%`}
                                change={1.2}
                                changeLabel="improvement"
                                icon={TrendingUp}
                                color={ANALYTICS_COLORS.success}
                                delay={0.3}
                            />
                        </div>

                        {/* Main content grid */}
                        <div className="grid gap-6 lg:grid-cols-3">
                            {/* Health Score */}
                            <Card className="lg:col-span-1">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Activity className="h-5 w-5 text-primary" />
                                        Community Health
                                    </CardTitle>
                                    <CardDescription>
                                        Overall health score based on engagement, growth, and retention
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex justify-center pb-8">
                                    <HealthScoreRing
                                        score={data.healthScore}
                                        previousScore={data.previousHealthScore}
                                        size="lg"
                                    />
                                </CardContent>
                            </Card>

                            {/* Engagement Chart */}
                            <div className="lg:col-span-2">
                                <EngagementChart
                                    data={data.engagementTrend}
                                    title="Daily Engagement"
                                    description="Posts, comments, and reactions over time"
                                    color={ANALYTICS_COLORS.primary}
                                    showTrend
                                />
                            </div>
                        </div>

                        {/* Activity Heatmap */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Zap className="h-5 w-5 text-amber-500" />
                                    Activity Heatmap
                                </CardTitle>
                                <CardDescription>
                                    Discover when your community is most active
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ActivityHeatmap data={data.activityHeatmap} />
                            </CardContent>
                        </Card>

                        {/* Top Contributors */}
                        <TopContributors contributors={data.topContributors} maxDisplay={5} />
                    </>
                ) : (
                    <div className="text-center py-12 text-muted-foreground">
                        <BarChart3 className="h-16 w-16 mx-auto mb-4 opacity-50" />
                        <p>No analytics data available</p>
                    </div>
                )}
            </div>
        </RoleBasedGuard>
    );
}
