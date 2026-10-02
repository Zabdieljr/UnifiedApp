
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, orderBy, query, limit } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
    TrendingUp,
    MessageSquare,
    Heart,
    Eye,
    Flame,
    Users,
    Clock,
    Radio,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { getProfileUrl } from '@/lib/user-id-encoder';
import type { Post } from './post-card';
import { useActiveUsers } from '@/hooks/use-active-users';
import { LiveRoom } from '@/types/rooms';

interface TrendingPost {
    id: string;
    authorName: string;
    authorAvatarUrl?: string;
    content: string;
    engagementScore: number;
    likesCount: number;
    commentsCount: number;
    views?: number;
}

function TrendingPostItem({ post, rank }: { post: TrendingPost; rank: number }) {
    const getInitials = (name: string) => {
        const parts = name.split(' ');
        return parts.length > 1
            ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
            : name.substring(0, 2).toUpperCase();
    };

    const rankColors = [
        'from-amber-500 to-yellow-500', // 1st
        'from-slate-400 to-slate-500',  // 2nd
        'from-orange-600 to-orange-700', // 3rd
        'from-muted-foreground/50 to-muted-foreground/70', // 4+
    ];

    return (
        <Link
            href={`/community?post=${post.id}`}
            className="group flex gap-3 p-3 rounded-lg transition-all duration-300 hover:bg-muted/50"
        >
            {/* Rank badge */}
            <div className={cn(
                "shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white",
                "bg-gradient-to-br",
                rankColors[rank] || rankColors[3]
            )}>
                {rank + 1}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                    <Avatar className="h-5 w-5">
                        <AvatarImage src={post.authorAvatarUrl} alt={post.authorName} />
                        <AvatarFallback className="text-[10px]">{getInitials(post.authorName)}</AvatarFallback>
                    </Avatar>
                    <span className="text-xs text-muted-foreground truncate">{post.authorName}</span>
                </div>
                <p className="text-sm line-clamp-2 group-hover:text-primary transition-colors">
                    {post.content}
                </p>
                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                        <Heart className="h-3 w-3" />
                        {post.likesCount}
                    </span>
                    <span className="flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" />
                        {post.commentsCount}
                    </span>
                    {post.views && (
                        <span className="flex items-center gap-1">
                            <Eye className="h-3 w-3" />
                            {post.views}
                        </span>
                    )}
                </div>
            </div>
        </Link>
    );
}

