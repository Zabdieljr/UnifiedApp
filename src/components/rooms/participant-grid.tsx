'use client';

import { useState, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { RoomParticipant, HandRaise, ROOM_REACTIONS } from '@/types/rooms';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
    Mic,
    MicOff,
    Hand,
    Crown,
    Shield,
    Sparkles,
    MoreHorizontal,
    UserMinus,
    Volume2,
    VolumeX,
    ArrowDown,
    UserPlus,
    ShieldCheck,
    ShieldOff,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface ParticipantGridProps {
    speakers: RoomParticipant[];
    listeners: RoomParticipant[];
    /** userId → live camera stream for speakers whose camera is on */
    videoStreams?: Map<string, MediaStream>;
    /** Room branding accent color (idle avatar rings) */
    accentColor?: string;
    handRaises: HandRaise[];
    isHost: boolean;
    isModerator?: boolean;
    moderatorIds?: string[];
    onPromoteToSpeaker?: (userId: string) => void;
    onDemoteToListener?: (userId: string) => void;
    onMuteParticipant?: (userId: string, mute: boolean) => void;
    onRemoveParticipant?: (userId: string) => void;
    onAssignModerator?: (userId: string) => void;
    onRemoveModerator?: (userId: string) => void;
    onInviteClick?: () => void;
    currentUserId?: string;
}

// ── Speaker avatar with controls ───────────────────────────────────────────
function SpeakerVideo({ stream, isCurrentUser }: { stream: MediaStream; isCurrentUser: boolean }) {
    const ref = useRef<HTMLVideoElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (el && el.srcObject !== stream) {
            el.srcObject = stream;
            el.play().catch(() => {});
        }
    }, [stream]);
    return (
        <video
            ref={ref}
            autoPlay
            playsInline
            muted
            // Mirror the local user's own camera like every video app does
            className={cn('h-full w-full rounded-full object-cover', isCurrentUser && 'scale-x-[-1]')}
        />
    );
}

