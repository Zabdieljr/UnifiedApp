'use client';

import { useState, useRef } from 'react';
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
} from '@/components/ui/dropdown-menu';
import {
    Mic,
    MicOff,
    Hand,
    Crown,
    Sparkles,
    MoreHorizontal,
    UserMinus,
    Volume2,
    VolumeX,
    ArrowDown,
    UserPlus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface ParticipantGridProps {
    speakers: RoomParticipant[];
    listeners: RoomParticipant[];
    handRaises: HandRaise[];
    isHost: boolean;
    onPromoteToSpeaker?: (userId: string) => void;
    onDemoteToListener?: (userId: string) => void;
    onMuteParticipant?: (userId: string, mute: boolean) => void;
    onRemoveParticipant?: (userId: string) => void;
    onInviteClick?: () => void;
    currentUserId?: string;
}

// Circular stage layout for speakers
function SpeakerStage({
    speakers,
    currentUserId,
    isHost = false,
    onMuteParticipant,
    onDemoteToListener,
    onRemoveParticipant,
    onInviteClick,
}: {
    speakers: RoomParticipant[];
    currentUserId?: string;
    isHost?: boolean;
    onMuteParticipant?: (userId: string, mute: boolean) => void;
    onDemoteToListener?: (userId: string) => void;
    onRemoveParticipant?: (userId: string) => void;
    onInviteClick?: () => void;
}) {
    const getPosition = (index: number, total: number) => {
        if (total === 1) return { x: 50, y: 50 }; // Center for single speaker
        if (total === 2) {
            return index === 0 ? { x: 35, y: 50 } : { x: 65, y: 50 };
        }
        if (total <= 4) {
            const positions = [
                { x: 35, y: 35 }, { x: 65, y: 35 },
                { x: 35, y: 65 }, { x: 65, y: 65 },
            ];
            return positions[index];
        }
        // Circular arrangement for 5+ speakers
        const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
        const radius = 35;
        return {
            x: 50 + radius * Math.cos(angle),
            y: 50 + radius * Math.sin(angle),
        };
    };

    return (
        <div className="relative w-full aspect-square max-w-[500px] mx-auto mb-8">
            {/* Background glowing orb */}
            <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                    animate={{
                        scale: [1, 1.1, 1],
                        opacity: [0.3, 0.5, 0.3],
                    }}
                    transition={{ duration: 3, repeat: Infinity }}
                    className="w-48 h-48 rounded-full bg-gradient-to-r from-violet-500/30 to-purple-500/30 blur-3xl"
                />
            </div>

            {/* Stage ring */}
            <div className="absolute inset-8 rounded-full border-2 border-dashed border-muted-foreground/20" />

            {/* Invite button on the stage ring - only visible to hosts */}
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
                    Invite
                </motion.button>
            )}

            {/* Speakers */}
            <AnimatePresence mode="popLayout">
                {speakers.map((speaker, index) => {
                    const pos = getPosition(index, speakers.length);
                    const isCurrentUser = speaker.userId === currentUserId;

                    return (
                        <motion.div
                            key={speaker.userId}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                            className="absolute transform -translate-x-1/2 -translate-y-1/2"
                            style={{
                                left: `${pos.x}%`,
                                top: `${pos.y}%`,
                            }}
                        >
                            <SpeakerAvatar
                                participant={speaker}
                                size="lg"
                                isCurrentUser={isCurrentUser}
                                isHost={isHost}
                                onMute={onMuteParticipant ? (mute) => onMuteParticipant(speaker.userId, mute) : undefined}
                                onDemote={onDemoteToListener ? () => onDemoteToListener(speaker.userId) : undefined}
                                onRemove={onRemoveParticipant ? () => onRemoveParticipant(speaker.userId) : undefined}
                            />
                        </motion.div>
                    );
                })}
            </AnimatePresence>
        </div>
    );
}

