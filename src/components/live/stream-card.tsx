'use client';

import { useLocale, useTranslations } from 'next-intl';
import { dateLocale } from '@/i18n/dates';
import {
    LiveStream,
    StreamCategory,
    formatViewerCount,
    getCategoryConfig,
    getRelativeTime,
} from '@/types/live';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    Eye,
    Play,
    Clock,
    Calendar,
    Shield,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface StreamCardProps {
    stream: LiveStream;
    onJoin: () => void;
    variant?: 'default' | 'featured' | 'mini';
}

// Live indicator pulse
function LivePulse() {
    const t = useTranslations('live');
    return (
        <div className="absolute top-3 left-3 z-10">
            <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-red-500 text-white text-xs font-semibold"
            >
                <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute h-full w-full rounded-full bg-white opacity-75" />
                    <span className="relative rounded-full h-2 w-2 bg-white" />
                </span>
                {t('liveBadge')}
            </motion.div>
        </div>
    );
}

// Viewer count badge
function ViewerBadge({ count }: { count: number }) {
    return (
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1 px-2 py-1 rounded-md bg-black/60 backdrop-blur-sm text-white text-xs">
            <Eye className="h-3 w-3" />
            {formatViewerCount(count)}
        </div>
    );
}

export function StreamCard({ stream, onJoin, variant = 'default' }: StreamCardProps) {
    const t = useTranslations('live');
    const tcat = useTranslations('live.categories');
    const locale = useLocale();
    const categoryConfig = getCategoryConfig(stream.category);
    const categoryLabel = tcat.has(stream.category) ? tcat(stream.category) : categoryConfig.label;
    const isLive = stream.status === 'live';
    const isScheduled = stream.status === 'scheduled';

    if (variant === 'mini') {
        return (
            <motion.div
                whileHover={{ scale: 1.02 }}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-all cursor-pointer"
                onClick={onJoin}
            >
                <div className="relative w-24 h-14 rounded-lg overflow-hidden bg-gradient-to-br from-gray-800 to-gray-900 shrink-0">
                    {isLive && (
                        <div className="absolute top-1 left-1 px-1.5 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded">
                            {t('liveBadge')}
                        </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Avatar className="h-8 w-8">
                            <AvatarImage src={stream.host.photoURL} />
                            <AvatarFallback className="text-xs">{stream.host.displayName[0]}</AvatarFallback>
                        </Avatar>
                    </div>
                </div>
                <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{stream.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{stream.host.displayName}</p>
                </div>
                {isLive && (
                    <Badge variant="secondary" className="text-xs shrink-0">
                        <Eye className="h-3 w-3 mr-1" />
                        {formatViewerCount(stream.viewerCount)}
                    </Badge>
                )}
            </motion.div>
        );
    }

    if (variant === 'featured') {
        return (
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4 }}
            >
                <Card className="overflow-hidden hover:shadow-xl transition-all">
                    {/* Thumbnail */}
                    <div className="relative aspect-video bg-gradient-to-br from-violet-900 via-purple-900 to-indigo-900">
                        {isLive && <LivePulse />}
                        {isLive && <ViewerBadge count={stream.viewerCount} />}

                        {/* Gradient overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                        {/* Host avatar */}
                        <div className="absolute inset-0 flex items-center justify-center">
                            <motion.div
                                animate={isLive ? { scale: [1, 1.05, 1] } : {}}
                                transition={{ duration: 2, repeat: Infinity }}
                            >
                                <Avatar className="h-24 w-24 ring-4 ring-white/20 shadow-2xl">
                                    <AvatarImage src={stream.host.photoURL} />
                                    <AvatarFallback className="text-3xl bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                        {stream.host.displayName[0]}
                                    </AvatarFallback>
                                </Avatar>
                            </motion.div>
                        </div>

                        {/* Play button overlay */}
                        <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={onJoin}
                            className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity bg-black/40"
                        >
                            <div className="h-16 w-16 rounded-full bg-white/90 flex items-center justify-center shadow-xl">
                                <Play className="h-8 w-8 text-gray-900 ml-1" />
                            </div>
                        </motion.button>

                        {/* Category badge */}
                        <div className="absolute bottom-3 left-3">
                            <Badge
                                style={{ backgroundColor: `${categoryConfig.color}`, color: 'white' }}
                            >
                                {categoryConfig.icon} {categoryLabel}
                            </Badge>
                        </div>
                    </div>

                    {/* Content */}
                    <CardContent className="p-4">
                        <h3 className="font-semibold text-lg mb-2 line-clamp-1">{stream.title}</h3>
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{stream.description}</p>

                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Avatar className="h-8 w-8">
                                    <AvatarImage src={stream.host.photoURL} />
                                    <AvatarFallback>{stream.host.displayName[0]}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="text-sm font-medium flex items-center gap-1">
                                        {stream.host.displayName}
                                        {stream.host.isVerified && <Shield className="h-3 w-3 text-blue-500" />}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {t('followers', { count: formatViewerCount(stream.host.followers) })}
                                    </p>
                                </div>
                            </div>

                            <Button onClick={onJoin} className="gap-2">
                                <Play className="h-4 w-4" />
                                {isLive ? t('watchNow') : t('setReminder')}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        );
    }

    // Default card
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
        >
            <Card className="overflow-hidden hover:shadow-lg transition-all cursor-pointer" onClick={onJoin}>
                {/* Thumbnail */}
                <div className="relative aspect-video bg-gradient-to-br from-gray-800 to-gray-900">
                    {isLive && <LivePulse />}
                    {isLive && <ViewerBadge count={stream.viewerCount} />}

                    {isScheduled && (
                        <div className="absolute top-3 left-3 z-10 flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500 text-white text-xs font-semibold">
                            <Calendar className="h-3 w-3" />
                            {stream.scheduledAt && format(stream.scheduledAt, 'MMM d, h:mm a', { locale: dateLocale(locale) })}
                        </div>
                    )}

                    {/* Host avatar */}
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Avatar className="h-16 w-16 ring-2 ring-white/20">
                            <AvatarImage src={stream.host.photoURL} />
                            <AvatarFallback className="text-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                {stream.host.displayName[0]}
                            </AvatarFallback>
                        </Avatar>
                    </div>

                    {/* Category */}
                    <div className="absolute bottom-2 left-2">
                        <Badge
                            variant="secondary"
                            className="text-xs backdrop-blur-sm"
                            style={{ backgroundColor: `${categoryConfig.color}20`, color: categoryConfig.color }}
                        >
                            {categoryConfig.icon} {categoryLabel}
                        </Badge>
                    </div>
                </div>

                {/* Content */}
                <CardContent className="p-3">
                    <h4 className="font-medium text-sm line-clamp-1 mb-1">{stream.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{stream.host.displayName}</span>
                        {stream.host.isVerified && <Shield className="h-3 w-3 text-blue-500" />}
                    </div>
                    {isLive && (
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                                <Eye className="h-3 w-3" />
                                {t('watching', { count: formatViewerCount(stream.viewerCount) })}
                            </span>
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
}
