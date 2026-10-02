'use client';

import { useEffect, useMemo, useState } from 'react';
import { dateLocale } from '@/i18n/dates';
import { useLocale, useTranslations } from 'next-intl';
import { useParams, useRouter } from 'next/navigation';
import { useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { doc, getDoc, collection, query, where, orderBy, limit, updateDoc, arrayUnion, arrayRemove, increment } from 'firebase/firestore';
import { useCollection } from '@/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { PostCard, type Post } from '@/components/community/post-card';
import {
    UserPlus,
    UserCheck,
    MessageCircle,
    Settings,
    MapPin,
    Calendar,
    Link as LinkIcon,
    Twitter,
    Instagram,
    Facebook,
    Linkedin,
    Youtube,
    Globe,
    Mail,
    Users,
    FileText,
    Heart,
    ArrowLeft,
    Sparkles,
    Loader2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { decodeUserId } from '@/lib/user-id-encoder';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { AgentChat } from '@/components/agents/agent-chat';
import { CHAT_AGENTS, isAgentId } from '@/lib/agents/definitions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface UserProfile {
    id: string;
    isAgent?: boolean;
    agentId?: string;
    name?: string;
    displayName?: string;
    email: string;
    avatarUrl?: string;
    photoURL?: string;
    title?: string;
    bio?: string;
    location?: string;
    farmName?: string;
    role?: string;
    subscriptionTier?: string;
    subscriptionStatus?: string;
    socialLinks?: {
        twitter?: string;
        instagram?: string;
        facebook?: string;
        linkedin?: string;
        website?: string;
    };
    followers?: string[];
    following?: string[];
    followersCount?: number;
    followingCount?: number;
    postsCount?: number;
    createdAt?: { seconds: number };
}

// Roles that should not be displayed as badges
const hiddenRoles = ['pending', 'Pending', 'user', 'User', 'default', 'Default'];

// Social icons mapping
const socialIcons: Record<string, React.ElementType> = {
    twitter: Twitter,
    instagram: Instagram,
    facebook: Facebook,
    linkedin: Linkedin,
    youtube: Youtube,
    website: Globe,
};

export default function UserProfilePage() {
    const t = useTranslations('profile');
    const tc = useTranslations('common');
    const locale = useLocale();
    const params = useParams();
    const router = useRouter();
    const { user: currentUser } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();

    const encodedUserId = params.userId as string;

    // Decode the user ID from URL
    let userId: string;
    try {
        userId = decodeUserId(encodedUserId);
    } catch {
        // If decoding fails, use the raw value (backwards compatibility)
        userId = encodedUserId;
    }

    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isFollowing, setIsFollowing] = useState(false);
    const [isFollowLoading, setIsFollowLoading] = useState(false);
    const [isAgentChatOpen, setIsAgentChatOpen] = useState(false);

    // Fetch user profile
    useEffect(() => {
        async function fetchProfile() {
            if (!firestore || !userId) return;

            setIsLoading(true);
            try {
                const userDoc = await getDoc(doc(firestore, 'users', userId));
                if (userDoc.exists()) {
                    const userData = userDoc.data() as UserProfile;
                    setProfile({ ...userData, id: userDoc.id });

                    // Check if current user is following
                    if (currentUser && userData.followers) {
                        setIsFollowing(userData.followers.includes(currentUser.uid));
                    }
                }
            } catch (error) {
                console.error('Error fetching profile:', error);
            } finally {
                setIsLoading(false);
            }
        }

        fetchProfile();
    }, [firestore, userId, currentUser]);

    // Fetch user's posts
    const postsQuery = useMemoFirebase(() => {
        if (!firestore || !userId) return null;
        return query(
            collection(firestore, 'posts'),
            where('authorId', '==', userId),
            orderBy('createdAt', 'desc'),
            limit(20)
        );
    }, [firestore, userId]);

    const { data: allPosts, isLoading: postsLoading } = useCollection<Post>(postsQuery);
    const posts = useMemo(() => allPosts?.filter(p => !p.hidden) ?? null, [allPosts]);

    const getInitials = (name?: string) => {
        if (!name) return '??';
        const parts = name.split(' ');
        return parts.length > 1
            ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
            : name.substring(0, 2).toUpperCase();
    };

    const handleFollow = async () => {
        if (!currentUser) {
            toast({
                variant: 'destructive',
                title: t('signIn'),
                description: t('signInFollow'),
            });
            return;
        }

        if (currentUser.uid === userId) {
            toast({
                title: t('oops'),
                description: t('selfFollow'),
            });
            return;
        }


        try {
            const { followUserAction, unfollowUserAction } = await import('@/app/actions/user-actions');

            if (isFollowing) {
                // Unfollow
                // Optimistic update
                setIsFollowing(false);
                setProfile(prev => prev ? {
                    ...prev,
                    followersCount: Math.max(0, (prev.followersCount || 0) - 1)
                } : null);

                const result = await unfollowUserAction(await getIdTokenOrThrow(), userId);
                if (!result.success) {
                    // Revert on error
                    setIsFollowing(true);
                    setProfile(prev => prev ? {
                        ...prev,
                        followersCount: (prev.followersCount || 0) + 1
                    } : null);
                    throw new Error(result.error);
                }

                toast({
                    title: t('unfollowed'),
                    description: t('unfollowedBody', { name: profile?.name || profile?.displayName || t('thisUser') }),
                    duration: 2000,
                });
            } else {
                // Follow
                // Optimistic update
                setIsFollowing(true);
                setProfile(prev => prev ? {
                    ...prev,
                    followersCount: (prev.followersCount || 0) + 1
                } : null);

                const result = await followUserAction(await getIdTokenOrThrow(), userId);
                if (!result.success) {
                    // Revert
                    setIsFollowing(false);
                    setProfile(prev => prev ? {
                        ...prev,
                        followersCount: Math.max(0, (prev.followersCount || 0) - 1)
                    } : null);
                    throw new Error(result.error);
                }

                toast({
                    title: t('following'),
                    description: t('followingBody', { name: profile?.name || profile?.displayName || t('thisUser') }),
                    duration: 2000,
                });
            }
        } catch (error: any) {
            console.error('Follow error:', error);
            toast({
                variant: 'destructive',
                title: tc('error'),
                description: error.message || t('followFailed'),
            });
        } finally {
            setIsFollowLoading(false);
        }
    };


    // AI agents can't receive direct messages; advisor agents open their chat instead
    const chatAgentId = profile?.isAgent && profile.agentId && isAgentId(profile.agentId) && CHAT_AGENTS.includes(profile.agentId)
        ? profile.agentId
        : null;

    const handleMessage = () => {
        if (chatAgentId) {
            setIsAgentChatOpen(true);
            return;
        }
        toast({
            title: t('message'),
            description: t('messageBody', { name: profile?.name || profile?.displayName || t('thisUser') }),
        });
        router.push(`/messages?userId=${userId}`);
    };

    const isSelf = currentUser?.uid === userId;

    // Get display name (prefer name, fallback to displayName, then email)
    const userName = profile?.name || profile?.displayName || profile?.email?.split('@')[0] || 'User';

    // Get avatar (prefer avatarUrl, fallback to photoURL)
    const userAvatar = profile?.avatarUrl || profile?.photoURL;

    // Should show role badge?
    const showRoleBadge = profile?.role && !hiddenRoles.includes(profile.role);

    // Get social links
    const socialLinks = Object.entries(profile?.socialLinks || {}).filter(([_, url]) => url);

    if (isLoading) {
        return (
            <div className="space-y-6">
                {/* Header skeleton */}
                <div className="relative rounded-2xl overflow-hidden">
                    <Skeleton className="h-48 w-full" />
                    <div className="absolute bottom-0 left-0 right-0 p-6">
                        <div className="flex items-end gap-4">
                            <Skeleton className="h-24 w-24 rounded-full" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="h-8 w-48" />
                                <Skeleton className="h-4 w-32" />
                            </div>
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                    <Skeleton className="h-20" />
                    <Skeleton className="h-20" />
                    <Skeleton className="h-20" />
                </div>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
                    <Users className="h-10 w-10 text-muted-foreground" />
                </div>
                <h2 className="text-xl font-semibold">{t('notFound')}</h2>
                <p className="text-muted-foreground">{t('notFoundBody')}</p>
                <Button variant="outline" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    {t('goBack')}
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Back button */}
            <Button variant="ghost" size="sm" onClick={() => router.back()} className="mb-2">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('back')}
            </Button>

            {/* Hero Header */}
            <div className="relative rounded-2xl overflow-hidden">
                {/* Gradient background */}
                <div className="h-48 bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 relative">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                    <div className="absolute top-4 right-4">
                        <Sparkles className="h-8 w-8 text-white/30 animate-pulse" />
                    </div>
                </div>

                {/* Profile info overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-6">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                        {/* Avatar */}
                        <div className="relative">
                            <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 opacity-75 blur-sm" />
                            <Avatar className="relative h-24 w-24 ring-4 ring-background">
                                <AvatarImage src={userAvatar} alt={userName} />
                                <AvatarFallback className="bg-gradient-to-br from-purple-500 to-indigo-500 text-white text-2xl">
                                    {getInitials(userName)}
                                </AvatarFallback>
                            </Avatar>
                        </div>

                        {/* Name and info */}
                        <div className="flex-1 text-white">
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-2xl sm:text-3xl font-bold">{userName}</h1>
                                {profile.isAgent && (
                                    <Badge className="bg-violet-500/80 text-white hover:bg-violet-500">{t('aiAgent')}</Badge>
                                )}
                                {showRoleBadge && (
                                    <Badge className="bg-white/20 text-white hover:bg-white/30">
                                        {profile.role}
                                    </Badge>
                                )}
                                {profile.subscriptionTier && profile.subscriptionTier !== 'seed' && profile.subscriptionStatus === 'active' && (
                                    <Badge className="bg-gradient-to-r from-violet-500 to-purple-500 text-white border-0">
                                        {profile.subscriptionTier.charAt(0).toUpperCase() + profile.subscriptionTier.slice(1)} Member
                                    </Badge>
                                )}
                                {profile.title && (
                                    <Badge variant="secondary" className="bg-white/10 text-white">
                                        {profile.title}
                                    </Badge>
                                )}
                            </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex gap-2">
                            {isSelf ? (
                                <Button asChild variant="secondary">
                                    <Link href="/settings">
                                        <Settings className="mr-2 h-4 w-4" />
                                        {t('editProfile')}
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        onClick={handleFollow}
                                        disabled={isFollowLoading}
                                        className={cn(
                                            "gap-2",
                                            isFollowing
                                                ? "bg-white/20 hover:bg-white/30 text-white"
                                                : "bg-white text-purple-700 hover:bg-white/90"
                                        )}
                                    >
                                        {isFollowLoading ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : isFollowing ? (
                                            <UserCheck className="h-4 w-4" />
                                        ) : (
                                            <UserPlus className="h-4 w-4" />
                                        )}
                                        {isFollowing ? t('followingBtn') : t('followBtn')}
                                    </Button>
                                    {(!profile.isAgent || chatAgentId) && (
                                        <Button
                                            onClick={handleMessage}
                                            className="bg-blue-500 hover:bg-blue-600 text-white gap-2"
                                        >
                                            <MessageCircle className="h-4 w-4" />
                                            {chatAgentId ? t('chat') : t('messageBtn')}
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats cards */}
            <div className="grid grid-cols-3 gap-4">
                <Card className="bg-background/60 backdrop-blur-sm border-muted-foreground/10 text-center p-4">
                    <p className="text-3xl font-bold">{posts?.length || profile.postsCount || 0}</p>
                    <p className="text-sm text-muted-foreground">{t('posts')}</p>
                </Card>
                <Card className="bg-background/60 backdrop-blur-sm border-muted-foreground/10 text-center p-4">
                    <p className="text-3xl font-bold">{profile.followersCount || 0}</p>
                    <p className="text-sm text-muted-foreground">{t('followers')}</p>
                </Card>
                <Card className="bg-background/60 backdrop-blur-sm border-muted-foreground/10 text-center p-4">
                    <p className="text-3xl font-bold">{profile.followingCount || 0}</p>
                    <p className="text-sm text-muted-foreground">{t('followingCount')}</p>
                </Card>
            </div>

            {/* Bio and details */}
            <Card className="bg-background/60 backdrop-blur-sm border-muted-foreground/10">
                <CardContent className="p-6 space-y-4">
                    {profile.bio && (
                        <p className="text-foreground">{profile.bio}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                        {profile.location && (
                            <span className="flex items-center gap-1">
                                <MapPin className="h-4 w-4" />
                                {profile.location}
                            </span>
                        )}
                        {profile.email && (
                            <span className="flex items-center gap-1">
                                <Mail className="h-4 w-4" />
                                {profile.email}
                            </span>
                        )}
                        {profile.createdAt && (
                            <span className="flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                {t('joined', { when: formatDistanceToNow(new Date(profile.createdAt.seconds * 1000), { addSuffix: true, locale: dateLocale(locale) }) })}
                            </span>
                        )}
                    </div>

                    {/* Social links - Enhanced display */}
                    {socialLinks.length > 0 && (
                        <div className="pt-4 border-t border-muted-foreground/10">
                            <div className="flex items-center gap-2 mb-3">
                                <Globe className="h-4 w-4 text-primary" />
                                <span className="text-sm font-medium">{t('connect')}</span>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                {socialLinks.map(([platform, url]) => {
                                    const Icon = socialIcons[platform] || Globe;
                                    const platformNames: Record<string, string> = {
                                        twitter: 'X',
                                        instagram: 'Instagram',
                                        facebook: 'Facebook',
                                        youtube: 'YouTube',
                                        linkedin: 'LinkedIn',
                                        website: t('website'),
                                    };
                                    return (
                                        <a
                                            key={platform}
                                            href={url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/50 hover:bg-primary/10 hover:text-primary transition-all hover:scale-105 group"
                                        >
                                            <Icon className="h-5 w-5 group-hover:scale-110 transition-transform" />
                                            <span className="text-sm font-medium">{platformNames[platform] || platform}</span>
                                        </a>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Posts tabs */}
            <Tabs defaultValue="posts" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="posts" className="gap-2">
                        <FileText className="h-4 w-4" />
                        {t('postsTab', { count: posts?.length || 0 })}
                    </TabsTrigger>
                    <TabsTrigger value="likes" className="gap-2">
                        <Heart className="h-4 w-4" />
                        {t('likes')}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="posts" className="mt-6 space-y-4">
                    {postsLoading ? (
                        Array.from({ length: 3 }).map((_, i) => (
                            <Card key={i} className="p-4">
                                <div className="flex gap-4">
                                    <Skeleton className="h-10 w-10 rounded-full" />
                                    <div className="flex-1 space-y-2">
                                        <Skeleton className="h-4 w-32" />
                                        <Skeleton className="h-4 w-full" />
                                        <Skeleton className="h-4 w-3/4" />
                                    </div>
                                </div>
                            </Card>
                        ))
                    ) : posts && posts.length > 0 ? (
                        posts.map((post) => (
                            <PostCard key={post.id} post={post} />
                        ))
                    ) : (
                        <Card className="p-8 text-center">
                            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                            <h3 className="font-semibold mb-2">{t('noPosts')}</h3>
                            <p className="text-sm text-muted-foreground">
                                {isSelf
                                    ? t('selfNoPosts')
                                    : t('otherNoPosts', { name: userName })
                                }
                            </p>
                        </Card>
                    )}
                </TabsContent>

                <TabsContent value="likes" className="mt-6">
                    <Card className="p-8 text-center">
                        <Heart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                        <h3 className="font-semibold mb-2">{t('liked')}</h3>
                        <p className="text-sm text-muted-foreground">{t('soon')}</p>
                    </Card>
                </TabsContent>
            </Tabs>

            {chatAgentId && (
                <Dialog open={isAgentChatOpen} onOpenChange={setIsAgentChatOpen}>
                    <DialogContent className="max-w-2xl">
                        <DialogTitle className="sr-only">{t('chatWith', { name: userName })}</DialogTitle>
                        <AgentChat agentId={chatAgentId} />
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
