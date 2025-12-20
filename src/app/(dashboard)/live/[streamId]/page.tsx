'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { LiveStream, STREAM_CATEGORIES, getCategoryConfig } from '@/types/live';
import { StreamPlayer } from '@/components/live/stream-player';
import { StreamCard } from '@/components/live/stream-card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
    ChevronLeft,
    Heart,
    Share2,
    Bell,
    Shield,
    Users,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';

// Generate mock stream
function generateMockStream(id: string): LiveStream {
    const now = new Date();
    return {
        id,
        title: 'Building a SaaS MVP from Scratch',
        description: 'Join me live as I build a complete SaaS application using Next.js, Tailwind, and Firebase! We\'ll cover everything from initial setup to deployment.',
        category: 'workshop',
        status: 'live',
        host: {
            userId: 'host-1',
            displayName: 'Alex Rivera',
            photoURL: undefined,
            title: 'Full-Stack Developer',
            followers: 12400,
            isVerified: true,
        },
        coHosts: [],
        startedAt: new Date(now.getTime() - 45 * 60000),
        viewerCount: 2847,
        peakViewers: 3200,
        totalViews: 5400,
        likes: 1200,
        isRecordingEnabled: true,
        isPublic: true,
        chatEnabled: true,
        reactionsEnabled: true,
        quality: 'auto',
        tags: ['coding', 'nextjs', 'saas', 'tutorial'],
        createdAt: new Date(),
        updatedAt: new Date(),
    };
}

