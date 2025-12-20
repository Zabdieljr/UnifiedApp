'use client';

import { useState, useEffect } from 'react';
import {
    CreatorDashboardData,
    StatCard,
    TIME_RANGE_OPTIONS,
    AnalyticsTimeRange,
    formatAnalyticsNumber,
} from '@/types/creator-analytics';
import {
    AnalyticsStatCard,
    SparklineChart,
    SimpleBarChart,
    DonutChart,
    AnalyticsProgressBar,
    MetricCard,
} from '@/components/analytics/analytics-charts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
    BarChart3,
    TrendingUp,
    Users,
    Video,
    DollarSign,
    Clock,
    Star,
    Eye,
    MessageSquare,
    Heart,
    Radio,
    Calendar,
    Globe,
    Smartphone,
    Laptop,
    RefreshCw,
    Download,
    Sparkles,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format, subDays } from 'date-fns';

// Generate mock data
function generateMockData(timeRange: AnalyticsTimeRange): CreatorDashboardData {
    const days = timeRange === '24h' ? 1 : timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : 90;

    const generateTimeSeries = (baseValue: number, variance: number) => {
        return Array.from({ length: days }, (_, i) => ({
            date: format(subDays(new Date(), days - i - 1), 'MMM d'),
            value: Math.max(0, baseValue + Math.floor((Math.random() - 0.5) * variance)),
        }));
    };

    return {
        timeRange,
        overview: [
            { id: 'views', label: 'Total Views', value: 45280, previousValue: 38500, change: 17.6, trend: 'up', format: 'number' },
            { id: 'followers', label: 'Followers', value: 12450, previousValue: 11200, change: 11.2, trend: 'up', format: 'number' },
            { id: 'earnings', label: 'Earnings', value: 2840, previousValue: 2100, change: 35.2, trend: 'up', format: 'currency' },
            { id: 'engagement', label: 'Engagement Rate', value: 8.7, previousValue: 7.2, change: 20.8, trend: 'up', format: 'percentage' },
        ],
        streams: {
            totalStreams: 12,
            totalMinutesStreamed: 1840,
            averageViewers: 342,
            peakViewers: 1250,
            totalViews: 28400,
            uniqueViewers: 8500,
            averageWatchTime: 1245,
            chatMessagesReceived: 4520,
            reactionsReceived: 12800,
            newFollowers: 890,
            viewersByStream: generateTimeSeries(300, 200),
            viewerRetention: [100, 85, 72, 65, 58, 52, 48, 45, 42, 40],
            topStreams: [
                { id: 's1', title: 'Building SaaS from Scratch', date: new Date(), viewers: 1250, duration: 180 },
                { id: 's2', title: 'AMA: Tech Career Advice', date: subDays(new Date(), 3), viewers: 890, duration: 120 },
                { id: 's3', title: 'Live Code Review Session', date: subDays(new Date(), 7), viewers: 650, duration: 90 },
            ],
        },
        consultations: {
            totalConsultations: 28,
            totalMinutes: 1680,
            completedSessions: 26,
            cancelledSessions: 1,
            noShowSessions: 1,
            averageRating: 4.9,
            totalRatings: 24,
            creditsEarned: 2800,
            repeatClients: 8,
            newClients: 12,
            sessionsOverTime: generateTimeSeries(1, 2),
            earningsOverTime: generateTimeSeries(100, 50),
            ratingDistribution: [
                { rating: 5, count: 20 },
                { rating: 4, count: 3 },
                { rating: 3, count: 1 },
                { rating: 2, count: 0 },
                { rating: 1, count: 0 },
            ],
            topClients: [
                { id: 'c1', name: 'Sarah Chen', sessions: 5, totalMinutes: 300 },
                { id: 'c2', name: 'Alex Rivera', sessions: 4, totalMinutes: 240 },
                { id: 'c3', name: 'Marcus Johnson', sessions: 3, totalMinutes: 180 },
            ],
        },
        content: {
            totalPosts: 45,
            totalViews: 16800,
            totalLikes: 3240,
            totalComments: 890,
            totalShares: 245,
            engagementRate: 8.7,
            postsOverTime: generateTimeSeries(2, 3),
            engagementOverTime: generateTimeSeries(100, 80),
            topPosts: [
                { id: 'p1', title: 'How I Built My First SaaS', views: 2400, likes: 450, date: new Date() },
                { id: 'p2', title: '10 Tips for Remote Work', views: 1800, likes: 320, date: subDays(new Date(), 5) },
            ],
        },
        audience: {
            totalFollowers: 12450,
            newFollowers: 1250,
            followerGrowth: 11.2,
            followersByDay: generateTimeSeries(50, 40),
            topLocations: [
                { country: 'United States', count: 4200, percentage: 33.7 },
                { country: 'India', count: 2100, percentage: 16.9 },
                { country: 'United Kingdom', count: 1450, percentage: 11.6 },
                { country: 'Germany', count: 980, percentage: 7.9 },
                { country: 'Canada', count: 750, percentage: 6.0 },
            ],
            deviceBreakdown: [
                { device: 'Desktop', percentage: 58 },
                { device: 'Mobile', percentage: 35 },
                { device: 'Tablet', percentage: 7 },
            ],
            peakHours: Array.from({ length: 24 }, (_, i) => ({
                hour: i,
                viewers: Math.floor(Math.random() * 500) + (i >= 9 && i <= 21 ? 200 : 0),
            })),
        },
        earnings: {
            totalEarnings: 2840,
            pendingPayout: 450,
            lifetimeEarnings: 24500,
            consultationEarnings: 2100,
            streamTips: 340,
            subscriptionRevenue: 400,
            earningsOverTime: generateTimeSeries(100, 80),
            earningsBySource: [
                { source: 'Consultations', amount: 2100, percentage: 74 },
                { source: 'Stream Tips', amount: 340, percentage: 12 },
                { source: 'Subscriptions', amount: 400, percentage: 14 },
            ],
        },
        lastUpdated: new Date(),
    };
}

