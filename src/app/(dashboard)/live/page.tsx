'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import {
    LiveStream,
    STREAM_CATEGORIES,
    StreamCategory,
} from '@/types/live';
import { StreamCard } from '@/components/live/stream-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
    Radio,
    Search,
    Play,
    Calendar,
    TrendingUp,
    Sparkles,
    Filter,
    Video,
    Plus,
    Lock,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useSubscription } from '@/context/subscription-context';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';



// Go Live button component
function GoLiveButton({ onClick }: { onClick: () => void }) {
    const t = useTranslations('live');
    return (
        <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onClick}
            className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-4 z-40 md:bottom-6 md:left-6 flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-red-500 to-rose-600 text-white font-semibold shadow-2xl shadow-red-500/30"
        >
            <motion.span
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="relative flex h-3 w-3"
            >
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-white" />
            </motion.span>
            {t('goLive')}
        </motion.button>
    );
}

// Category filter
function CategoryFilter({
    selected,
    onSelect,
}: {
    selected: StreamCategory | null;
    onSelect: (category: StreamCategory | null) => void;
}) {
    const t = useTranslations('live');
    const tcat = useTranslations('live.categories');
    return (
        <ScrollArea className="-mx-4 px-4">
            <div className="flex gap-2 pb-2">
                <Button
                    variant={selected === null ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => onSelect(null)}
                    className="shrink-0"
                >
                    {t('all')}
                </Button>
                {STREAM_CATEGORIES.map((cat) => (
                    <Button
                        key={cat.id}
                        variant={selected === cat.id ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => onSelect(cat.id)}
                        className="shrink-0 gap-1"
                        style={selected === cat.id ? { backgroundColor: cat.color } : {}}
                    >
                        {cat.icon} {tcat.has(cat.id) ? tcat(cat.id) : cat.label}
                    </Button>
                ))}
            </div>
            <ScrollBar orientation="horizontal" />
        </ScrollArea>
    );
}

export default function LivePage() {
    const t = useTranslations('live');
    const router = useRouter();
    const [streams, setStreams] = useState<LiveStream[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<StreamCategory | null>(null);
    const { canUseFeature } = useSubscription();

    // Check subscription access for live studio
    const canAccessLiveStudio = canUseFeature('live_studio');

    useEffect(() => {
        const loadStreams = async () => {
            setIsLoading(true);
            try {
                const { getLiveStreamsAction } = await import('@/app/actions/live-actions');
                const data = await getLiveStreamsAction();
                setStreams(data);
            } catch (err) {
                console.error('Failed to load streams', err);
            } finally {
                setIsLoading(false);
            }
        };
        loadStreams();
    }, []);

    const liveStreams = streams.filter(s => s.status === 'live');
    const scheduledStreams = streams.filter(s => s.status === 'scheduled');

    const filteredStreams = streams.filter(s => {
        const matchesSearch = !searchQuery ||
            s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.host.displayName.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = !selectedCategory || s.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const handleJoinStream = (streamId: string) => {
        router.push(`/live/${streamId}`);
    };

    const handleGoLive = () => {
        if (!canAccessLiveStudio) {
            router.push('/pricing');
            return;
        }
        router.push('/live/studio');
    };

    return (
        <RoleBasedGuard feature="LiveStreaming">
            <div className="space-y-8">
                {/* Hero Header */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-orange-600 p-8 text-white">
                    <div className="absolute inset-0 opacity-20">
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
                            className="absolute -top-24 -right-24 w-96 h-96 rounded-full border border-white/20"
                        />
                        <motion.div
                            animate={{ rotate: -360 }}
                            transition={{ duration: 45, repeat: Infinity, ease: 'linear' }}
                            className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full border border-white/20"
                        />
                    </div>

                    <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <motion.div
                                    animate={{ scale: [1, 1.1, 1] }}
                                    transition={{ duration: 2, repeat: Infinity }}
                                    className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center"
                                >
                                    <Radio className="h-6 w-6" />
                                </motion.div>
                                <div>
                                    <h1 className="text-3xl font-bold">{t('title')}</h1>
                                    <p className="text-white/80">{t('subtitle')}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 mt-4">
                                {liveStreams.length > 0 && (
                                    <Badge className="bg-white/20 text-white border-white/30 gap-2">
                                        <span className="relative flex h-2 w-2">
                                            <span className="animate-ping absolute h-full w-full rounded-full bg-green-400" />
                                            <span className="relative rounded-full h-2 w-2 bg-green-500" />
                                        </span>
                                        {t('liveNow', { count: liveStreams.length })}
                                    </Badge>
                                )}
                                {scheduledStreams.length > 0 && (
                                    <Badge className="bg-white/20 text-white border-white/30 gap-1">
                                        <Calendar className="h-3 w-3" />
                                        {t('scheduled', { count: scheduledStreams.length })}
                                    </Badge>
                                )}
                            </div>
                        </div>

                        <Button
                            size="lg"
                            onClick={handleGoLive}
                            className="bg-white text-red-600 hover:bg-white/90 gap-2 shadow-xl"
                        >
                            <Video className="h-5 w-5" />
                            {t('startStreaming')}
                        </Button>
                    </div>
                </div>

                {/* Search & Filters */}
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={t('search')}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                    <CategoryFilter selected={selectedCategory} onSelect={setSelectedCategory} />
                </div>

                {/* Featured Stream */}
                {liveStreams.length > 0 && (
                    <section>
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-red-500" />
                            {t('featured')}
                        </h2>
                        <StreamCard
                            stream={liveStreams[0]}
                            onJoin={() => handleJoinStream(liveStreams[0].id)}
                            variant="featured"
                        />
                    </section>
                )}

                {/* Live Now */}
                {liveStreams.length > 1 && (
                    <section>
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                            <span className="relative flex h-3 w-3">
                                <span className="animate-ping absolute h-full w-full rounded-full bg-red-400" />
                                <span className="relative rounded-full h-3 w-3 bg-red-500" />
                            </span>
                            {t('liveNowTitle')}
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {liveStreams.slice(1).map((stream) => (
                                <StreamCard
                                    key={stream.id}
                                    stream={stream}
                                    onJoin={() => handleJoinStream(stream.id)}
                                />
                            ))}
                        </div>
                    </section>
                )}

                {/* Scheduled */}
                {scheduledStreams.length > 0 && (
                    <section>
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                            <Calendar className="h-5 w-5 text-amber-500" />
                            {t('comingUp')}
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {scheduledStreams.map((stream) => (
                                <StreamCard
                                    key={stream.id}
                                    stream={stream}
                                    onJoin={() => handleJoinStream(stream.id)}
                                />
                            ))}
                        </div>
                    </section>
                )}

                {/* Empty state */}
                {filteredStreams.length === 0 && !isLoading && (
                    <Card className="py-12 text-center">
                        <Radio className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                        <h3 className="text-lg font-semibold mb-2">{t('none')}</h3>
                        <p className="text-muted-foreground mb-4">
                            {t('beFirst')}
                        </p>
                        <Button onClick={handleGoLive} className="gap-2">
                            <Video className="h-4 w-4" />
                            {t('startStreaming')}
                        </Button>
                    </Card>
                )}

                {/* Go Live FAB */}
                <GoLiveButton onClick={handleGoLive} />
            </div>
        </RoleBasedGuard>
    );
}
