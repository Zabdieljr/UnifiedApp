'use client';

import { ConsultationStats } from '@/types/credits';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    Video,
    Clock,
    Star,
    TrendingUp,
    Flame,
    Target,
    Calendar,
    Users,
    Award,
    Zap,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface ConsultationTrackerProps {
    stats: ConsultationStats;
    monthlyGoal?: number;
}

// Animated stat card
function StatCard({
    label,
    value,
    icon: Icon,
    color,
    subtext,
    trend,
    animationDelay = 0,
}: {
    label: string;
    value: string | number;
    icon: React.ElementType;
    color: string;
    subtext?: string;
    trend?: number;
    animationDelay?: number;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: animationDelay }}
        >
            <Card className="overflow-hidden">
                <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                        <div
                            className="h-10 w-10 rounded-lg flex items-center justify-center"
                            style={{ backgroundColor: `${color}20` }}
                        >
                            <Icon className="h-5 w-5" style={{ color }} />
                        </div>
                        {trend !== undefined && (
                            <Badge
                                variant="secondary"
                                className={cn(
                                    "text-xs",
                                    trend > 0 ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"
                                )}
                            >
                                {trend > 0 ? '+' : ''}{trend}%
                            </Badge>
                        )}
                    </div>
                    <div className="mt-3">
                        <p className="text-2xl font-bold">{value}</p>
                        <p className="text-sm text-muted-foreground">{label}</p>
                        {subtext && (
                            <p className="text-xs text-muted-foreground mt-1">{subtext}</p>
                        )}
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}

// Streak display
function StreakDisplay({ streak }: { streak: number }) {
    const milestones = [7, 14, 30, 60, 100];
    const nextMilestone = milestones.find(m => m > streak) || milestones[milestones.length - 1];
    const progress = (streak / nextMilestone) * 100;

    return (
        <Card className="bg-gradient-to-br from-orange-500/10 via-red-500/10 to-rose-500/10 border-orange-500/20 overflow-hidden">
            <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <motion.div
                            animate={{ scale: [1, 1.1, 1] }}
                            transition={{ duration: 1, repeat: Infinity }}
                            className="h-12 w-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center"
                        >
                            <Flame className="h-6 w-6 text-white" />
                        </motion.div>
                        <div>
                            <h4 className="font-semibold">Consultation Streak</h4>
                            <p className="text-sm text-muted-foreground">Keep the momentum going!</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-3xl font-bold text-orange-500">{streak}</p>
                        <p className="text-xs text-muted-foreground">days</p>
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Next milestone</span>
                        <span className="font-medium">{nextMilestone} days</span>
                    </div>
                    <Progress value={progress} className="h-2 bg-orange-500/20" />
                    <div className="flex justify-between">
                        {milestones.slice(0, 4).map((m) => (
                            <div
                                key={m}
                                className={cn(
                                    "text-xs",
                                    streak >= m ? "text-orange-500 font-medium" : "text-muted-foreground"
                                )}
                            >
                                {m}d {streak >= m && '🔥'}
                            </div>
                        ))}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// Monthly goal tracker
function MonthlyGoalTracker({
    completed,
    goal,
}: {
    completed: number;
    goal: number;
}) {
    const progress = Math.min((completed / goal) * 100, 100);
    const isComplete = completed >= goal;

    return (
        <Card className={cn(
            "overflow-hidden",
            isComplete && "bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20"
        )}>
            <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className={cn(
                            "h-12 w-12 rounded-xl flex items-center justify-center",
                            isComplete
                                ? "bg-gradient-to-br from-green-500 to-emerald-500"
                                : "bg-primary/10"
                        )}>
                            <Target className={cn(
                                "h-6 w-6",
                                isComplete ? "text-white" : "text-primary"
                            )} />
                        </div>
                        <div>
                            <h4 className="font-semibold">Monthly Goal</h4>
                            <p className="text-sm text-muted-foreground">
                                {isComplete ? 'Goal achieved! 🎉' : `${goal - completed} more to go`}
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-3xl font-bold">
                            {completed}<span className="text-lg text-muted-foreground">/{goal}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">consultations</p>
                    </div>
                </div>

                <Progress
                    value={progress}
                    className={cn(
                        "h-3",
                        isComplete && "[&>div]:bg-gradient-to-r [&>div]:from-green-500 [&>div]:to-emerald-500"
                    )}
                />
            </CardContent>
        </Card>
    );
}

// Top consultants display
function TopConsultants({ consultantIds }: { consultantIds: string[] }) {
    // In real app, would fetch consultant data
    const consultants = consultantIds.slice(0, 3).map((id, i) => ({
        id,
        name: ['Dr. Sarah Chen', 'Marcus Johnson', 'Emily Rodriguez'][i],
        sessions: [12, 8, 5][i],
    }));

    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    Your Top Consultants
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    {consultants.map((consultant, i) => (
                        <motion.div
                            key={consultant.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="flex items-center gap-3"
                        >
                            <div className={cn(
                                "h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold",
                                i === 0 ? "bg-amber-500/20 text-amber-500" :
                                    i === 1 ? "bg-gray-500/20 text-gray-500" :
                                        "bg-orange-500/20 text-orange-500"
                            )}>
                                {i + 1}
                            </div>
                            <Avatar className="h-8 w-8">
                                <AvatarFallback className="text-xs">
                                    {consultant.name.split(' ').map(n => n[0]).join('')}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{consultant.name}</p>
                            </div>
                            <Badge variant="secondary" className="text-xs">
                                {consultant.sessions} sessions
                            </Badge>
                        </motion.div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

export function ConsultationTracker({
    stats,
    monthlyGoal = 10,
}: ConsultationTrackerProps) {
    const hours = Math.floor(stats.totalMinutes / 60);
    const minutes = stats.totalMinutes % 60;

    return (
        <div className="space-y-6">
            {/* Main stats grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    label="Total Consultations"
                    value={stats.totalConsultations}
                    icon={Video}
                    color="#8B5CF6"
                    trend={12}
                    animationDelay={0}
                />
                <StatCard
                    label="Time in Calls"
                    value={`${hours}h ${minutes}m`}
                    icon={Clock}
                    color="#3B82F6"
                    animationDelay={0.1}
                />
                <StatCard
                    label="Average Rating"
                    value={stats.averageRating.toFixed(1)}
                    icon={Star}
                    color="#F59E0B"
                    subtext="You're a great client!"
                    animationDelay={0.2}
                />
                <StatCard
                    label="This Month"
                    value={stats.thisMonthConsultations}
                    icon={Calendar}
                    color="#10B981"
                    animationDelay={0.3}
                />
            </div>

            {/* Streak and Goal */}
            <div className="grid gap-4 md:grid-cols-2">
                <StreakDisplay streak={stats.streak} />
                <MonthlyGoalTracker
                    completed={stats.thisMonthConsultations}
                    goal={monthlyGoal}
                />
            </div>

            {/* Top consultants */}
            {stats.topConsultants.length > 0 && (
                <TopConsultants consultantIds={stats.topConsultants} />
            )}
        </div>
    );
}
