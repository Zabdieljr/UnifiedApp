'use client';

import { useState, useEffect } from 'react';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getConsultantAnalyticsAction } from '@/app/actions/consultation-actions';
import { Loader2, DollarSign, Calendar, Star, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ConsultantReportsProps {
    userId: string;
}

export function ConsultantReports({ userId }: ConsultantReportsProps) {
    const { toast } = useToast();
    const [stats, setStats] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!userId) return;

        async function loadStats() {
            try {
                const data = await getConsultantAnalyticsAction(await getIdTokenOrThrow(), userId);
                setStats(data);
            } catch (error) {
                console.error(error);
                toast({ title: 'Error', description: 'Failed to load reports', variant: 'destructive' });
            } finally {
                setIsLoading(false);
            }
        }

        loadStats();
    }, [userId, toast]);

    if (isLoading) {
        return <div className="flex h-64 items-center justify-center"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
    }

    if (!stats) {
        return <div className="text-center py-8 text-muted-foreground">Unable to load statistics.</div>;
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">${stats.totalRevenue.toFixed(2)}</div>
                        <p className="text-xs text-muted-foreground">Lifetime earnings</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalSessions}</div>
                        <p className="text-xs text-muted-foreground">Completed consultations</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
                        <Star className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.averageRating}</div>
                        <p className="text-xs text-muted-foreground">Based on client feedback</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.upcomingCount}</div>
                        <p className="text-xs text-muted-foreground">Scheduled sessions</p>
                    </CardContent>
                </Card>
            </div>

            <Card className="col-span-4">
                <CardHeader>
                    <CardTitle>Earnings Overview</CardTitle>
                    <CardDescription>Estimated earnings per month (Mock Data)</CardDescription>
                </CardHeader>
                <CardContent className="pl-2">
                    <div className="flex h-[200px] items-end justify-between px-4">
                        {stats.monthlyEarnings.map((month: any, i: number) => (
                            <div key={i} className="flex flex-1 flex-col items-center gap-2 group">
                                <div
                                    className="w-full max-w-[40px] bg-primary/20 rounded-t-md hover:bg-primary/40 transition-all relative group-hover:shadow-md"
                                    style={{ height: `${(month.value / 600) * 100}%` }}
                                >
                                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                                        ${month.value}
                                    </div>
                                </div>
                                <span className="text-xs text-muted-foreground">{month.name}</span>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
