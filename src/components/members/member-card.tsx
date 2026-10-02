'use client';

import { MemberProfile, MemberCardVariant, BADGE_PRESETS } from '@/types/member-directory';
import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    MapPin,
    Globe,
    MessageCircle,
    UserPlus,
    UserMinus,
    CheckCircle2,
    Clock
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { useUser } from '@/firebase';
import { encodeUserId } from '@/lib/user-id-encoder';

interface MemberCardProps {
    member: MemberProfile;
    variant?: MemberCardVariant;
    onFollow?: (memberId: string) => void;
    onMessage?: (memberId: string) => void;
    isFollowing?: boolean;
}

export function MemberCard({
    member,
    variant = 'default',
    onFollow,
    onMessage,
    isFollowing = false
}: MemberCardProps) {
    const t = useTranslations('members.card');
    const { user } = useUser();
    const isOwnProfile = user?.uid === member.uid;
    const encodedId = encodeUserId(member.uid);

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    const getRoleBadgeVariant = (role: string) => {
        switch (role.toLowerCase()) {
            case 'admin':
                return 'default';
            case 'moderator':
                return 'secondary';
            case 'advisor':
                return 'outline';
            default:
                return 'outline';
        }
    };

    const formatLastActive = () => {
        if (!member.lastActive) return null;
        const seconds = member.lastActive.seconds || 0;
        if (seconds === 0) return null;
        return formatDistanceToNow(new Date(seconds * 1000), { addSuffix: true });
    };

    if (variant === 'compact') {
        return (
            <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                <div className="relative">
                    <Avatar className="h-10 w-10">
                        <AvatarImage src={member.photoURL} alt={member.displayName} />
                        <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                            {getInitials(member.displayName)}
                        </AvatarFallback>
                    </Avatar>
                    {member.isOnline && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-500 border-2 border-background" />
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <Link
                        href={`/profile/${encodedId}`}
                        className="font-medium hover:underline truncate block"
                    >
                        {member.displayName}
                        {member.isVerified && (
                            <CheckCircle2 className="inline-block ml-1 h-3.5 w-3.5 text-blue-500" />
                        )}
                    </Link>
                    <p className="text-xs text-muted-foreground truncate">
                        {member.isAgent ? t('aiAgent') : member.role}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <Card className="group overflow-hidden hover:shadow-lg transition-all duration-300 hover:border-primary/30">
            {/* Gradient header */}
            <div className="h-16 bg-gradient-to-r from-violet-500/20 via-purple-500/20 to-indigo-500/20" />

            <CardContent className="pt-0 -mt-8">
                {/* Avatar */}
                <div className="flex justify-center mb-3">
                    <div className="relative">
                        <Avatar className="h-16 w-16 border-4 border-background shadow-lg">
                            <AvatarImage src={member.photoURL} alt={member.displayName} />
                            <AvatarFallback className="text-lg bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                {getInitials(member.displayName)}
                            </AvatarFallback>
                        </Avatar>
                        {member.isOnline && (
                            <span className="absolute bottom-0 right-0 h-4 w-4 rounded-full bg-green-500 border-2 border-background" />
                        )}
                    </div>
                </div>

                {/* Name & verified */}
                <div className="text-center mb-2">
                    <Link
                        href={`/profile/${encodedId}`}
                        className="font-semibold text-lg hover:text-primary transition-colors inline-flex items-center gap-1"
                    >
                        {member.displayName}
                        {member.isVerified && (
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger>
                                        <CheckCircle2 className="h-4 w-4 text-blue-500" />
                                    </TooltipTrigger>
                                    <TooltipContent>{t('verified')}</TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        )}
                    </Link>
                    <div className="flex items-center justify-center gap-2 mt-1">
                        <Badge variant={getRoleBadgeVariant(member.role)} className="text-xs">
                            {member.isAgent ? t('aiAgent') : member.role}
                        </Badge>
                        {member.isOnline ? (
                            <span className="text-xs text-green-500 font-medium">{t('online')}</span>
                        ) : formatLastActive() && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatLastActive()}
                            </span>
                        )}
                    </div>
                </div>

                {/* Bio */}
                {member.bio && (
                    <p className="text-sm text-muted-foreground text-center line-clamp-2 mb-3">
                        {member.bio}
                    </p>
                )}

                {/* Location & website */}
                {(member.location || member.website) && (
                    <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground mb-3">
                        {member.location && (
                            <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {member.location}
                            </span>
                        )}
                        {member.website && (
                            <a
                                href={member.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 hover:text-primary"
                            >
                                <Globe className="h-3 w-3" />
                                {t('website')}
                            </a>
                        )}
                    </div>
                )}

                {/* Expertise badges */}
                {member.expertise && member.expertise.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1 mb-3">
                        {member.expertise.slice(0, 3).map((exp) => (
                            <Badge key={exp} variant="secondary" className="text-xs">
                                {exp}
                            </Badge>
                        ))}
                        {member.expertise.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                                +{member.expertise.length - 3}
                            </Badge>
                        )}
                    </div>
                )}

                {/* Member badges */}
                {member.badges && member.badges.length > 0 && (
                    <div className="flex justify-center gap-1 mb-4">
                        <TooltipProvider>
                            {member.badges.slice(0, 4).map((badge) => (
                                <Tooltip key={badge.id}>
                                    <TooltipTrigger>
                                        <span className="text-lg">{badge.icon}</span>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p className="font-medium">{badge.name}</p>
                                        {badge.description && (
                                            <p className="text-xs text-muted-foreground">{badge.description}</p>
                                        )}
                                    </TooltipContent>
                                </Tooltip>
                            ))}
                        </TooltipProvider>
                    </div>
                )}

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 py-3 border-t border-b mb-4">
                    <div className="text-center">
                        <p className="text-lg font-bold">{member.followersCount || 0}</p>
                        <p className="text-xs text-muted-foreground">{t('followers')}</p>
                    </div>
                    <div className="text-center">
                        <p className="text-lg font-bold">{member.followingCount || 0}</p>
                        <p className="text-xs text-muted-foreground">{t('following')}</p>
                    </div>
                    <div className="text-center">
                        <p className="text-lg font-bold">{member.postsCount || 0}</p>
                        <p className="text-xs text-muted-foreground">{t('posts')}</p>
                    </div>
                </div>

                {/* Actions */}
                {!isOwnProfile && (
                    <div className="flex gap-2">
                        <Button
                            variant={isFollowing ? "outline" : "default"}
                            size="sm"
                            className="flex-1"
                            onClick={() => onFollow?.(member.uid)}
                        >
                            {isFollowing ? (
                                <>
                                    <UserMinus className="h-4 w-4 mr-1" />
                                    {t('unfollow')}
                                </>
                            ) : (
                                <>
                                    <UserPlus className="h-4 w-4 mr-1" />
                                    {t('follow')}
                                </>
                            )}
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onMessage?.(member.uid)}
                        >
                            <MessageCircle className="h-4 w-4" />
                        </Button>
                    </div>
                )}

                {isOwnProfile && (
                    <Button variant="outline" size="sm" className="w-full" asChild>
                        <Link href="/settings">{t('editProfile')}</Link>
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
