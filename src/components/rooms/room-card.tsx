'use client';

import { LiveRoom, RoomParticipant, ROOM_CATEGORIES, getRoomStatusColor } from '@/types/rooms';
import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    Users,
    Mic,
    MicOff,
    Radio,
    Clock,
    ChevronRight,
    Sparkles,
    Headphones,
    Lock,
    UserPlus,
    Loader2,
    CheckCircle,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useState, useEffect } from 'react';

interface RoomCardProps {
    room: LiveRoom;
    onJoin?: () => void;
    onRequestJoin?: () => void;
    currentUserId?: string;
    className?: string;
}

// Live pulse animation for active rooms
function LivePulse() {
    return (
        <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
        </span>
    );
}

// Participant avatar with speaking animation
function ParticipantAvatar({
    participant,
    size = 'md',
    showSpeaking = true,
}: {
    participant: RoomParticipant;
    size?: 'sm' | 'md' | 'lg';
    showSpeaking?: boolean;
}) {
    const sizeClasses = {
        sm: 'h-8 w-8',
        md: 'h-10 w-10',
        lg: 'h-14 w-14',
    };

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <div className="relative">
            <motion.div
                animate={showSpeaking && participant.isSpeaking ? {
                    scale: [1, 1.05, 1],
                    boxShadow: [
                        '0 0 0 0px rgba(16, 185, 129, 0.4)',
                        '0 0 0 4px rgba(16, 185, 129, 0.2)',
                        '0 0 0 0px rgba(16, 185, 129, 0.4)',
                    ],
                } : {}}
                transition={{ duration: 0.5, repeat: Infinity }}
                className="rounded-full"
            >
                <Avatar className={cn(
                    sizeClasses[size],
                    participant.isSpeaking && "ring-2 ring-green-500",
                    participant.isMuted && "opacity-70"
                )}>
                    <AvatarImage src={participant.photoURL} />
                    <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-xs">
                        {getInitials(participant.displayName)}
                    </AvatarFallback>
                </Avatar>
            </motion.div>

            {/* Mic status indicator */}
            {participant.role !== 'listener' && (
                <div className={cn(
                    "absolute -bottom-1 -right-1 h-5 w-5 rounded-full flex items-center justify-center",
                    participant.isMuted
                        ? "bg-red-500"
                        : participant.isSpeaking
                            ? "bg-green-500"
                            : "bg-gray-500"
                )}>
                    {participant.isMuted ? (
                        <MicOff className="h-3 w-3 text-white" />
                    ) : (
                        <Mic className="h-3 w-3 text-white" />
                    )}
                </div>
            )}

            {/* Host badge */}
            {participant.isHost && (
                <div className="absolute -top-1 -right-1">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                </div>
            )}
        </div>
    );
}

// Audio wave visualization
function AudioWaves({ intensity = 0.5 }: { intensity?: number }) {
    return (
        <div className="flex items-end gap-0.5 h-4">
            {[0.4, 0.7, 1, 0.7, 0.4].map((height, i) => (
                <motion.div
                    key={i}
                    className="w-1 rounded-full bg-gradient-to-t from-green-400 to-emerald-500"
                    animate={{
                        height: [`${height * 30 * intensity}%`, `${height * 100 * intensity}%`, `${height * 30 * intensity}%`],
                    }}
                    transition={{
                        duration: 0.5,
                        repeat: Infinity,
                        delay: i * 0.1,
                        ease: 'easeInOut',
                    }}
                />
            ))}
        </div>
    );
}

