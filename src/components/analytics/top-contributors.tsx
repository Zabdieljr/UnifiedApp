'use client';

import { TopContributor, ANALYTICS_COLORS } from '@/types/analytics';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    Crown,
    Medal,
    Trophy,
    Flame,
    MessageSquare,
    Heart,
    Users,
    ChevronRight,
    Sparkles
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { encodeUserId } from '@/lib/user-id-encoder';

interface TopContributorsProps {
    contributors: TopContributor[];
    maxDisplay?: number;
    className?: string;
    showViewAll?: boolean;
}

// Rank icons and colors
const RANK_CONFIG = {
    1: { icon: Crown, color: '#FFD700', bg: 'from-amber-400 to-yellow-500', label: 'Champion' },
    2: { icon: Medal, color: '#C0C0C0', bg: 'from-gray-300 to-gray-400', label: 'Runner-up' },
    3: { icon: Trophy, color: '#CD7F32', bg: 'from-orange-400 to-amber-600', label: 'Bronze' },
};

// Contributor card component
function ContributorCard({
    contributor,
    index,
}: {
    contributor: TopContributor;
    index: number;
}) {
    const isTopThree = contributor.rank <= 3;
    const rankConfig = RANK_CONFIG[contributor.rank as keyof typeof RANK_CONFIG];
    const RankIcon = rankConfig?.icon;

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1, duration: 0.4 }}
        >
            <Link
                href={`/profile/${encodeUserId(contributor.userId)}`}
                className="block"
            >
                <div className={cn(
                    "flex items-center gap-4 p-4 rounded-xl transition-all duration-300",
                    "hover:bg-muted/50 hover:shadow-lg group cursor-pointer",
                    isTopThree && "bg-gradient-to-r from-amber-500/5 to-transparent border border-amber-500/10"
                )}>
                    {/* Rank indicator */}
                    <div className={cn(
                        "flex items-center justify-center w-10 h-10 rounded-xl font-bold text-lg",
                        isTopThree
                            ? `bg-gradient-to-br ${rankConfig?.bg} text-white shadow-lg`
                            : "bg-muted text-muted-foreground"
                    )}>
                        {isTopThree && RankIcon ? (
                            <RankIcon className="h-5 w-5" />
                        ) : (
                            contributor.rank
                        )}
                    </div>

                    {/* Avatar */}
                    <div className="relative">
                        <Avatar className={cn(
                            "h-12 w-12 ring-2 transition-all",
                            isTopThree
                                ? "ring-amber-500/50 group-hover:ring-amber-500"
                                : "ring-border group-hover:ring-primary"
                        )}>
                            <AvatarImage src={contributor.photoURL} />
                            <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                {getInitials(contributor.displayName)}
                            </AvatarFallback>
                        </Avatar>

                        {/* Streak badge */}
                        {contributor.streak >= 7 && (
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.3 + index * 0.1 }}
                                className="absolute -bottom-1 -right-1 bg-orange-500 text-white rounded-full p-1"
                            >
                                <Flame className="h-3 w-3" />
                            </motion.div>
                        )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold truncate">{contributor.displayName}</span>
                            {contributor.badges.length > 0 && (
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger>
                                            <Sparkles className="h-4 w-4 text-amber-500" />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            {contributor.badges.length} achievements
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            )}
                        </div>
                        <Badge variant="secondary" className="text-xs mt-1">
                            {contributor.role}
                        </Badge>
                    </div>

                    {/* Stats */}
                    <div className="hidden sm:flex items-center gap-4 text-sm text-muted-foreground">
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger className="flex items-center gap-1">
                                    <MessageSquare className="h-4 w-4" />
                                    <span>{contributor.postsCount + contributor.commentsCount}</span>
                                </TooltipTrigger>
                                <TooltipContent>
                                    {contributor.postsCount} posts, {contributor.commentsCount} comments
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>

                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger className="flex items-center gap-1">
                                    <Heart className="h-4 w-4" />
                                    <span>{contributor.helpfulAnswers}</span>
                                </TooltipTrigger>
                                <TooltipContent>Helpful answers</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>

                        {contributor.streak >= 3 && (
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger className="flex items-center gap-1 text-orange-500">
                                        <Flame className="h-4 w-4" />
                                        <span>{contributor.streak}</span>
                                    </TooltipTrigger>
                                    <TooltipContent>{contributor.streak} day streak!</TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        )}
                    </div>

                    {/* Score */}
                    <div className={cn(
                        "text-right",
                        isTopThree && "text-amber-600 dark:text-amber-400"
                    )}>
                        <div className="font-bold text-lg">{contributor.score.toLocaleString()}</div>
                        <div className="text-xs text-muted-foreground">points</div>
                    </div>

                    <ChevronRight className="h-5 w-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
            </Link>
        </motion.div>
    );
}

export function TopContributors({
    contributors,
    maxDisplay = 10,
    className,
    showViewAll = true,
}: TopContributorsProps) {
    const displayedContributors = contributors.slice(0, maxDisplay);

    return (
        <Card className={cn("", className)}>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
                                <Trophy className="h-4 w-4 text-white" />
                            </div>
                            Top Contributors
                        </CardTitle>
                        <CardDescription>
                            Community leaders making an impact
                        </CardDescription>
                    </div>

                    {showViewAll && contributors.length > maxDisplay && (
                        <Button variant="ghost" size="sm" asChild>
                            <Link href="/analytics/members">
                                View All
                                <ChevronRight className="h-4 w-4 ml-1" />
                            </Link>
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent className="space-y-2">
                {displayedContributors.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                        <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>No contributor data yet</p>
                    </div>
                ) : (
                    displayedContributors.map((contributor, index) => (
                        <ContributorCard
                            key={contributor.userId}
                            contributor={contributor}
                            index={index}
                        />
                    ))
                )}
            </CardContent>
        </Card>
    );
}

// Helper function to generate mock contributors for testing
export function generateMockContributors(): TopContributor[] {
    const names = [
        'Sarah Chen', 'Marcus Johnson', 'Emily Rodriguez', 'Alex Kim',
        'Jordan Taylor', 'Casey Morgan', 'Riley Cooper', 'Quinn Adams',
        'Morgan Lee', 'Taylor Smith'
    ];
    const roles = ['Admin', 'Moderator', 'Expert', 'Member'];

    return names.map((name, index) => ({
        rank: index + 1,
        userId: `user-${index + 1}`,
        displayName: name,
        photoURL: undefined,
        role: roles[Math.min(index, roles.length - 1)],
        score: Math.round(5000 - (index * 450) + Math.random() * 100),
        postsCount: Math.round(50 - index * 4 + Math.random() * 10),
        commentsCount: Math.round(120 - index * 10 + Math.random() * 20),
        helpfulAnswers: Math.round(30 - index * 2 + Math.random() * 5),
        streak: Math.max(0, Math.round(21 - index * 2 + Math.random() * 3)),
        badges: Array.from({ length: Math.max(0, 5 - index) }, (_, i) => ({
            id: `badge-${i}`,
            name: ['Expert', 'Helper', 'Active', 'Founder', 'Pioneer'][i],
            icon: '🏆',
            color: ANALYTICS_COLORS.primary,
            earnedAt: new Date(),
        })),
    }));
}