function SpeakerAvatar({
    participant,
    size = 'lg',
    isCurrentUser = false,
    isHost = false,
    isModerator = false,
    isParticipantModerator = false,
    isParticipantHost = false,
    canModerate = false,  // isHost || isModerator
    videoStream = null,
    accentColor,
    onMute,
    onDemote,
    onRemove,
    onAssignModerator,
    onRemoveModerator,
}: {
    participant: RoomParticipant;
    size?: 'md' | 'lg' | 'xl';
    isCurrentUser?: boolean;
    isHost?: boolean;
    isModerator?: boolean;
    isParticipantModerator?: boolean;
    isParticipantHost?: boolean;
    canModerate?: boolean;
    videoStream?: MediaStream | null;
    accentColor?: string;
    onMute?: (mute: boolean) => void;
    onDemote?: () => void;
    onRemove?: () => void;
    onAssignModerator?: () => void;
    onRemoveModerator?: () => void;
}) {
    const t = useTranslations('room.people');
    // 'lg' is the on-stage speaker size — bumped ~30% (80px → 104px) so video/avatar reads bigger
    const sizeClasses = { md: 'h-16 w-16', lg: 'h-[104px] w-[104px]', xl: 'h-[124px] w-[124px]' };

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    // Show controls: canModerate AND target is not the host AND not yourself
    const showControls = canModerate && !isParticipantHost && !isCurrentUser;

    const avatarContent = (
        <div className="relative group">
            {/* Speaking ripple */}
            {participant.isSpeaking && !participant.isMuted && (
                <>
                    <motion.div
                        className="absolute inset-0 rounded-full bg-green-500/30"
                        animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                        transition={{ duration: 1, repeat: Infinity }}
                    />
                    <motion.div
                        className="absolute inset-0 rounded-full bg-green-500/20"
                        animate={{ scale: [1, 2, 1], opacity: [0.3, 0, 0.3] }}
                        transition={{ duration: 1, repeat: Infinity, delay: 0.3 }}
                    />
                </>
            )}

            <motion.div whileHover={{ scale: 1.05 }} className="relative">
                <Avatar
                    className={cn(
                        sizeClasses[size],
                        "ring-4 transition-all cursor-pointer",
                        participant.isSpeaking && !participant.isMuted
                            ? "ring-green-500 shadow-lg shadow-green-500/50"
                            : participant.isMuted
                                ? "ring-red-500/50 grayscale-[30%]"
                                : "ring-background"
                    )}
                    // Brand the idle ring with the room's accent color
                    style={accentColor && !participant.isSpeaking && !participant.isMuted
                        ? ({ ['--tw-ring-color' as any]: accentColor })
                        : undefined}
                >
                    <AvatarImage src={participant.photoURL} />
                    <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-lg">
                        {getInitials(participant.displayName)}
                    </AvatarFallback>
                    {videoStream && (
                        <div className="absolute inset-0 z-10">
                            <SpeakerVideo stream={videoStream} isCurrentUser={isCurrentUser} />
                        </div>
                    )}
                </Avatar>

                {/* Mic indicator */}
                <div className={cn(
                    "absolute -bottom-1 right-1/2 transform translate-x-1/2",
                    "h-6 w-6 rounded-full flex items-center justify-center",
                    participant.isMuted ? "bg-red-500" : participant.isSpeaking ? "bg-green-500 animate-pulse" : "bg-gray-600"
                )}>
                    {participant.isMuted
                        ? <MicOff className="h-3 w-3 text-white" />
                        : <Mic className="h-3 w-3 text-white" />
                    }
                </div>

                {/* Host crown */}
                {isParticipantHost && (
                    <motion.div
                        initial={{ y: -10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="absolute -top-4 left-1/2 transform -translate-x-1/2"
                    >
                        <Crown className="h-5 w-5 text-amber-400 drop-shadow-lg" />
                    </motion.div>
                )}

                {/* Moderator shield (non-host moderators only) */}
                {isParticipantModerator && !isParticipantHost && (
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-3 left-1/2 transform -translate-x-1/2"
                    >
                        <Shield className="h-4 w-4 text-blue-400 drop-shadow" />
                    </motion.div>
                )}

                {/* Controls indicator dot */}
                {showControls && (
                    <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreHorizontal className="h-3 w-3 text-primary-foreground" />
                    </div>
                )}

                {/* "You" badge */}
                {isCurrentUser && (
                    <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2">
                        <Badge variant="secondary" className="text-xs">{t('you')}</Badge>
                    </div>
                )}
            </motion.div>

            {/* Extra top gap for the current user so the "You" badge doesn't overlap the name */}
            <p className={cn(
                "text-center text-sm font-medium max-w-[7rem] truncate mx-auto",
                isCurrentUser ? "mt-8" : "mt-3",
            )}>
                {participant.displayName.split(' ')[0]}
            </p>
        </div>
    );

    if (showControls) {
        return (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>{avatarContent}</DropdownMenuTrigger>
                <DropdownMenuContent align="center" className="w-52">
                    <DropdownMenuLabel className="text-xs text-muted-foreground">
                        {participant.displayName}
                        {isParticipantModerator && (
                            <Badge variant="secondary" className="ml-2 text-xs py-0 h-4">{t('moderator')}</Badge>
                        )}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />

                    {/* Audio controls */}
                    <DropdownMenuItem onClick={() => onMute?.(!participant.isMuted)}>
                        {participant.isMuted
                            ? <><Volume2 className="h-4 w-4 mr-2" /> {t('unmute')}</>
                            : <><VolumeX className="h-4 w-4 mr-2" /> {t('mute')}</>
                        }
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onDemote}>
                        <ArrowDown className="h-4 w-4 mr-2" />
                        {t('moveToListener')}
                    </DropdownMenuItem>

                    {/* Moderator assignment — host only */}
                    {isHost && (
                        <>
                            <DropdownMenuSeparator />
                            {isParticipantModerator ? (
                                <DropdownMenuItem onClick={onRemoveModerator} className="text-blue-600 focus:text-blue-600">
                                    <ShieldOff className="h-4 w-4 mr-2" />
                                    {t('removeModerator')}
                                </DropdownMenuItem>
                            ) : (
                                <DropdownMenuItem onClick={onAssignModerator} className="text-blue-600 focus:text-blue-600">
                                    <ShieldCheck className="h-4 w-4 mr-2" />
                                    {t('makeModerator')}
                                </DropdownMenuItem>
                            )}
                        </>
                    )}

                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={onRemove} className="text-destructive focus:text-destructive">
                        <UserMinus className="h-4 w-4 mr-2" />
                        {t('removeFromRoom')}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        );
    }

    // Tooltip for non-controllable avatars
    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>{avatarContent}</TooltipTrigger>
                <TooltipContent>
                    <div className="space-y-1">
                        <p className="font-semibold">{participant.displayName}</p>
                        <p className="text-xs text-muted-foreground">
                            {isParticipantHost ? t('host') : isParticipantModerator ? t('moderator') : t('speaker')}
                            {participant.isMuted && t('mutedSuffix')}
                        </p>
                    </div>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

// ── Speaker stage (circular layout) ─────────────────────────────────────────
function SpeakerStage({
    speakers,
    currentUserId,
    videoStreams,
    accentColor,
    isHost = false,
    isModerator = false,
    moderatorIds = [],
    onMuteParticipant,
    onDemoteToListener,
    onRemoveParticipant,
    onAssignModerator,
    onRemoveModerator,
    onInviteClick,
}: {
    speakers: RoomParticipant[];
    currentUserId?: string;
    videoStreams?: Map<string, MediaStream>;
    accentColor?: string;
    isHost?: boolean;
    isModerator?: boolean;
    moderatorIds?: string[];
    onMuteParticipant?: (userId: string, mute: boolean) => void;
    onDemoteToListener?: (userId: string) => void;
    onRemoveParticipant?: (userId: string) => void;
    onAssignModerator?: (userId: string) => void;
    onRemoveModerator?: (userId: string) => void;
    onInviteClick?: () => void;
}) {
    const t = useTranslations('room.people');
    const getPosition = (index: number, total: number) => {
        if (total === 1) return { x: 50, y: 50 };
        if (total === 2) return index === 0 ? { x: 35, y: 50 } : { x: 65, y: 50 };
        if (total <= 4) {
            const positions = [
                { x: 35, y: 35 }, { x: 65, y: 35 },
                { x: 35, y: 65 }, { x: 65, y: 65 },
            ];
            return positions[index];
        }
        const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
        const radius = 35;
        return { x: 50 + radius * Math.cos(angle), y: 50 + radius * Math.sin(angle) };
    };

    const canModerate = isHost || isModerator;

    return (
        <div className="relative w-full aspect-square max-w-[500px] mx-auto mb-8">
            {/* Background glow */}
            <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                    animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
                    transition={{ duration: 3, repeat: Infinity }}
                    className="w-48 h-48 rounded-full bg-gradient-to-r from-violet-500/30 to-purple-500/30 blur-3xl"
                />
            </div>

            {/* Stage ring */}
            <div className="absolute inset-8 rounded-full border-2 border-dashed border-muted-foreground/20" />

            {/* Invite button — host only */}
            {isHost && onInviteClick && (
                <motion.button
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onInviteClick}
                    className="absolute bottom-12 left-1/2 transform -translate-x-1/2 z-10 flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-green-500 to-emerald-600 text-white text-sm font-medium shadow-lg hover:shadow-green-500/25 transition-shadow"
                >
                    <UserPlus className="h-4 w-4" />
                    {t('invite')}
                </motion.button>
            )}

            {/* Speakers */}
            <AnimatePresence mode="popLayout">
                {speakers.map((speaker, index) => {
                    const pos = getPosition(index, speakers.length);
                    const isCurrentUser = speaker.userId === currentUserId;
                    const isParticipantModerator = moderatorIds.includes(speaker.userId);

                    return (
                        <motion.div
                            key={speaker.userId}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                            className="absolute transform -translate-x-1/2 -translate-y-1/2"
                            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                        >
                            <SpeakerAvatar
                                participant={speaker}
                                size="lg"
                                isCurrentUser={isCurrentUser}
                                isHost={isHost}
                                isModerator={isModerator}
                                isParticipantModerator={isParticipantModerator}
                                isParticipantHost={speaker.isHost}
                                canModerate={canModerate}
                                videoStream={videoStreams?.get(speaker.userId) ?? null}
                                accentColor={accentColor}
                                onMute={onMuteParticipant ? (mute) => onMuteParticipant(speaker.userId, mute) : undefined}
                                onDemote={onDemoteToListener ? () => onDemoteToListener(speaker.userId) : undefined}
                                onRemove={onRemoveParticipant ? () => onRemoveParticipant(speaker.userId) : undefined}
                                onAssignModerator={onAssignModerator ? () => onAssignModerator(speaker.userId) : undefined}
                                onRemoveModerator={onRemoveModerator ? () => onRemoveModerator(speaker.userId) : undefined}
                            />
                        </motion.div>
                    );
                })}
            </AnimatePresence>
        </div>
    );
}

// ── Listener section ─────────────────────────────────────────────────────────
function ListenerSection({
    listeners,
    maxDisplay = 24,
    isHost = false,
    isModerator = false,
    onPromoteToSpeaker,
}: {
    listeners: RoomParticipant[];
    maxDisplay?: number;
    isHost?: boolean;
    isModerator?: boolean;
    onPromoteToSpeaker?: (userId: string) => void;
}) {
    const t = useTranslations('room.people');
    const displayed = listeners.slice(0, maxDisplay);
    const remaining = listeners.length - maxDisplay;
    const canModerate = isHost || isModerator;

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-muted-foreground">
                    {t('listeners', { count: listeners.length })}
                </h4>
            </div>

            <div className="flex flex-wrap gap-3">
                <AnimatePresence mode="popLayout">
                    {displayed.map((listener, i) => (
                        <motion.div
                            key={listener.userId}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={{ delay: i * 0.02 }}
                            className="relative"
                        >
                            {canModerate && onPromoteToSpeaker ? (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <div className="cursor-pointer">
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Avatar className="h-10 w-10 hover:ring-2 hover:ring-primary transition-all">
                                                            <AvatarImage src={listener.photoURL} />
                                                            <AvatarFallback className="bg-muted text-xs">
                                                                {getInitials(listener.displayName)}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                    </TooltipTrigger>
                                                    <TooltipContent><p>{listener.displayName}</p></TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                            {listener.hasRaisedHand && (
                                                <motion.div
                                                    initial={{ scale: 0 }}
                                                    animate={{ scale: 1, rotate: [0, 10, -10, 0] }}
                                                    transition={{ duration: 0.5 }}
                                                    className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-amber-500 flex items-center justify-center"
                                                >
                                                    <Hand className="h-3 w-3 text-white" />
                                                </motion.div>
                                            )}
                                        </div>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="center" className="w-44">
                                        <DropdownMenuLabel className="text-xs">{listener.displayName}</DropdownMenuLabel>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={() => onPromoteToSpeaker(listener.userId)}>
                                            <Sparkles className="h-4 w-4 mr-2" />
                                            {t('makeSpeaker')}
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            ) : (
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Avatar className="h-10 w-10 cursor-pointer hover:ring-2 hover:ring-primary transition-all">
                                                <AvatarImage src={listener.photoURL} />
                                                <AvatarFallback className="bg-muted text-xs">
                                                    {getInitials(listener.displayName)}
                                                </AvatarFallback>
                                            </Avatar>
                                        </TooltipTrigger>
                                        <TooltipContent><p>{listener.displayName}</p></TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            )}

                            {/* Hand raise indicator (non-moderator view) */}
                            {!canModerate && listener.hasRaisedHand && (
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1, rotate: [0, 10, -10, 0] }}
                                    transition={{ duration: 0.5 }}
                                    className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-amber-500 flex items-center justify-center"
                                >
                                    <Hand className="h-3 w-3 text-white" />
                                </motion.div>
                            )}
                        </motion.div>
                    ))}
                </AnimatePresence>

                {remaining > 0 && (
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                        <span className="text-xs text-muted-foreground">+{remaining}</span>
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Main exported component ───────────────────────────────────────────────────
export function ParticipantGrid({
    speakers,
    listeners,
    videoStreams,
    accentColor,
    handRaises,
    isHost,
    isModerator = false,
    moderatorIds = [],
    onPromoteToSpeaker,
    onDemoteToListener,
    onMuteParticipant,
    onRemoveParticipant,
    onAssignModerator,
    onRemoveModerator,
    onInviteClick,
    currentUserId,
}: ParticipantGridProps) {
    const t = useTranslations('room.people');
    const canModerate = isHost || isModerator;

    return (
        <div className="space-y-8">
            {/* Speaker Stage */}
            <SpeakerStage
                speakers={speakers}
                currentUserId={currentUserId}
                videoStreams={videoStreams}
                accentColor={accentColor}
                isHost={isHost}
                isModerator={isModerator}
                moderatorIds={moderatorIds}
                onMuteParticipant={onMuteParticipant}
                onDemoteToListener={onDemoteToListener}
                onRemoveParticipant={onRemoveParticipant}
                onAssignModerator={onAssignModerator}
                onRemoveModerator={onRemoveModerator}
                onInviteClick={onInviteClick}
            />

            {/* Divider */}
            <div className="flex items-center gap-4 px-4">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground uppercase tracking-wider">{t('audience')}</span>
                <div className="flex-1 h-px bg-border" />
            </div>

            {/* Listeners */}
            <ListenerSection
                listeners={listeners}
                maxDisplay={24}
                isHost={isHost}
                isModerator={isModerator}
                onPromoteToSpeaker={onPromoteToSpeaker}
            />

            {/* Hand Raises Queue — visible to host and moderators */}
            {canModerate && handRaises.length > 0 && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                    <div className="flex items-center gap-2 mb-3">
                        <Hand className="h-4 w-4 text-amber-500" />
                        <span className="text-sm font-medium">{t('handRaises', { count: handRaises.length })}</span>
                        {isModerator && !isHost && (
                            <Badge variant="secondary" className="text-xs">{t('moderatorView')}</Badge>
                        )}
                    </div>
                    <div className="space-y-2">
                        {handRaises.slice(0, 5).map((raise) => (
                            <div key={raise.userId} className="flex items-center justify-between p-2 rounded-lg bg-background/50">
                                <div className="flex items-center gap-2">
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={raise.photoURL} />
                                        <AvatarFallback className="text-xs">{raise.displayName.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="text-sm font-medium">{raise.displayName}</p>
                                        {raise.topic && (
                                            <p className="text-xs text-muted-foreground">{raise.topic}</p>
                                        )}
                                    </div>
                                </div>
                                <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => onPromoteToSpeaker?.(raise.userId)}
                                    className="gap-1"
                                >
                                    <Sparkles className="h-3 w-3" />
                                    {t('invite')}
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