// Duration counter
function DurationCounter({ startedAt }: { startedAt: Date }) {
    const [duration, setDuration] = useState('0:00');

    useEffect(() => {
        const updateDuration = () => {
            const now = new Date();
            const diff = Math.floor((now.getTime() - startedAt.getTime()) / 1000);
            const hours = Math.floor(diff / 3600);
            const mins = Math.floor((diff % 3600) / 60);
            const secs = diff % 60;

            if (hours > 0) {
                setDuration(`${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
            } else {
                setDuration(`${mins}:${secs.toString().padStart(2, '0')}`);
            }
        };

        updateDuration();
        const interval = setInterval(updateDuration, 1000);
        return () => clearInterval(interval);
    }, [startedAt]);

    return <span>{duration}</span>;
}

export function RoomCard({ room, onJoin, onRequestJoin, currentUserId, className }: RoomCardProps) {
    const t = useTranslations('rooms');
    const tcat = useTranslations('rooms.categories');
    const category = ROOM_CATEGORIES.find(c => c.id === room.category?.id);
    const isLive = room.status === 'live';
    const isPrivate = room.visibility === 'invite_only';
    const isInvited = currentUserId && (room.invitedUsers || []).includes(currentUserId);
    const hasPendingRequest = Boolean(currentUserId && (room.joinRequests || []).some(
        r => r.userId === currentUserId && r.status === 'pending'
    ));
    const hasApprovedRequest = Boolean(currentUserId && (room.joinRequests || []).some(
        r => r.userId === currentUserId && r.status === 'approved'
    ));
    // Can join if: not private, OR invited, OR host, OR just approved
    const canJoinDirectly = !isPrivate || isInvited || currentUserId === room.hostId || hasApprovedRequest;
    const activeSpeakers = room.speakers.filter(s => s.isSpeaking);
    const displayParticipants = [...room.speakers, ...room.listeners.slice(0, 3)];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            transition={{ duration: 0.3 }}
            className="min-w-0"
        >
            <Card className={cn(
                "overflow-hidden transition-all duration-300",
                "hover:shadow-xl hover:shadow-primary/10",
                isLive && "border-green-500/30 bg-gradient-to-br from-green-500/5 via-transparent to-emerald-500/5",
                className
            )}>
                <CardContent className="p-5">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex-1 min-w-0">
                            {/* Category & Status */}
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                                {category && (
                                    <Badge
                                        variant="secondary"
                                        className="text-xs"
                                        style={{ backgroundColor: `${category.color}20`, color: category.color }}
                                    >
                                        {category.emoji} {tcat.has(category.id) ? tcat(category.id) : category.name}
                                    </Badge>
                                )}
                                {isLive && (
                                    <Badge variant="secondary" className="bg-green-500/20 text-green-600 gap-1">
                                        <LivePulse />
                                        {t('live')}
                                    </Badge>
                                )}
                                {isPrivate && (
                                    <Badge variant="secondary" className="bg-amber-500/20 text-amber-600 gap-1">
                                        <Lock className="h-3 w-3" />
                                        {t('inviteOnlyBadge')}
                                    </Badge>
                                )}
                            </div>

                            {/* Title */}
                            <h3 className="font-semibold text-lg leading-tight line-clamp-2 mb-1 break-words">
                                {room.title}
                            </h3>

                            {/* Host info */}
                            <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
                                <Avatar className="h-5 w-5">
                                    <AvatarImage src={room.hostPhotoURL} />
                                    <AvatarFallback className="text-xs bg-primary/20">
                                        {room.hostName.charAt(0)}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="truncate">{room.hostName}</span>
                                {isLive && room.startedAt && (
                                    <>
                                        <span>•</span>
                                        <Clock className="h-3 w-3" />
                                        <DurationCounter startedAt={room.startedAt} />
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Audio indicator */}
                        {isLive && activeSpeakers.length > 0 && (
                            <div className="ml-4">
                                <AudioWaves intensity={activeSpeakers[0]?.speakingIntensity || 0.5} />
                            </div>
                        )}
                    </div>

                    {/* Speakers section */}
                    {room.speakers.length > 0 && (
                        <div className="mb-4">
                            <div className="text-xs text-muted-foreground mb-2">{t('speakers')}</div>
                            <div className="flex items-center gap-2">
                                <TooltipProvider>
                                    {room.speakers.slice(0, 5).map((speaker, i) => (
                                        <Tooltip key={speaker.userId}>
                                            <TooltipTrigger asChild>
                                                <motion.div
                                                    initial={{ scale: 0, opacity: 0 }}
                                                    animate={{ scale: 1, opacity: 1 }}
                                                    transition={{ delay: i * 0.05 }}
                                                >
                                                    <ParticipantAvatar participant={speaker} size="md" />
                                                </motion.div>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p className="font-medium">{speaker.displayName}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {speaker.isHost ? 'Host' : 'Speaker'}
                                                </p>
                                            </TooltipContent>
                                        </Tooltip>
                                    ))}
                                </TooltipProvider>
                                {room.speakers.length > 5 && (
                                    <span className="text-xs text-muted-foreground">
                                        +{room.speakers.length - 5}
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/50">
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                                <Users className="h-4 w-4" />
                                <span>{room.totalParticipants}</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <Headphones className="h-4 w-4" />
                                <span>{room.listeners.length}</span>
                            </div>
                        </div>

                        <Button
                            onClick={canJoinDirectly ? onJoin : hasPendingRequest ? undefined : onRequestJoin}
                            disabled={hasPendingRequest && !canJoinDirectly}
                            className={cn(
                                "gap-2",
                                isLive && canJoinDirectly
                                    ? hasApprovedRequest
                                        ? "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 ring-2 ring-green-400 ring-offset-2 ring-offset-background animate-pulse"
                                        : "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                                    : hasPendingRequest
                                        ? "bg-muted text-muted-foreground cursor-not-allowed"
                                        : isPrivate && !canJoinDirectly
                                            ? "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                                            : "bg-primary"
                            )}
                        >
                            {isLive ? (
                                canJoinDirectly ? (
                                    hasApprovedRequest ? (
                                        <>
                                            <CheckCircle className="h-4 w-4" />
                                            {t('acceptedJoin')}
                                        </>
                                    ) : (
                                        <>
                                            <Radio className="h-4 w-4" />
                                            {t('joinRoom')}
                                        </>
                                    )
                                ) : hasPendingRequest ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        {t('requestPending')}
                                    </>
                                ) : (
                                    <>
                                        <UserPlus className="h-4 w-4" />
                                        {t('askToJoin')}
                                    </>
                                )
                            ) : (
                                <>
                                    <Clock className="h-4 w-4" />
                                    {t('remindMe')}
                                </>
                            )}
                            {(!hasPendingRequest || canJoinDirectly) && <ChevronRight className="h-4 w-4" />}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}

// Export participant avatar for reuse
export { ParticipantAvatar, AudioWaves, LivePulse };
