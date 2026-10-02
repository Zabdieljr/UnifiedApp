'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { MemberProfile } from '@/types/member-directory';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    Crown,
    Trophy,
    Star,
    Flame,
    MessageCircle,
    UserPlus,
    ChevronRight,
    Sparkles,
    TrendingUp
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { encodeUserId } from '@/lib/user-id-encoder';

interface MemberSpotlightProps {
    members: MemberProfile[];
    onFollow?: (memberId: string) => void;
    onMessage?: (memberId: string) => void;
    className?: string;
}

// Select spotlight member based on engagement metrics
function selectSpotlightMember(members: MemberProfile[]): MemberProfile | null {
    if (members.length === 0) return null;

    // Score members based on engagement (in real app, would use actual metrics)
    const scored = members.map(member => {
        let score = 0;
        score += (member.followersCount || 0) * 2;
        score += (member.postsCount || 0) * 3;
        score += member.isVerified ? 50 : 0;
        score += member.bio ? 20 : 0;
        score += member.isOnline ? 10 : 0;
        return { member, score };
    });

    // Get top member
    scored.sort((a, b) => b.score - a.score);
    return scored[0]?.member || null;
}

// Animated crown/trophy decoration
function SpotlightBadge() {
    return (
        <motion.div
            className="absolute -top-3 -right-3 z-10"
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 10 }}
        >
            <div className="relative">
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
                    <Crown className="h-6 w-6 text-white" />
                </div>
                {/* Animated glow */}
                <motion.div
                    className="absolute inset-0 rounded-full bg-amber-400/50 blur-md"
                    animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0.8, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity }}
                />
            </div>
        </motion.div>
    );
}

// Achievement badges
function AchievementBadges({ member }: { member: MemberProfile }) {
    const t = useTranslations('members.card');
    const badges = [];

    if ((member.followersCount || 0) > 50) {
        badges.push({ icon: Star, label: t('popular'), color: 'from-blue-400 to-cyan-500' });
    }
    if ((member.postsCount || 0) > 20) {
        badges.push({ icon: Flame, label: t('activeCreator'), color: 'from-orange-400 to-red-500' });
    }
    if (member.isVerified) {
        badges.push({ icon: Trophy, label: t('verifiedBadge'), color: 'from-purple-400 to-pink-500' });
    }

    if (badges.length === 0) return null;

    return (
        <div className="flex gap-2 mt-3">
            <TooltipProvider>
                {badges.map((badge, i) => (
                    <Tooltip key={i}>
                        <TooltipTrigger>
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.5 + i * 0.1 }}
                                className={cn(
                                    "h-8 w-8 rounded-full flex items-center justify-center",
                                    "bg-gradient-to-br shadow-lg",
                                    badge.color
                                )}
                            >
                                <badge.icon className="h-4 w-4 text-white" />
                            </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>{badge.label}</TooltipContent>
                    </Tooltip>
                ))}
            </TooltipProvider>
        </div>
    );
}

export function MemberSpotlight({
    members,
    onFollow,
    onMessage,
    className,
}: MemberSpotlightProps) {
    const t = useTranslations('members.card');
    const [spotlightMember, setSpotlightMember] = useState<MemberProfile | null>(null);
    const [isFollowing, setIsFollowing] = useState(false);

    useEffect(() => {
        const member = selectSpotlightMember(members);
        setSpotlightMember(member);
    }, [members]);

    if (!spotlightMember) return null;

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const handleFollow = () => {
        setIsFollowing(true);
        onFollow?.(spotlightMember.uid);
    };

    return (
        <Card className={cn(
            "relative overflow-hidden",
            "bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-yellow-500/10",
            "border-2 border-amber-500/20",
            className
        )}>
            {/* Animated background pattern */}
            <div className="absolute inset-0 opacity-30">
                <motion.div
                    className="absolute top-0 right-0 w-64 h-64 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 blur-3xl"
                    animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
                    transition={{ duration: 4, repeat: Infinity }}
                />
            </div>

            <CardContent className="relative p-6">
                {/* Header */}
                <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="h-5 w-5 text-amber-500" />
                    <h3 className="font-semibold text-amber-700 dark:text-amber-400">
                        {t('memberOfWeek')}
                    </h3>
                    <Badge variant="secondary" className="bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/30 ml-auto">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        {t('trending')}
                    </Badge>
                </div>

                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                    {/* Large avatar with spotlight badge */}
                    <div className="relative">
                        <SpotlightBadge />
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ type: 'spring', stiffness: 100 }}
                        >
                            <Avatar className="h-24 w-24 ring-4 ring-amber-500/30 shadow-xl">
                                <AvatarImage src={spotlightMember.photoURL} className="object-cover" />
                                <AvatarFallback className="text-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
                                    {getInitials(spotlightMember.displayName)}
                                </AvatarFallback>
                            </Avatar>
                        </motion.div>
                        {spotlightMember.isOnline && (
                            <motion.span
                                className="absolute bottom-1 right-1 h-5 w-5 rounded-full bg-green-500 border-3 border-background"
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ duration: 2, repeat: Infinity }}
                            />
                        )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 text-center sm:text-left">
                        <Link
                            href={`/profile/${encodeUserId(spotlightMember.uid)}`}
                            className="text-xl font-bold hover:text-primary transition-colors"
                        >
                            {spotlightMember.displayName}
                        </Link>
                        <p className="text-muted-foreground">{spotlightMember.role}</p>

                        {spotlightMember.bio && (
                            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                                "{spotlightMember.bio}"
                            </p>
                        )}

                        <AchievementBadges member={spotlightMember} />

                        {/* Stats */}
                        <div className="flex justify-center sm:justify-start gap-6 mt-4 text-sm">
                            <div className="text-center">
                                <p className="font-bold text-lg">{spotlightMember.followersCount || 0}</p>
                                <p className="text-muted-foreground text-xs">{t('followers')}</p>
                            </div>
                            <div className="text-center">
                                <p className="font-bold text-lg">{spotlightMember.postsCount || 0}</p>
                                <p className="text-muted-foreground text-xs">{t('posts')}</p>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex justify-center sm:justify-start gap-2 mt-4">
                            <Button
                                onClick={handleFollow}
                                disabled={isFollowing}
                                className={cn(
                                    "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600",
                                    isFollowing && "from-green-500 to-emerald-500"
                                )}
                            >
                                {isFollowing ? (
                                    <>
                                        <Star className="h-4 w-4 mr-2 fill-current" />
                                        {t('following')}
                                    </>
                                ) : (
                                    <>
                                        <UserPlus className="h-4 w-4 mr-2" />
                                        {t('follow')}
                                    </>
                                )}
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => onMessage?.(spotlightMember.uid)}
                            >
                                <MessageCircle className="h-4 w-4 mr-2" />
                                {t('sayHi')}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* View profile CTA */}
                <div className="mt-6 pt-4 border-t border-amber-500/20">
                    <Link
                        href={`/profile/${encodeUserId(spotlightMember.uid)}`}
                        className="flex items-center justify-center gap-2 text-sm text-amber-700 dark:text-amber-400 hover:underline"
                    >
                        {t('viewProfile')}
                        <ChevronRight className="h-4 w-4" />
                    </Link>
                </div>
            </CardContent>
        </Card>
    );
}