export function TrendingSidebar() {
    const t = useTranslations('community.sidebar');
    const firestore = useFirestore();
    const { activeUsers, isLoading: isLoadingActiveUsers } = useActiveUsers(8);
    const [liveRooms, setLiveRooms] = useState<LiveRoom[]>([]);
    const [isLoadingRooms, setIsLoadingRooms] = useState(true);

    // Fetch recent posts for trending calculation
    const postsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(
            collection(firestore, 'posts'),
            orderBy('createdAt', 'desc'),
            limit(50) // Get last 50 posts for trending calculation
        );
    }, [firestore]);

    const { data: allPosts, isLoading } = useCollection<Post>(postsQuery);
    const posts = useMemo(() => allPosts?.filter(p => !p.hidden) ?? null, [allPosts]);

    // Fetch live rooms
    useEffect(() => {
        const fetchLiveRooms = async () => {
            setIsLoadingRooms(true);
            try {
                const { getLiveRoomsAction } = await import('@/app/actions/live-actions');
                const rooms = await getLiveRoomsAction();
                setLiveRooms(rooms.slice(0, 3)); // Show max 3 rooms
            } catch (error) {
                console.error('Failed to fetch live rooms:', error);
            }
            setIsLoadingRooms(false);
        };
        fetchLiveRooms();
    }, []);

    // Calculate trending posts based on engagement
    const trendingPosts = useMemo(() => {
        if (!posts) return [];

        return [...posts]
            .map(post => ({
                id: post.id,
                authorName: post.authorName,
                authorAvatarUrl: post.authorAvatarUrl,
                content: post.content,
                likesCount: post.likedBy?.length || 0,
                commentsCount: post.commentsCount || 0,
                views: post.views || 0,
                engagementScore:
                    (post.likedBy?.length || 0) * 1 +
                    (post.commentsCount || 0) * 3 +
                    (post.reshareCount || 0) * 5 +
                    (post.views || 0) * 0.1
            }))
            .sort((a, b) => b.engagementScore - a.engagementScore)
            .slice(0, 5);
    }, [posts]);

    if (isLoading) {
        return (
            <div className="space-y-4">
                <Card className="bg-background/60 backdrop-blur-sm">
                    <CardHeader className="pb-3">
                        <Skeleton className="h-5 w-32" />
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="flex gap-3">
                                <Skeleton className="h-6 w-6 rounded-full" />
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-4 w-full" />
                                    <Skeleton className="h-3 w-3/4" />
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Trending Posts */}
            <Card className="overflow-hidden bg-background/60 backdrop-blur-sm border-muted-foreground/10">
                <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <div className="p-1.5 rounded-lg bg-gradient-to-br from-orange-500 to-red-500">
                            <Flame className="h-4 w-4 text-white" />
                        </div>
                        {t('trending')}
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    {trendingPosts.length > 0 ? (
                        <div className="divide-y divide-muted-foreground/10">
                            {trendingPosts.map((post, index) => (
                                <TrendingPostItem key={post.id} post={post} rank={index} />
                            ))}
                        </div>
                    ) : (
                        <div className="p-4 text-center text-sm text-muted-foreground">
                            {t('noTrending')}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Active Users */}
            <Card className="overflow-hidden bg-background/60 backdrop-blur-sm border-muted-foreground/10">
                <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <div className="p-1.5 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500">
                            <Users className="h-4 w-4 text-white" />
                        </div>
                        {t('active')}
                        {activeUsers.length > 0 && (
                            <Badge variant="secondary" className="ml-auto text-xs">
                                {activeUsers.length}
                            </Badge>
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoadingActiveUsers ? (
                        <div className="flex gap-2">
                            {[1, 2, 3].map((i) => (
                                <Skeleton key={i} className="h-8 w-20 rounded-full" />
                            ))}
                        </div>
                    ) : activeUsers.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {activeUsers.map((user) => (
                                <Link
                                    key={user.id}
                                    href={getProfileUrl(user.id)}
                                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 text-sm hover:bg-muted transition-colors"
                                >
                                    <div className="relative">
                                        <Avatar className="h-5 w-5">
                                            <AvatarImage src={user.avatar} alt={user.name} />
                                            <AvatarFallback className="text-[10px]">
                                                {user.name.split(' ').map(n => n[0]).join('')}
                                            </AvatarFallback>
                                        </Avatar>
                                        {user.online && (
                                            <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-green-500 rounded-full border border-background" />
                                        )}
                                    </div>
                                    <span className="truncate max-w-[80px]">{user.name.split(' ')[0]}</span>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-2">
                            {t('noneOnline')}
                        </p>
                    )}
                </CardContent>
            </Card>

            {/* Live Rooms */}
            <Card className="overflow-hidden bg-background/60 backdrop-blur-sm border-muted-foreground/10">
                <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <div className="p-1.5 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600">
                            <Radio className="h-4 w-4 text-white" />
                        </div>
                        {t('liveRooms')}
                        {liveRooms.length > 0 && (
                            <Badge variant="secondary" className="ml-auto text-xs bg-green-500/20 text-green-400">
                                {liveRooms.length} Live
                            </Badge>
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoadingRooms ? (
                        <div className="space-y-2">
                            {[1, 2].map((i) => (
                                <div key={i} className="flex items-center gap-3 p-2">
                                    <Skeleton className="h-10 w-10 rounded-lg" />
                                    <div className="flex-1 space-y-1">
                                        <Skeleton className="h-4 w-24" />
                                        <Skeleton className="h-3 w-16" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : liveRooms.length > 0 ? (
                        <div className="space-y-2">
                            {liveRooms.map((room) => (
                                <Link
                                    key={room.id}
                                    href={`/rooms/${room.id}`}
                                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors group"
                                >
                                    <div className="relative">
                                        <Avatar className="h-10 w-10">
                                            <AvatarImage src={room.hostPhotoURL} alt={room.hostName} />
                                            <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-xs">
                                                {room.hostName?.split(' ').map(n => n[0]).join('') || '?'}
                                            </AvatarFallback>
                                        </Avatar>
                                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-background animate-pulse" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                                            {room.title}
                                        </p>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <Users className="h-3 w-3" />
                                            <span>{t('inRoom', { count: (room.speakers?.length || 0) + (room.listeners?.length || 0) })}</span>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                            <Link
                                href="/rooms"
                                className="block text-center text-xs text-primary hover:underline py-2"
                            >
                                {t('viewAllRooms')}
                            </Link>
                        </div>
                    ) : (
                        <div className="text-center py-3">
                            <p className="text-sm text-muted-foreground">{t('noRooms')}</p>
                            <Link
                                href="/rooms"
                                className="text-xs text-primary hover:underline"
                            >
                                {t('startRoom')}
                            </Link>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card className="overflow-hidden bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border-purple-500/20">
                <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-purple-500/20">
                            <Clock className="h-5 w-5 text-purple-500" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold">{posts?.length || 0}</p>
                            <p className="text-xs text-muted-foreground">{t('recentPosts')}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
