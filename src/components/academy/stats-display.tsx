'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    XPProgress,
    StreakBadge,
    AchievementBadge,
    LearningStats as LearningStatsType,
    ACHIEVEMENTS,
    LEVELS,
    getLevelFromXP,
    initializeLearningStats
} from './learning-stats';
import {
    Trophy,
    Clock,
    BookOpen,
    Target,
    Flame,
    TrendingUp,
    Calendar,
    Loader2
} from 'lucide-react';

interface StatsDisplayProps {
    userId: string;
}

export function StatsDisplay({ userId }: StatsDisplayProps) {
    const [stats, setStats] = useState<LearningStatsType | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadStats = async () => {
            const data = await initializeLearningStats(userId);
            setStats(data);
            setLoading(false);
        };
        loadStats();
    }, [userId]);

    if (loading) {
        return (
            <Card className="border-border/50">
                <CardContent className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </CardContent>
            </Card>
        );
    }

    if (!stats) return null;

    const level = getLevelFromXP(stats.totalXP);
    const allAchievementIds = Object.values(ACHIEVEMENTS).map(a => a.id);

    return (
        <Card className="border-border/50 overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-primary/10">
                <CardTitle className="flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-primary" />
                    Your Learning Journey
                </CardTitle>
            </CardHeader>

            <CardContent className="p-6">
                <Tabs defaultValue="overview" className="space-y-6">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="achievements">Achievements</TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-6">
                        {/* XP & Level Progress */}
                        <XPProgress stats={stats} />

                        {/* Quick Stats Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-muted/30 rounded-xl p-4 text-center">
                                <div className="flex justify-center mb-2">
                                    <Flame className="w-6 h-6 text-orange-500" />
                                </div>
                                <p className="text-2xl font-bold">{stats.currentStreak}</p>
                                <p className="text-xs text-muted-foreground">Day Streak</p>
                            </div>

                            <div className="bg-muted/30 rounded-xl p-4 text-center">
                                <div className="flex justify-center mb-2">
                                    <BookOpen className="w-6 h-6 text-blue-500" />
                                </div>
                                <p className="text-2xl font-bold">{stats.lessonsCompleted}</p>
                                <p className="text-xs text-muted-foreground">Lessons</p>
                            </div>

                            <div className="bg-muted/30 rounded-xl p-4 text-center">
                                <div className="flex justify-center mb-2">
                                    <Target className="w-6 h-6 text-green-500" />
                                </div>
                                <p className="text-2xl font-bold">{stats.coursesCompleted}</p>
                                <p className="text-xs text-muted-foreground">Courses</p>
                            </div>

                            <div className="bg-muted/30 rounded-xl p-4 text-center">
                                <div className="flex justify-center mb-2">
                                    <Clock className="w-6 h-6 text-purple-500" />
                                </div>
                                <p className="text-2xl font-bold">
                                    {Math.floor(stats.totalLearningTime / 60)}h
                                </p>
                                <p className="text-xs text-muted-foreground">Learning Time</p>
                            </div>
                        </div>

                        {/* Records */}
                        <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="w-4 h-4 text-primary" />
                                <span className="text-sm">Longest Streak</span>
                            </div>
                            <span className="font-bold">{stats.longestStreak} days</span>
                        </div>
                    </TabsContent>

                    <TabsContent value="achievements" className="space-y-4">
                        <div className="flex items-center justify-between">
                            <p className="text-sm text-muted-foreground">
                                {stats.achievements.length} / {allAchievementIds.length} unlocked
                            </p>
                        </div>

                        <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                            {allAchievementIds.map((id) => (
                                <motion.div
                                    key={id}
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: allAchievementIds.indexOf(id) * 0.05 }}
                                >
                                    <AchievementBadge
                                        achievementId={id}
                                        earned={stats.achievements.includes(id)}
                                        size="sm"
                                    />
                                </motion.div>
                            ))}
                        </div>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}