// Related streams
function generateRelatedStreams(): LiveStream[] {
    return [
        {
            id: 'related-1',
            title: 'React Hooks Deep Dive',
            description: '',
            category: 'tutorial',
            status: 'live',
            host: { userId: 'h1', displayName: 'Sarah Dev', followers: 5000, isVerified: true },
            coHosts: [],
            viewerCount: 450,
            peakViewers: 500,
            totalViews: 600,
            likes: 120,
            isRecordingEnabled: true,
            isPublic: true,
            chatEnabled: true,
            reactionsEnabled: true,
            quality: 'auto',
            tags: ['react'],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'related-2',
            title: 'TypeScript Tips & Tricks',
            description: '',
            category: 'tutorial',
            status: 'live',
            host: { userId: 'h2', displayName: 'Mike TS', followers: 3200, isVerified: false },
            coHosts: [],
            viewerCount: 280,
            peakViewers: 350,
            totalViews: 400,
            likes: 80,
            isRecordingEnabled: true,
            isPublic: true,
            chatEnabled: true,
            reactionsEnabled: true,
            quality: 'auto',
            tags: ['typescript'],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
    ];
}

export default function StreamViewerPage() {
    const router = useRouter();
    const params = useParams();
    const streamId = params.streamId as string;
    const { toast } = useToast();

    const [stream, setStream] = useState<LiveStream | null>(null);
    const [relatedStreams, setRelatedStreams] = useState<LiveStream[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isFollowing, setIsFollowing] = useState(false);
    const [isNotificationsOn, setIsNotificationsOn] = useState(false);

    useEffect(() => {
        const loadStream = async () => {
            setIsLoading(true);
            await new Promise(resolve => setTimeout(resolve, 600));
            setStream(generateMockStream(streamId));
            setRelatedStreams(generateRelatedStreams());
            setIsLoading(false);
        };
        loadStream();
    }, [streamId]);

    const handleFollow = () => {
        setIsFollowing(!isFollowing);
        toast({
            title: isFollowing ? 'Unfollowed' : 'Following! 🎉',
            description: isFollowing
                ? `You unfollowed ${stream?.host.displayName}`
                : `You'll see when ${stream?.host.displayName} goes live`,
        });
    };

    const handleNotifications = () => {
        setIsNotificationsOn(!isNotificationsOn);
        toast({
            title: isNotificationsOn ? 'Notifications off' : 'Notifications on 🔔',
            description: isNotificationsOn
                ? 'You won\'t receive notifications'
                : 'You\'ll be notified when they go live',
        });
    };

    const handleShare = () => {
        navigator.clipboard.writeText(window.location.href);
        toast({
            title: 'Link copied! 📋',
            description: 'Share this stream with friends',
        });
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <div className="animate-pulse text-white">Loading stream...</div>
            </div>
        );
    }

    if (!stream) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <h2 className="text-xl font-bold mb-2">Stream not found</h2>
                    <Button asChild>
                        <Link href="/live">Back to Live</Link>
                    </Button>
                </div>
            </div>
        );
    }

    const categoryConfig = getCategoryConfig(stream.category);

    // Fullscreen mode
    if (isFullscreen) {
        return (
            <StreamPlayer
                stream={stream}
                isFullscreen
                onToggleFullscreen={() => setIsFullscreen(false)}
            />
        );
    }

    return (
        <div className="space-y-6">
            {/* Back button */}
            <Button variant="ghost" asChild className="gap-2">
                <Link href="/live">
                    <ChevronLeft className="h-4 w-4" />
                    Back to Streams
                </Link>
            </Button>

            {/* Main content */}
            <div className="grid lg:grid-cols-3 gap-6">
                {/* Player */}
                <div className="lg:col-span-2">
                    <div className="rounded-xl overflow-hidden">
                        <StreamPlayer
                            stream={stream}
                            onToggleFullscreen={() => setIsFullscreen(true)}
                        />
                    </div>

                    {/* Stream info */}
                    <div className="mt-4 space-y-4">
                        <div className="flex items-start justify-between">
                            <div>
                                <h1 className="text-2xl font-bold">{stream.title}</h1>
                                <div className="flex items-center gap-2 mt-2">
                                    <Badge
                                        style={{ backgroundColor: `${categoryConfig.color}20`, color: categoryConfig.color }}
                                        className="border-0"
                                    >
                                        {categoryConfig.icon} {categoryConfig.label}
                                    </Badge>
                                    {stream.tags.slice(0, 3).map(tag => (
                                        <Badge key={tag} variant="secondary" className="text-xs">
                                            #{tag}
                                        </Badge>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="sm" onClick={handleShare} className="gap-1">
                                    <Share2 className="h-4 w-4" />
                                    Share
                                </Button>
                            </div>
                        </div>

                        {/* Host info */}
                        <div className="flex items-center justify-between p-4 bg-muted/50 rounded-xl">
                            <div className="flex items-center gap-3">
                                <Avatar className="h-12 w-12">
                                    <AvatarImage src={stream.host.photoURL} />
                                    <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                        {stream.host.displayName[0]}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-semibold flex items-center gap-1">
                                        {stream.host.displayName}
                                        {stream.host.isVerified && <Shield className="h-4 w-4 text-blue-500" />}
                                    </p>
                                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                                        <Users className="h-3 w-3" />
                                        {stream.host.followers.toLocaleString()} followers
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Button
                                    variant={isNotificationsOn ? 'default' : 'outline'}
                                    size="icon"
                                    onClick={handleNotifications}
                                >
                                    <Bell className={cn("h-4 w-4", isNotificationsOn && "fill-current")} />
                                </Button>
                                <Button
                                    variant={isFollowing ? 'secondary' : 'default'}
                                    onClick={handleFollow}
                                    className="gap-2"
                                >
                                    <Heart className={cn("h-4 w-4", isFollowing && "fill-current text-red-500")} />
                                    {isFollowing ? 'Following' : 'Follow'}
                                </Button>
                            </div>
                        </div>

                        {/* Description */}
                        <div className="prose prose-sm max-w-none">
                            <p className="text-muted-foreground">{stream.description}</p>
                        </div>
                    </div>
                </div>

                {/* Sidebar - Related streams */}
                <div className="space-y-4">
                    <h3 className="font-semibold">More Live Streams</h3>
                    <div className="space-y-2">
                        {relatedStreams.map(s => (
                            <StreamCard
                                key={s.id}
                                stream={s}
                                variant="mini"
                                onJoin={() => router.push(`/live/${s.id}`)}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
