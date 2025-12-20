'use client';

import { Achievement, ACHIEVEMENTS, getRarityColor } from '@/types/credits';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    Trophy,
    Lock,
    Coins,
    Sparkles,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface AchievementsDisplayProps {
    unlockedAchievements: Achievement[];
    inProgressAchievements?: Achievement[];
    showAll?: boolean;
}

// Single achievement badge
function AchievementBadge({
    achievement,
    isUnlocked,
    animationDelay = 0,
}: {
    achievement: Achievement;
    isUnlocked: boolean;
    animationDelay?: number;
}) {
    const rarityColor = getRarityColor(achievement.rarity);

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: animationDelay }}
                        whileHover={{ scale: 1.05 }}
                        className={cn(
                            "relative flex flex-col items-center p-4 rounded-xl transition-all cursor-pointer",
                            isUnlocked
                                ? "bg-gradient-to-br from-amber-500/10 via-yellow-500/10 to-orange-500/10 border border-amber-500/30"
                                : "bg-muted/50 border border-muted opacity-50"
                        )}
                    >
                        {/* Glow effect for unlocked */}
                        {isUnlocked && (
                            <motion.div
                                className="absolute inset-0 rounded-xl"
                                style={{ boxShadow: `0 0 20px ${rarityColor}30` }}
                                animate={{ opacity: [0.5, 1, 0.5] }}
                                transition={{ duration: 2, repeat: Infinity }}
                            />
                        )}

                        {/* Icon */}
                        <div className="relative">
                            <span className={cn("text-3xl", !isUnlocked && "grayscale")}>
                                {achievement.icon}
                            </span>
                            {!isUnlocked && (
                                <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-muted flex items-center justify-center">
                                    <Lock className="h-3 w-3 text-muted-foreground" />
                                </div>
                            )}
                        </div>

                        {/* Title */}
                        <p className={cn(
                            "text-sm font-medium text-center mt-2",
                            !isUnlocked && "text-muted-foreground"
                        )}>
                            {achievement.name}
                        </p>

                        {/* Rarity badge */}
                        <Badge
                            variant="outline"
                            className="mt-2 text-[10px] capitalize"
                            style={{ borderColor: rarityColor, color: rarityColor }}
                        >
                            {achievement.rarity}
                        </Badge>

                        {/* Progress bar for in-progress */}
                        {achievement.progress !== undefined && achievement.progress < 100 && (
                            <div className="w-full mt-2">
                                <Progress value={achievement.progress} className="h-1" />
                                <p className="text-[10px] text-muted-foreground text-center mt-1">
                                    {achievement.progress}%
                                </p>
                            </div>
                        )}
                    </motion.div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-[200px]">
                    <p className="font-medium">{achievement.name}</p>
                    <p className="text-sm text-muted-foreground">{achievement.description}</p>
                    {achievement.creditsReward && (
                        <p className="text-sm text-green-500 flex items-center gap-1 mt-1">
                            <Coins className="h-3 w-3" />
                            +{achievement.creditsReward} credits reward
                        </p>
                    )}
                    {isUnlocked && achievement.unlockedAt && (
                        <p className="text-xs text-muted-foreground mt-1">
                            Unlocked {new Date(achievement.unlockedAt).toLocaleDateString()}
                        </p>
                    )}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

export function AchievementsDisplay({
    unlockedAchievements,
    inProgressAchievements = [],
    showAll = false,
}: AchievementsDisplayProps) {
    const allAchievements = showAll ? ACHIEVEMENTS : [];
    const unlockedIds = new Set(unlockedAchievements.map(a => a.id));

    return (
        <Card>
            <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <Trophy className="h-5 w-5 text-amber-500" />
                    Achievements
                    <Badge variant="secondary" className="ml-auto">
                        {unlockedAchievements.length}/{ACHIEVEMENTS.length}
                    </Badge>
                </CardTitle>
            </CardHeader>
            <CardContent>
                {/* Recently unlocked */}
                {unlockedAchievements.length > 0 && (
                    <div className="mb-6">
                        <h4 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                            <Sparkles className="h-4 w-4" />
                            Unlocked
                        </h4>
                        <ScrollArea className="-mx-2 px-2">
                            <div className="flex gap-3 pb-2">
                                {unlockedAchievements.map((achievement, i) => (
                                    <AchievementBadge
                                        key={achievement.id}
                                        achievement={achievement}
                                        isUnlocked
                                        animationDelay={i * 0.1}
                                    />
                                ))}
                            </div>
                            <ScrollBar orientation="horizontal" />
                        </ScrollArea>
                    </div>
                )}

                {/* In progress */}
                {inProgressAchievements.length > 0 && (
                    <div className="mb-6">
                        <h4 className="text-sm font-medium text-muted-foreground mb-3">
                            In Progress
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {inProgressAchievements.map((achievement, i) => (
                                <AchievementBadge
                                    key={achievement.id}
                                    achievement={achievement}
                                    isUnlocked={false}
                                    animationDelay={i * 0.1}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {/* All achievements */}
                {showAll && (
                    <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-3">
                            All Achievements
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                            {allAchievements.map((achievement, i) => (
                                <AchievementBadge
                                    key={achievement.id}
                                    achievement={{
                                        ...achievement,
                                        unlockedAt: unlockedAchievements.find(a => a.id === achievement.id)?.unlockedAt,
                                    }}
                                    isUnlocked={unlockedIds.has(achievement.id)}
                                    animationDelay={i * 0.05}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {unlockedAchievements.length === 0 && !showAll && (
                    <div className="text-center py-8">
                        <Trophy className="h-12 w-12 mx-auto mb-3 text-muted-foreground/50" />
                        <p className="text-muted-foreground">Start earning achievements!</p>
                        <p className="text-sm text-muted-foreground">
                            Book your first consultation to unlock badges
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// Mini achievements for profile/header
export function AchievementsMini({
    achievements,
    maxDisplay = 5,
}: {
    achievements: Achievement[];
    maxDisplay?: number;
}) {
    const displayedAchievements = achievements.slice(0, maxDisplay);
    const remaining = achievements.length - maxDisplay;

    return (
        <div className="flex items-center gap-1">
            {displayedAchievements.map((achievement) => (
                <TooltipProvider key={achievement.id}>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <motion.div
                                whileHover={{ scale: 1.2 }}
                                className="text-lg cursor-pointer"
                            >
                                {achievement.icon}
                            </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p className="font-medium">{achievement.name}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            ))}
            {remaining > 0 && (
                <span className="text-xs text-muted-foreground ml-1">+{remaining}</span>
            )}
        </div>
    );
}
