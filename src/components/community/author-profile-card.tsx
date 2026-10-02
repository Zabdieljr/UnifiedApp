
'use client';

import { useState, useOptimistic, startTransition } from 'react';
import { dateLocale } from '@/i18n/dates';
import { useLocale, useTranslations } from 'next-intl';
import { useUser } from '@/firebase';
import { followUserAction, unfollowUserAction } from '@/app/actions/user-actions';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    HoverCard,
    HoverCardContent,
    HoverCardTrigger,
} from '@/components/ui/hover-card';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import {
    UserPlus,
    UserCheck,
    MessageCircle,
    Link as LinkIcon,
    Twitter,
    Instagram,
    Facebook,
    Linkedin,
    Youtube,
    Globe,
    Mail,
    MapPin,
    Calendar,
    Sparkles,
    Heart,
    Users,
    Loader2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { getProfileUrl } from '@/lib/user-id-encoder';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface AuthorProfileCardProps {
    authorId: string;
    authorName: string;
    authorAvatarUrl?: string;
    authorTitle?: string;
    authorBio?: string;
    authorLocation?: string;
    authorJoinedAt?: { seconds: number };
    authorSocialLinks?: {
        twitter?: string;
        instagram?: string;
        facebook?: string;
        linkedin?: string;
        website?: string;
    };
    authorStats?: {
        posts?: number;
        followers?: number;
        following?: number;
    };
    isFollowing?: boolean;
    children?: React.ReactNode;
    showInlineActions?: boolean;
}

// Social link icon mapping
const socialIcons: Record<string, React.ElementType> = {
    twitter: Twitter,
    instagram: Instagram,
    facebook: Facebook,
    linkedin: Linkedin,
    youtube: Youtube,
    website: Globe,
};

// Action button component
function ActionButton({
    icon: Icon,
    label,
    onClick,
    variant = 'default',
    loading = false,
    active = false,
    gradient
}: {
    icon: React.ElementType;
    label: string;
    onClick?: () => void;
    variant?: 'default' | 'primary';
    loading?: boolean;
    active?: boolean;
    gradient?: string;
}) {
    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <button
                        onClick={onClick}
                        disabled={loading}
                        className={cn(
                            "relative group flex flex-col items-center justify-center p-3 rounded-xl transition-all duration-300",
                            "hover:scale-110 active:scale-95",
                            variant === 'primary'
                                ? "bg-gradient-to-br from-purple-500 to-indigo-500 text-white shadow-lg hover:shadow-xl"
                                : active
                                    ? "bg-primary/10 text-primary border border-primary/30"
                                    : "bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground",
                            gradient
                        )}
                    >
                        {loading ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                            <Icon className={cn(
                                "h-5 w-5 transition-transform",
                                active && "fill-current"
                            )} />
                        )}
                        <span className="text-[10px] mt-1 font-medium">{label}</span>

                        {/* Glow effect */}
                        {variant === 'primary' && (
                            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 opacity-0 group-hover:opacity-30 blur-xl transition-opacity" />
                        )}
                    </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                    <p>{label}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

export function AuthorProfileCard({
    authorId,
    authorName,
    authorAvatarUrl,
    authorTitle,
    authorBio,
    authorLocation,
    authorJoinedAt,
    authorSocialLinks,
    authorStats,
    isFollowing: initialIsFollowing = false,
    children,
    showInlineActions = true
}: AuthorProfileCardProps) {
    const { user } = useUser();
    const { toast } = useToast();
    const t = useTranslations('community.author');
    const tc = useTranslations('common');
    const locale = useLocale();
    const [isLoading, setIsLoading] = useState(false);
    const [isFollowing, setIsFollowing] = useState(initialIsFollowing);

    // Optimistic UI for follow
    const [optimisticFollowing, toggleOptimisticFollow] = useOptimistic(
        isFollowing,
        (state) => !state
    );

    const getInitials = (name: string) => {
        const parts = name.split(' ');
        return parts.length > 1
            ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
            : name.substring(0, 2).toUpperCase();
    };

    const handleFollow = async () => {
        if (!user) {
            toast({
                variant: 'destructive',
                title: t('signIn'),
                description: t('signInFollow'),
            });
            return;
        }

        if (user.uid === authorId) {
            toast({
                title: t('oops'),
                description: t('selfFollow'),
            });
            return;
        }

        // Optimistic update
        startTransition(() => {
            toggleOptimisticFollow(null);
        });

        setIsLoading(true);

        try {
            if (optimisticFollowing) {
                const result = await unfollowUserAction(await getIdTokenOrThrow(), authorId);
                if (result?.error) throw new Error(result.error);
                setIsFollowing(false);
                toast({
                    title: t('unfollowed'),
                    description: t('unfollowedBody', { name: authorName }),
                    duration: 2000,
                });
            } else {
                const result = await followUserAction(await getIdTokenOrThrow(), authorId);
                if (result?.error) throw new Error(result.error);
                setIsFollowing(true);
                toast({
                    title: t('following'),
                    description: t('followingBody', { name: authorName }),
                    duration: 2000,
                });
            }
        } catch (error) {
            // Revert optimistic update
            startTransition(() => {
                toggleOptimisticFollow(null);
            });
            console.error('Follow error:', error);
            toast({
                variant: 'destructive',
                title: tc('error'),
                description: t('followFailed'),
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleChat = () => {
        if (!user) {
            toast({
                variant: 'destructive',
                title: t('signIn'),
                description: t('signInChat'),
            });
            return;
        }

        // Navigate to chat/messages with this user
        toast({
            title: t('chat'),
            description: t('chatBody', { name: authorName }),
        });
        // TODO: Implement actual chat navigation
        // router.push(`/messages/${authorId}`);
    };

    const handleContact = () => {
        toast({
            title: t('contact'),
            description: t('contactBody', { name: authorName }),
        });
        // TODO: Implement contact modal/options
    };

    // Check if current user is the author
    const isSelf = user?.uid === authorId;

    // Get available social links
    const socialLinks = Object.entries(authorSocialLinks || {}).filter(([_, url]) => url);

    return (
        <HoverCard openDelay={300} closeDelay={100}>
            <HoverCardTrigger asChild>
                <div className="group cursor-pointer">
                    <div className="flex items-center gap-3">
                        {/* Avatar with ring effect */}
                        <div className="relative">
                            <div className={cn(
                                "absolute -inset-1 rounded-full opacity-0 transition-opacity duration-300",
                                "bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500",
                                "group-hover:opacity-100 blur-sm"
                            )} />
                            <Avatar className="relative h-10 w-10 ring-2 ring-background transition-transform duration-300 group-hover:scale-105">
                                <AvatarImage src={authorAvatarUrl} alt={authorName} />
                                <AvatarFallback className="bg-gradient-to-br from-purple-500 to-indigo-500 text-white text-sm">
                                    {getInitials(authorName)}
                                </AvatarFallback>
                            </Avatar>

                            {/* Online indicator */}
                            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-background rounded-full" />
                        </div>

                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <p className="font-semibold truncate group-hover:text-primary transition-colors">
                                    {authorName}
                                </p>
                                {authorTitle && (
                                    <Badge variant="secondary" className="text-[10px] px-1.5">
                                        {authorTitle}
                                    </Badge>
                                )}
                            </div>

                            {/* Inline quick actions */}
                            {showInlineActions && !isSelf && (
                                <div className="flex items-center gap-1.5 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleFollow();
                                        }}
                                        className={cn(
                                            "px-2 py-0.5 text-[10px] font-medium rounded-full transition-all",
                                            optimisticFollowing
                                                ? "bg-primary/10 text-primary"
                                                : "bg-primary text-primary-foreground hover:bg-primary/90"
                                        )}
                                    >
                                        {optimisticFollowing ? t('followingBtn') : t('followBtn')}
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleChat();
                                        }}
                                        className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-full bg-blue-500 text-white hover:bg-blue-600 transition-all"
                                    >
                                        <MessageCircle className="h-3 w-3" />
                                        {t('message')}
                                    </button>
                                </div>
                            )}
                        </div>

                        {children}
                    </div>
                </div>
            </HoverCardTrigger>

            <HoverCardContent
                className="w-80 p-0 overflow-hidden"
                side="bottom"
                align="start"
            >
                {/* Header with gradient */}
                <div className="relative h-20 bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />

                    {/* Floating sparkles */}
                    <Sparkles className="absolute top-3 right-3 h-4 w-4 text-white/50 animate-pulse" />
                </div>

                {/* Profile info */}
                <div className="relative px-4 pb-4">
                    {/* Avatar overlapping header */}
                    <div className="relative -mt-10 mb-3">
                        <div className="relative inline-block">
                            <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 opacity-75 blur-sm" />
                            <Avatar className="relative h-16 w-16 ring-4 ring-background">
                                <AvatarImage src={authorAvatarUrl} alt={authorName} />
                                <AvatarFallback className="bg-gradient-to-br from-purple-500 to-indigo-500 text-white text-lg">
                                    {getInitials(authorName)}
                                </AvatarFallback>
                            </Avatar>
                        </div>
                    </div>

                    {/* Name and title */}
                    <div className="mb-3">
                        <h4 className="text-lg font-bold flex items-center gap-2">
                            {authorName}
                            {authorTitle && (
                                <Badge className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white text-[10px]">
                                    {authorTitle}
                                </Badge>
                            )}
                        </h4>

                        {/* Meta info */}
                        <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-muted-foreground">
                            {authorLocation && (
                                <span className="flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    {authorLocation}
                                </span>
                            )}
                            {authorJoinedAt && (
                                <span className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    {t('joined', { when: formatDistanceToNow(new Date(authorJoinedAt.seconds * 1000), { addSuffix: true, locale: dateLocale(locale) }) })}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Bio */}
                    {authorBio && (
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                            {authorBio}
                        </p>
                    )}

                    {/* Stats */}
                    <div className="flex items-center gap-4 mb-4 text-sm">
                        <div className="text-center">
                            <p className="font-bold">{authorStats?.posts || 0}</p>
                            <p className="text-xs text-muted-foreground">{t('posts')}</p>
                        </div>
                        <div className="text-center">
                            <p className="font-bold">{authorStats?.followers || 0}</p>
                            <p className="text-xs text-muted-foreground">{t('followers')}</p>
                        </div>
                        <div className="text-center">
                            <p className="font-bold">{authorStats?.following || 0}</p>
                            <p className="text-xs text-muted-foreground">{t('followingCount')}</p>
                        </div>
                    </div>

                    {/* Action buttons */}
                    {!isSelf && (
                        <div className="grid grid-cols-4 gap-2 mb-4">
                            <ActionButton
                                icon={optimisticFollowing ? UserCheck : UserPlus}
                                label={optimisticFollowing ? t('followingLabel') : t('followLabel')}
                                onClick={handleFollow}
                                loading={isLoading}
                                active={optimisticFollowing}
                                variant={optimisticFollowing ? 'default' : 'primary'}
                            />
                            <ActionButton
                                icon={MessageCircle}
                                label={t('chatLabel')}
                                onClick={handleChat}
                            />
                            <ActionButton
                                icon={Mail}
                                label={t('contactLabel')}
                                onClick={handleContact}
                            />
                            <ActionButton
                                icon={Heart}
                                label={t('appreciate')}
                            />
                        </div>
                    )}

                    {/* Social links */}
                    {socialLinks.length > 0 && (
                        <div className="flex items-center gap-2 pt-3 border-t border-muted-foreground/10">
                            <span className="text-xs text-muted-foreground">{t('connect')}</span>
                            {socialLinks.map(([platform, url]) => {
                                const Icon = socialIcons[platform] || Globe;
                                return (
                                    <TooltipProvider key={platform}>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <a
                                                    href={url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="p-1.5 rounded-full bg-muted/50 hover:bg-muted transition-colors hover:scale-110"
                                                >
                                                    <Icon className="h-4 w-4" />
                                                </a>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p className="capitalize">{platform}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                );
                            })}
                        </div>
                    )}

                    {/* View profile link */}
                    <Link
                        href={getProfileUrl(authorId)}
                        className="block mt-3 text-center text-xs text-primary hover:underline"
                    >
                        View full profile →
                    </Link>
                </div>
            </HoverCardContent>
        </HoverCard>
    );
}