export default function CreatorDashboardPage() {
    const [timeRange, setTimeRange] = useState<AnalyticsTimeRange>('30d');
    const [data, setData] = useState<CreatorDashboardData | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            setIsLoading(true);
            await new Promise(resolve => setTimeout(resolve, 800));
            setData(generateMockData(timeRange));
            setIsLoading(false);
        };
        loadData();
    }, [timeRange]);

    if (isLoading || !data) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-32 rounded-2xl" />
                <div className="grid gap-4 md:grid-cols-4">
                    {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                            <BarChart3 className="h-5 w-5 text-white" />
                        </div>
                        Creator Dashboard
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Track your performance across streams, consultations, and content
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Select value={timeRange} onValueChange={(v) => setTimeRange(v as AnalyticsTimeRange)}>
                        <SelectTrigger className="w-40">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {TIME_RANGE_OPTIONS.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button variant="outline" size="icon">
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon">
                        <Download className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Overview Stats */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {data.overview.map((stat, i) => (
                    <AnalyticsStatCard
                        key={stat.id}
                        stat={stat}
                        icon={
                            stat.id === 'views' ? <Eye className="h-5 w-5 text-primary" /> :
                                stat.id === 'followers' ? <Users className="h-5 w-5 text-primary" /> :
                                    stat.id === 'earnings' ? <DollarSign className="h-5 w-5 text-primary" /> :
                                        <TrendingUp className="h-5 w-5 text-primary" />
                        }
                        animationDelay={i * 0.1}
                    />
                ))}
            </div>

            <Tabs defaultValue="streams" className="space-y-6">
                <TabsList>
                    <TabsTrigger value="streams" className="gap-2">
                        <Radio className="h-4 w-4" />
                        Streams
                    </TabsTrigger>
                    <TabsTrigger value="consultations" className="gap-2">
                        <Video className="h-4 w-4" />
                        Consultations
                    </TabsTrigger>
                    <TabsTrigger value="audience" className="gap-2">
                        <Users className="h-4 w-4" />
                        Audience
                    </TabsTrigger>
                    <TabsTrigger value="earnings" className="gap-2">
                        <DollarSign className="h-4 w-4" />
                        Earnings
                    </TabsTrigger>
                </TabsList>

                {/* Streams Tab */}
                <TabsContent value="streams" className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <MetricCard title="Total Streams" value={data.streams.totalStreams} icon={<Radio className="h-4 w-4 text-muted-foreground" />} />
                        <MetricCard title="Hours Streamed" value={`${Math.floor(data.streams.totalMinutesStreamed / 60)}h`} icon={<Clock className="h-4 w-4 text-muted-foreground" />} />
                        <MetricCard title="Peak Viewers" value={formatAnalyticsNumber(data.streams.peakViewers, 'number')} icon={<Eye className="h-4 w-4 text-muted-foreground" />} />
                        <MetricCard title="New Followers" value={`+${data.streams.newFollowers}`} change={15.2} trend="up" icon={<Users className="h-4 w-4 text-muted-foreground" />} />
                    </div>

                    <div className="grid gap-6 lg:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Viewers Over Time</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="h-48">
                                    <SparklineChart data={data.streams.viewersByStream} height={192} />
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Top Streams</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {data.streams.topStreams.map((stream, i) => (
                                        <div key={stream.id} className="flex items-center gap-3">
                                            <span className={cn(
                                                "h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold",
                                                i === 0 ? "bg-amber-500/20 text-amber-500" :
                                                    i === 1 ? "bg-gray-500/20 text-gray-500" :
                                                        "bg-orange-500/20 text-orange-500"
                                            )}>
                                                {i + 1}
                                            </span>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium text-sm truncate">{stream.title}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {format(stream.date, 'MMM d')} • {stream.duration}min
                                                </p>
                                            </div>
                                            <Badge variant="secondary">
                                                <Eye className="h-3 w-3 mr-1" />
                                                {stream.viewers}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                {/* Consultations Tab */}
                <TabsContent value="consultations" className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <MetricCard title="Total Sessions" value={data.consultations.totalConsultations} icon={<Video className="h-4 w-4 text-muted-foreground" />} />
                        <MetricCard title="Hours Consulted" value={`${Math.floor(data.consultations.totalMinutes / 60)}h`} icon={<Clock className="h-4 w-4 text-muted-foreground" />} />
                        <MetricCard title="Average Rating" value={data.consultations.averageRating.toFixed(1)} icon={<Star className="h-4 w-4 text-amber-500" />} />
                        <MetricCard title="Credits Earned" value={formatAnalyticsNumber(data.consultations.creditsEarned, 'number')} icon={<Sparkles className="h-4 w-4 text-violet-500" />} />
                    </div>

                    <div className="grid gap-6 lg:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Rating Distribution</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {data.consultations.ratingDistribution.map(({ rating, count }) => (
                                        <div key={rating} className="flex items-center gap-3">
                                            <span className="w-12 flex items-center gap-1 text-sm">
                                                {rating} <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                                            </span>
                                            <div className="flex-1">
                                                <AnalyticsProgressBar
                                                    value={count}
                                                    max={Math.max(...data.consultations.ratingDistribution.map(r => r.count))}
                                                    color="#F59E0B"
                                                    showPercentage={false}
                                                />
                                            </div>
                                            <span className="text-sm text-muted-foreground w-8">{count}</span>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Top Clients</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {data.consultations.topClients.map((client) => (
                                        <div key={client.id} className="flex items-center gap-3">
                                            <Avatar className="h-8 w-8">
                                                <AvatarFallback className="text-xs">{client.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1">
                                                <p className="font-medium text-sm">{client.name}</p>
                                                <p className="text-xs text-muted-foreground">{client.sessions} sessions</p>
                                            </div>
                                            <Badge variant="secondary">{Math.floor(client.totalMinutes / 60)}h</Badge>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                {/* Audience Tab */}
                <TabsContent value="audience" className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-3">
                        <MetricCard
                            title="Total Followers"
                            value={formatAnalyticsNumber(data.audience.totalFollowers, 'number')}
                            change={data.audience.followerGrowth}
                            trend="up"
                            sparklineData={data.audience.followersByDay}
                            icon={<Users className="h-4 w-4 text-muted-foreground" />}
                        />
                        <MetricCard title="New Followers" value={`+${formatAnalyticsNumber(data.audience.newFollowers, 'number')}`} icon={<TrendingUp className="h-4 w-4 text-green-500" />} />
                        <MetricCard title="Growth Rate" value={`${data.audience.followerGrowth.toFixed(1)}%`} icon={<BarChart3 className="h-4 w-4 text-violet-500" />} />
                    </div>

                    <div className="grid gap-6 lg:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Globe className="h-5 w-5" />
                                    Top Locations
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {data.audience.topLocations.map((loc, i) => (
                                        <div key={loc.country} className="space-y-2">
                                            <div className="flex justify-between text-sm">
                                                <span>{loc.country}</span>
                                                <span className="text-muted-foreground">{loc.percentage}%</span>
                                            </div>
                                            <AnalyticsProgressBar
                                                value={loc.percentage}
                                                showPercentage={false}
                                                color={['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EC4899'][i]}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Device Breakdown</CardTitle>
                            </CardHeader>
                            <CardContent className="flex items-center justify-center">
                                <div className="flex items-center gap-8">
                                    <DonutChart
                                        data={data.audience.deviceBreakdown.map((d, i) => ({
                                            label: d.device,
                                            value: d.percentage,
                                            color: ['#8B5CF6', '#3B82F6', '#10B981'][i],
                                        }))}
                                        centerValue={`${data.audience.deviceBreakdown[0].percentage}%`}
                                        centerLabel="Desktop"
                                    />
                                    <div className="space-y-2">
                                        {data.audience.deviceBreakdown.map((d, i) => (
                                            <div key={d.device} className="flex items-center gap-2">
                                                <div
                                                    className="h-3 w-3 rounded-full"
                                                    style={{ backgroundColor: ['#8B5CF6', '#3B82F6', '#10B981'][i] }}
                                                />
                                                <span className="text-sm">{d.device}</span>
                                                <span className="text-sm text-muted-foreground ml-auto">{d.percentage}%</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                {/* Earnings Tab */}
                <TabsContent value="earnings" className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <MetricCard
                            title="Total Earnings"
                            value={formatAnalyticsNumber(data.earnings.totalEarnings, 'currency')}
                            sparklineData={data.earnings.earningsOverTime}
                            trend="up"
                            change={35.2}
                            icon={<DollarSign className="h-4 w-4 text-green-500" />}
                        />
                        <MetricCard title="Pending Payout" value={formatAnalyticsNumber(data.earnings.pendingPayout, 'currency')} icon={<Clock className="h-4 w-4 text-amber-500" />} />
                        <MetricCard title="Lifetime Earnings" value={formatAnalyticsNumber(data.earnings.lifetimeEarnings, 'currency')} icon={<TrendingUp className="h-4 w-4 text-violet-500" />} />
                        <MetricCard title="This Month" value={formatAnalyticsNumber(data.earnings.totalEarnings, 'currency')} icon={<Calendar className="h-4 w-4 text-muted-foreground" />} />
                    </div>

                    <div className="grid gap-6 lg:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Earnings Over Time</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="h-48">
                                    <SparklineChart data={data.earnings.earningsOverTime} height={192} color="#10B981" />
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Revenue by Source</CardTitle>
                            </CardHeader>
                            <CardContent className="flex items-center justify-center">
                                <div className="flex items-center gap-8">
                                    <DonutChart
                                        data={data.earnings.earningsBySource.map((s, i) => ({
                                            label: s.source,
                                            value: s.amount,
                                            color: ['#8B5CF6', '#F59E0B', '#10B981'][i],
                                        }))}
                                        centerValue={formatAnalyticsNumber(data.earnings.totalEarnings, 'currency')}
                                        centerLabel="Total"
                                    />
                                    <div className="space-y-3">
                                        {data.earnings.earningsBySource.map((s, i) => (
                                            <div key={s.source} className="flex items-center gap-2">
                                                <div
                                                    className="h-3 w-3 rounded-full"
                                                    style={{ backgroundColor: ['#8B5CF6', '#F59E0B', '#10B981'][i] }}
                                                />
                                                <span className="text-sm">{s.source}</span>
                                                <span className="text-sm font-medium ml-auto">{formatAnalyticsNumber(s.amount, 'currency')}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>
            </Tabs>
        </div >
    );
}
