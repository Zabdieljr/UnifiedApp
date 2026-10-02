'use client';

import { useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { RoomControlsState, ROOM_REACTIONS } from '@/types/rooms';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    Mic,
    MicOff,
    Hand,
    LogOut,
    Users,
    MessageSquare,
    MoreHorizontal,
    Heart,
    Volume2,
    VolumeX,
    Share2,
    BarChart3,
    Video,
    VideoOff,
    ClipboardList,
    Palette,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface RoomControlsProps {
    isSpeaker: boolean;
    isHost: boolean;
    controls: RoomControlsState;
    onToggleMute: () => void;
    onToggleDeafen: () => void;
    onRaiseHand: () => void;
    onLeaveRoom: () => void;
    /** Overrides the leave button text (e.g. "End stream") */
    leaveLabel?: string;
    onReaction: (emoji: string) => void;
    onToggleParticipants: () => void;
    onToggleChat: () => void;
    onTogglePolls?: () => void;
    onToggleRecommendations?: () => void;
    onOpenWhiteboard?: () => void;
    onToggleCamera?: () => void;
    onShare?: () => void;
    participantCount: number;
    messageCount?: number;
    activePollCount?: number;
    recommendationCount?: number;
    isCameraOn?: boolean;
    /** Optional presenter control (screen/PDF sharing), rendered for speakers */
    presentControl?: ReactNode;
}

// Floating reaction animation
function FloatingReaction({
    emoji,
    onComplete,
}: {
    emoji: string;
    onComplete: () => void;
}) {
    return (
        <motion.div
            initial={{ y: 0, opacity: 1, scale: 0 }}
            animate={{ y: -100, opacity: 0, scale: 1.5 }}
            transition={{ duration: 2, ease: 'easeOut' }}
            onAnimationComplete={onComplete}
            className="absolute bottom-full left-1/2 -translate-x-1/2 text-3xl pointer-events-none"
        >
            {emoji}
        </motion.div>
    );
}

// Reaction picker
function ReactionPicker({
    onReaction,
    isOpen,
    onClose,
}: {
    onReaction: (emoji: string) => void;
    isOpen: boolean;
    onClose: () => void;
}) {
    const tr = useTranslations('room.reactions');
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0, y: 20, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 20, scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                    className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 bg-popover border rounded-2xl shadow-xl p-2"
                >
                    <div className="flex gap-1">
                        {ROOM_REACTIONS.map((reaction) => (
                            <TooltipProvider key={reaction.emoji}>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <button
                                            onClick={() => {
                                                onReaction(reaction.emoji);
                                                onClose();
                                            }}
                                            className="p-2 hover:bg-muted rounded-xl transition-all hover:scale-125 text-2xl"
                                        >
                                            {reaction.emoji}
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent>{tr.has(reaction.label) ? tr(reaction.label) : reaction.label}</TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        ))}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export function RoomControls({
    isSpeaker,
    isHost,
    controls,
    onToggleMute,
    onToggleDeafen,
    onRaiseHand,
    onLeaveRoom,
    leaveLabel,
    onReaction,
    onToggleParticipants,
    onToggleChat,
    onTogglePolls,
    onToggleRecommendations,
    onOpenWhiteboard,
    onToggleCamera,
    onShare,
    participantCount,
    messageCount = 0,
    activePollCount = 0,
    recommendationCount = 0,
    isCameraOn = false,
    presentControl,
}: RoomControlsProps) {
    const t = useTranslations('room.controls');
    const [showReactions, setShowReactions] = useState(false);
    const [floatingReactions, setFloatingReactions] = useState<{ id: number; emoji: string }[]>([]);

    const handleReaction = (emoji: string) => {
        const id = Date.now();
        setFloatingReactions((prev) => [...prev, { id, emoji }]);
        onReaction(emoji);
    };

    const removeFloatingReaction = (id: number) => {
        setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
    };

    return (
        <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            // Centered with flex (framer-motion's transform would override a translate-x), and the
            // buttons wrap onto two rows on small phones instead of running off the screen
            className="pointer-events-none fixed inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-2 md:bottom-6"
        >
            <div className="pointer-events-auto max-w-full bg-background/95 backdrop-blur-xl border rounded-2xl shadow-2xl px-3 py-2">
                <div className="flex flex-wrap items-center justify-center gap-2">
                    {/* Mic control (speakers only) */}
                    {isSpeaker && (
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant={controls.isMuted ? 'destructive' : 'default'}
                                        size="icon"
                                        onClick={onToggleMute}
                                        className={cn(
                                            "h-12 w-12 rounded-xl transition-all",
                                            !controls.isMuted && "bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                                        )}
                                    >
                                        {controls.isMuted ? (
                                            <MicOff className="h-5 w-5" />
                                        ) : (
                                            <Mic className="h-5 w-5" />
                                        )}
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    {controls.isMuted ? t('unmute') : t('mute')}
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    )}

                    {/* Camera toggle (speakers only) — podcast video */}
                    {isSpeaker && onToggleCamera && (
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant={isCameraOn ? 'default' : 'outline'}
                                        size="icon"
                                        onClick={onToggleCamera}
                                        className={cn(
                                            "h-12 w-12 rounded-xl transition-all",
                                            isCameraOn && "bg-gradient-to-br from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700"
                                        )}
                                    >
                                        {isCameraOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>{isCameraOn ? t('cameraOff') : t('cameraOn')}</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    )}

                    {/* Hand raise (listeners only) */}
                    {!isSpeaker && (
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant={controls.isHandRaised ? 'default' : 'outline'}
                                        size="icon"
                                        onClick={onRaiseHand}
                                        className={cn(
                                            "h-12 w-12 rounded-xl transition-all",
                                            controls.isHandRaised && "bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700"
                                        )}
                                    >
                                        <Hand className={cn(
                                            "h-5 w-5",
                                            controls.isHandRaised && "animate-bounce"
                                        )} />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    {controls.isHandRaised ? t('lowerHand') : t('raiseHand')}
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    )}

                    {/* Divider */}
                    <div className="w-px h-8 bg-border mx-1" />

                    {/* Deafen toggle */}
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant={controls.isDeafened ? 'destructive' : 'ghost'}
                                    size="icon"
                                    onClick={onToggleDeafen}
                                    className="h-10 w-10 rounded-xl"
                                >
                                    {controls.isDeafened ? (
                                        <VolumeX className="h-5 w-5" />
                                    ) : (
                                        <Volume2 className="h-5 w-5" />
                                    )}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                {controls.isDeafened ? t('undeafen') : t('deafen')}
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>

                    {/* Reactions */}
                    <div className="relative">
                        {/* Floating reactions */}
                        <AnimatePresence>
                            {floatingReactions.map((reaction) => (
                                <FloatingReaction
                                    key={reaction.id}
                                    emoji={reaction.emoji}
                                    onComplete={() => removeFloatingReaction(reaction.id)}
                                />
                            ))}
                        </AnimatePresence>

                        <ReactionPicker
                            onReaction={handleReaction}
                            isOpen={showReactions}
                            onClose={() => setShowReactions(false)}
                        />

                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => setShowReactions(!showReactions)}
                                        className="h-10 w-10 rounded-xl"
                                    >
                                        <Heart className="h-5 w-5" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>{t('reactions')}</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </div>

                    {/* Participants */}
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant={controls.showParticipants ? 'secondary' : 'ghost'}
                                    size="icon"
                                    onClick={onToggleParticipants}
                                    className="h-10 w-10 rounded-xl relative"
                                >
                                    <Users className="h-5 w-5" />
                                    <Badge
                                        variant="secondary"
                                        className="absolute -top-1 -right-1 h-5 min-w-5 px-1 text-xs"
                                    >
                                        {participantCount}
                                    </Badge>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t('participants')}</TooltipContent>
                        </Tooltip>
                    </TooltipProvider>

                    {/* Chat */}
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant={controls.showChat ? 'secondary' : 'ghost'}
                                    size="icon"
                                    onClick={onToggleChat}
                                    className="h-10 w-10 rounded-xl relative"
                                >
                                    <MessageSquare className="h-5 w-5" />
                                    {messageCount > 0 && (
                                        <Badge
                                            variant="destructive"
                                            className="absolute -top-1 -right-1 h-5 min-w-5 px-1 text-xs"
                                        >
                                            {messageCount > 99 ? '99+' : messageCount}
                                        </Badge>
                                    )}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t('chat')}</TooltipContent>
                        </Tooltip>
                    </TooltipProvider>

                    {/* Present (screen / PDF) — speakers only */}
                    {presentControl}

                    {/* Whiteboard — speakers only, its own button */}
                    {onOpenWhiteboard && (
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={onOpenWhiteboard}
                                        className="h-10 w-10 rounded-xl"
                                    >
                                        <Palette className="h-5 w-5" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>{t('whiteboard')}</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    )}

                    {/* Polls */}
                    {onTogglePolls && (
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={onTogglePolls}
                                        className="h-10 w-10 rounded-xl relative"
                                    >
                                        <BarChart3 className="h-5 w-5" />
                                        {activePollCount > 0 && (
                                            <Badge
                                                variant="secondary"
                                                className="absolute -top-1 -right-1 h-5 min-w-5 px-1 text-xs bg-green-500/20 text-green-600"
                                            >
                                                {activePollCount}
                                            </Badge>
                                        )}
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>{t('polls')}</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    )}

                    {/* Recommendations board */}
                    {onToggleRecommendations && (
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={onToggleRecommendations}
                                        className="h-10 w-10 rounded-xl relative"
                                    >
                                        <ClipboardList className="h-5 w-5" />
                                        {recommendationCount > 0 && (
                                            <Badge
                                                variant="secondary"
                                                className="absolute -top-1 -right-1 h-5 min-w-5 px-1 text-xs bg-amber-500/20 text-amber-600"
                                            >
                                                {recommendationCount}
                                            </Badge>
                                        )}
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>{t('recommendations')}</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    )}

                    {/* Share */}
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={onShare}
                                    className="h-10 w-10 rounded-xl"
                                >
                                    <Share2 className="h-5 w-5" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t('copyLink')}</TooltipContent>
                        </Tooltip>
                    </TooltipProvider>

                    {/* Divider */}
                    <div className="w-px h-8 bg-border mx-1" />

                    {/* Leave room */}
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="destructive"
                                    onClick={onLeaveRoom}
                                    aria-label={leaveLabel ?? (isHost ? t('endRoom') : t('leave'))}
                                    className="h-10 rounded-xl gap-2 px-4"
                                >
                                    <LogOut className="h-4 w-4" />
                                    <span className={isHost ? '' : 'hidden sm:inline'}>
                                        {leaveLabel ?? (isHost ? t('endRoom') : t('leave'))}
                                    </span>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                {leaveLabel ?? (isHost ? t('endRoom') : t('leaveQuietly'))}
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </div>
            </div>
        </motion.div>
    );
}