// Enhanced speaker avatar with audio visualization and host controls
function SpeakerAvatar({
    participant,
    size = 'lg',
    isCurrentUser = false,
    isHost = false,
    onMute,
    onDemote,
    onRemove,
}: {
    participant: RoomParticipant;
    size?: 'md' | 'lg' | 'xl';
    isCurrentUser?: boolean;
    isHost?: boolean;
    onMute?: (mute: boolean) => void;
    onDemote?: () => void;
    onRemove?: () => void;
}) {
    const sizeClasses = {
        md: 'h-16 w-16',
        lg: 'h-20 w-20',
        xl: 'h-24 w-24',
    };

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    // Don't show moderation controls for the host themselves
    const showControls = isHost && !participant.isHost;

    const avatarContent = (
        <div className="relative group">
            {/* Speaking ripple effect */}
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

            {/* Avatar */}
            <motion.div
                whileHover={{ scale: 1.05 }}
                className="relative"
            >
                <Avatar className={cn(
                    sizeClasses[size],
                    "ring-4 transition-all cursor-pointer",
                    participant.isSpeaking && !participant.isMuted
                        ? "ring-green-500 shadow-lg shadow-green-500/50"
                        : participant.isMuted
                            ? "ring-red-500/50 grayscale-[30%]"
                            : "ring-background"
                )}>
                    <AvatarImage src={participant.photoURL} />
                    <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-lg">
                        {getInitials(participant.displayName)}
                    </AvatarFallback>
                </Avatar>

                {/* Mic indicator */}
                <div className={cn(
                    "absolute -bottom-1 right-1/2 transform translate-x-1/2",
                    "h-6 w-6 rounded-full flex items-center justify-center",
                    participant.isMuted
                        ? "bg-red-500"
                        : participant.isSpeaking
                            ? "bg-green-500 animate-pulse"
                            : "bg-gray-600"
                )}>
                    {participant.isMuted ? (
                        <MicOff className="h-3 w-3 text-white" />
                    ) : (
                        <Mic className="h-3 w-3 text-white" />
                    )}
                </div>

                {/* Host crown */}
                {participant.isHost && (
                    <motion.div
                        initial={{ y: -10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="absolute -top-4 left-1/2 transform -translate-x-1/2"
                    >
                        <Crown className="h-5 w-5 text-amber-400 drop-shadow-lg" />
                    </motion.div>
                )}

                {/* Host controls indicator */}
                {showControls && (
                    <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreHorizontal className="h-3 w-3 text-primary-foreground" />
                    </div>
                )}

                {/* Current user indicator */}
                {isCurrentUser && (
                    <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2">
                        <Badge variant="secondary" className="text-xs">You</Badge>
                    </div>
                )}
            </motion.div>

            {/* Name */}
            <p className="text-center text-sm font-medium mt-3 max-w-[80px] truncate">
                {participant.displayName.split(' ')[0]}
            </p>
        </div>
    );

    // If host and not the speaker's own avatar, show dropdown
    if (showControls) {
        return (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    {avatarContent}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="center" className="w-48">
                    <DropdownMenuItem onClick={() => onMute?.(!participant.isMuted)}>
                        {participant.isMuted ? (
                            <><Volume2 className="h-4 w-4 mr-2" /> Unmute</>) : (
                            <><VolumeX className="h-4 w-4 mr-2" /> Mute</>)}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onDemote}>
                        <ArrowDown className="h-4 w-4 mr-2" />
                        Move to Listener
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={onRemove} className="text-destructive focus:text-destructive">
                        <UserMinus className="h-4 w-4 mr-2" />
                        Remove from Room
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        );
    }

    // Regular tooltip for non-hosts or own avatar
    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    {avatarContent}
                </TooltipTrigger>
                <TooltipContent>
                    <div className="space-y-1">
                        <p className="font-semibold">{participant.displayName}</p>
                        <p className="text-xs text-muted-foreground">
                            {participant.isHost ? 'Host' : 'Speaker'}
                            {participant.isMuted && ' • Muted'}
                        </p>
                    </div>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

// Listeners section (smaller avatars in a grid)
function ListenerSection({
    listeners,
    maxDisplay = 12,
}: {
    listeners: RoomParticipant[];
    maxDisplay?: number;
}) {
    const displayedListeners = listeners.slice(0, maxDisplay);
    const remainingCount = listeners.length - maxDisplay;

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-muted-foreground">
                    Listeners ({listeners.length})
                </h4>
            </div>

            <div className="flex flex-wrap gap-3">
                <AnimatePresence mode="popLayout">
                    {displayedListeners.map((listener, i) => (
                        <motion.div
                            key={listener.userId}
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={{ delay: i * 0.02 }}
                            className="relative"
                        >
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
                                    <TooltipContent>
                                        <p>{listener.displayName}</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>

                            {/* Hand raised indicator */}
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
                        </motion.div>
                    ))}
                </AnimatePresence>

                {remainingCount > 0 && (
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                        <span className="text-xs text-muted-foreground">+{remainingCount}</span>
                    </div>
                )}
            </div>
        </div>
    );
}

export function ParticipantGrid({
    speakers,
    listeners,
    handRaises,
    isHost,
    onPromoteToSpeaker,
    onDemoteToListener,
    onMuteParticipant,
    onRemoveParticipant,
    onInviteClick,
    currentUserId,
}: ParticipantGridProps) {
    return (
        <div className="space-y-8">
            {/* Speaker Stage */}
            <SpeakerStage
                speakers={speakers}
                currentUserId={currentUserId}
                isHost={isHost}
                onMuteParticipant={onMuteParticipant}
                onDemoteToListener={onDemoteToListener}
                onRemoveParticipant={onRemoveParticipant}
                onInviteClick={onInviteClick}
            />

            {/* Divider */}
            <div className="flex items-center gap-4 px-4">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground uppercase tracking-wider">Audience</span>
                <div className="flex-1 h-px bg-border" />
            </div>

            {/* Listeners */}
            <ListenerSection listeners={listeners} maxDisplay={24} />

            {/* Hand Raises Queue (for hosts) */}
            {isHost && handRaises.length > 0 && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                    <div className="flex items-center gap-2 mb-3">
                        <Hand className="h-4 w-4 text-amber-500" />
                        <span className="text-sm font-medium">Hand Raises ({handRaises.length})</span>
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
                                    Invite
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
