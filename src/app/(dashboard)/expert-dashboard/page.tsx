'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase';
import { getExpertEarningsAction, getUserConsultationsAction } from '@/app/actions/consultation-actions';
import { Consultation } from '@/types/video-consultation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format, startOfMonth, subMonths } from 'date-fns';
import {
    TrendingUp,
    TrendingDown,
    DollarSign,
    Clock,
    Star,
    Video,
    Calendar,
    Users,
    ArrowUpRight,
    Settings,
    ChevronRight,
    Coins,
    BarChart3,
    Activity,
} from 'lucide-react';

interface EarningsData {
    totalEarnings: number;
    thisMonthEarnings: number;
    totalSessions: number;
    thisMonthSessions: number;
    avgRating: number;
}

export default function ExpertDashboardPage() {
    const { user } = useUser();
    const [isLoading, setIsLoading] = useState(true);
    const [earnings, setEarnings] = useState<EarningsData | null>(null);
    const [consultations, setConsultations] = useState<Consultation[]>([]);
    const [activeTab, setActiveTab] = useState('overview');

    useEffect(() => {
        async function load() {
            if (!user) return;

            try {
                const [earningsResult, consultationsResult] = await Promise.all([
                    getExpertEarningsAction(await user.getIdToken()),
                    getUserConsultationsAction(await user.getIdToken()),
                ]);

                setEarnings(earningsResult);
                setConsultations(consultationsResult.consultations || []);
            } catch (error) {
                console.error('Error loading dashboard:', error);
            } finally {
                setIsLoading(false);
            }
        }
        load();
    }, [user]);

    // Calculate stats
    const upcomingSessions = consultations.filter(c =>
        c.status === 'scheduled' || c.status === 'waiting'
    ).slice(0, 5);

    const recentSessions = consultations.filter(c =>
        c.status === 'completed'
    ).slice(0, 5);

    const totalHours = consultations
        .filter(c => c.status === 'completed' && c.actualDurationSeconds)
        .reduce((acc, c) => acc + (c.actualDurationSeconds || 0), 0) / 3600;

    // Unique clients
    const uniqueClients = new Set(consultations.map(c => c.clientId)).size;

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    if (isLoading) {
        return (
            <div className="space-y-6 p-6">
                <Skeleton className="h-10 w-64" />
                <div className="grid gap-4 md:grid-cols-4">
                    {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
                </div>
                <Skeleton className="h-96" />
            </div>
        );
    }

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Expert Dashboard</h1>
                    <p className="text-muted-foreground">Track your consultations and earnings</p>
                </div>
                <div className="flex items-center gap-3">
                    <Link href="/expert-availability">
                        <Button variant="outline" className="gap-2">
                            <Calendar className="h-4 w-4" />
                            Manage Availability
                        </Button>
                    </Link>
                    <Link href="/settings">
                        <Button variant="ghost" size="icon">
                            <Settings className="h-5 w-5" />
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Monthly Earnings */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0 }}
                >
                    <Card className="relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-violet-500/20 to-transparent rounded-bl-full" />
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                <Coins className="h-4 w-4 text-violet-500" />
                                This Month
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-violet-600">
                                {earnings?.thisMonthEarnings || 0}
                                <span className="text-sm font-normal text-muted-foreground ml-1">credits</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                {earnings?.thisMonthSessions || 0} sessions this month
                            </p>
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Total Earnings */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                <BarChart3 className="h-4 w-4 text-emerald-500" />
                                All-Time Earnings
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-emerald-600">
                                {earnings?.totalEarnings?.toLocaleString() || 0}
                                <span className="text-sm font-normal text-muted-foreground ml-1">credits</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                {earnings?.totalSessions || 0} total sessions
                            </p>
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Rating */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                <Star className="h-4 w-4 text-amber-500" />
                                Average Rating
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-baseline gap-2">
                                <span className="text-3xl font-bold text-amber-500">
                                    {earnings?.avgRating?.toFixed(1) || '5.0'}
                                </span>
                                <div className="flex items-center gap-0.5">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                        <Star
                                            key={i}
                                            className={cn(
                                                "h-3 w-3",
                                                i < Math.round(earnings?.avgRating || 5)
                                                    ? "text-amber-500 fill-amber-500"
                                                    : "text-muted-foreground/30"
                                            )}
                                        />
                                    ))}
                                </div>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Based on client reviews
                            </p>
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Hours & Clients */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                >
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                <Users className="h-4 w-4 text-blue-500" />
                                Clients & Hours
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-baseline gap-4">
                                <div>
                                    <span className="text-2xl font-bold text-blue-600">{uniqueClients}</span>
                                    <span className="text-xs text-muted-foreground ml-1">clients</span>
                                </div>
                                <div className="text-muted-foreground">•</div>
                                <div>
                                    <span className="text-2xl font-bold">{Math.round(totalHours)}</span>
                                    <span className="text-xs text-muted-foreground ml-1">hours</span>
                                </div>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Total consultation time
                            </p>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>

            {/* Main Content */}
            <div className="grid gap-6 lg:grid-cols-3">
                {/* Upcoming Sessions */}
                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                <Calendar className="h-5 w-5 text-violet-500" />
                                Upcoming Sessions
                            </CardTitle>
                            <CardDescription>Your next consultations</CardDescription>
                        </div>
                        <Link href="/video-consultations">
                            <Button variant="ghost" size="sm" className="gap-1">
                                View All
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </Link>
                    </CardHeader>
                    <CardContent>
                        {upcomingSessions.length > 0 ? (
                            <div className="space-y-3">
                                {upcomingSessions.map((session) => (
                                    <motion.div
                                        key={session.id}
                                        whileHover={{ x: 4 }}
                                        className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                <AvatarImage src={session.clientPhotoURL} />
                                                <AvatarFallback className="bg-violet-500/20 text-violet-600">
                                                    {getInitials(session.clientName)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="font-medium">{session.clientName || 'Client'}</p>
                                                <p className="text-sm text-muted-foreground">{session.topic}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-medium">
                                                {format(new Date(session.scheduledAt), 'MMM d, h:mm a')}
                                            </p>
                                            <Badge variant="secondary" className="text-xs">
                                                {session.duration || 30} min
                                            </Badge>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-muted-foreground">
                                <Calendar className="h-10 w-10 mx-auto mb-2 opacity-50" />
                                <p>No upcoming sessions</p>
                                <p className="text-sm">Sessions will appear here when booked</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Recent Activity */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Activity className="h-5 w-5 text-emerald-500" />
                            Recent Activity
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-64">
                            {recentSessions.length > 0 ? (
                                <div className="space-y-4">
                                    {recentSessions.map((session) => (
                                        <div key={session.id} className="flex items-start gap-3">
                                            <div className="h-8 w-8 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                                                <Video className="h-4 w-4 text-green-500" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium truncate">
                                                    Session with {session.clientName}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {format(new Date(session.scheduledAt), 'MMM d, yyyy')}
                                                </p>
                                                {session.clientRating && (
                                                    <div className="flex items-center gap-1 mt-1">
                                                        {Array.from({ length: 5 }).map((_, i) => (
                                                            <Star
                                                                key={i}
                                                                className={cn(
                                                                    "h-3 w-3",
                                                                    i < session.clientRating!
                                                                        ? "text-amber-500 fill-amber-500"
                                                                        : "text-muted-foreground/30"
                                                                )}
                                                            />
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                            {session.creditsCost && (
                                                <Badge variant="outline" className="text-xs text-violet-600">
                                                    +{session.creditsCost}
                                                </Badge>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground">
                                    <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                    <p className="text-sm">No recent activity</p>
                                </div>
                            )}
                        </ScrollArea>
                    </CardContent>
                </Card>
            </div>

            {/* Quick Actions */}
            <Card>
                <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Quick actions:</span>
                        <div className="flex items-center gap-3">
                            <Link href="/expert-availability">
                                <Button variant="outline" size="sm" className="gap-2">
                                    <Calendar className="h-4 w-4" />
                                    Set Availability
                                </Button>
                            </Link>
                            <Link href="/video-consultations">
                                <Button variant="outline" size="sm" className="gap-2">
                                    <Video className="h-4 w-4" />
                                    View Sessions
                                </Button>
                            </Link>
                            <Link href="/my-credits">
                                <Button variant="outline" size="sm" className="gap-2">
                                    <Coins className="h-4 w-4" />
                                    Earnings History
                                </Button>
                            </Link>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
