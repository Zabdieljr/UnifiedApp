'use client';

import { useState, useEffect, useRef } from 'react';
import {
    LiveStream,
    StreamChatMessage,
    StreamReaction,
    STREAM_REACTIONS,
    formatViewerCount,
    formatStreamDuration,
    getCategoryConfig,
} from '@/types/live';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    Eye,
    Heart,
    Send,
    Maximize2,
    Minimize2,
    Volume2,
    VolumeX,
    Settings,
    Share2,
    MessageSquare,
    Users,
    ThumbsUp,
    Pin,
    Crown,
    Shield,
    X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface StreamPlayerProps {
    stream: LiveStream;
    isFullscreen?: boolean;
    onToggleFullscreen?: () => void;
    onClose?: () => void;
}

// Floating reaction animation
function FloatingReaction({ reaction, onComplete }: { reaction: string; onComplete: () => void }) {
    return (
        <motion.div
            initial={{ opacity: 1, y: 0, x: Math.random() * 100 - 50 }}
            animate={{ opacity: 0, y: -200, scale: 1.5 }}
            transition={{ duration: 2 }}
            onAnimationComplete={onComplete}
            className="absolute bottom-24 right-8 text-3xl pointer-events-none"
        >
            {reaction}
        </motion.div>
    );
}

// Chat message component
function ChatMessage({ message }: { message: StreamChatMessage }) {
    const isSystem = message.type === 'system';
    const isQuestion = message.type === 'question';
    const isTip = message.type === 'tip';

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className={cn(
                "flex gap-2 py-2 px-3 rounded-lg",
                isSystem && "bg-muted/50 text-muted-foreground text-sm",
                isQuestion && "bg-amber-500/10 border border-amber-500/20",
                isTip && "bg-green-500/10 border border-green-500/20",
                message.isPinned && "bg-primary/10 border border-primary/20",
                message.isHighlighted && "bg-violet-500/10 border border-violet-500/20"
            )}
        >
            {!isSystem && (
                <Avatar className="h-6 w-6 shrink-0">
                    <AvatarImage src={message.photoURL} />
                    <AvatarFallback className="text-[10px]">
                        {message.displayName[0]}
                    </AvatarFallback>
                </Avatar>
            )}
            <div className="flex-1 min-w-0">
                {!isSystem && (
                    <span className={cn(
                        "text-sm font-medium mr-2",
                        message.type === 'tip' && "text-green-500"
                    )}>
                        {message.displayName}
                        {message.type === 'tip' && ' 💵'}
                    </span>
                )}
                <span className="text-sm break-words">{message.content}</span>
                {message.isPinned && (
                    <Pin className="inline-block h-3 w-3 ml-1 text-primary" />
                )}
            </div>
        </motion.div>
    );
}

// Live viewer badge
function LiveBadge({ viewerCount }: { viewerCount: number }) {
    return (
        <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="flex items-center gap-2"
        >
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-red-500 text-white text-sm font-medium">
                <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                </span>
                LIVE
            </div>
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-black/50 backdrop-blur-sm text-white text-sm">
                <Eye className="h-3.5 w-3.5" />
                {formatViewerCount(viewerCount)}
            </div>
        </motion.div>
    );
}

export function StreamPlayer({
    stream,
    isFullscreen = false,
    onToggleFullscreen,
    onClose,
}: StreamPlayerProps) {
    const [isMuted, setIsMuted] = useState(true);
    const [showChat, setShowChat] = useState(true);
    const [chatMessage, setChatMessage] = useState('');
    const [isLiked, setIsLiked] = useState(false);
    const [floatingReactions, setFloatingReactions] = useState<{ id: number; emoji: string }[]>([]);
    const [duration, setDuration] = useState(0);
    const chatEndRef = useRef<HTMLDivElement>(null);

    // Simulated chat messages
    const [messages, setMessages] = useState<StreamChatMessage[]>([
        { id: '1', userId: 'system', displayName: 'System', content: 'Welcome to the stream! Please be respectful.', timestamp: new Date(), type: 'system' },
        { id: '2', userId: 'user1', displayName: 'Sarah', content: 'Excited for this stream! 🎉', timestamp: new Date(), type: 'message' },
        { id: '3', userId: 'user2', displayName: 'Alex', content: 'Great topic!', timestamp: new Date(), type: 'message' },
    ]);

    // Duration timer
    useEffect(() => {
        const timer = setInterval(() => setDuration(d => d + 1), 1000);
        return () => clearInterval(timer);
    }, []);

    // Auto-scroll chat
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Send message
    const handleSendMessage = () => {
        if (!chatMessage.trim()) return;

        const newMessage: StreamChatMessage = {
            id: Date.now().toString(),
            userId: 'current-user',
            displayName: 'You',
            content: chatMessage,
            timestamp: new Date(),
            type: 'message',
        };

        setMessages(prev => [...prev, newMessage]);
        setChatMessage('');
    };

    // Send reaction
    const handleReaction = (emoji: string) => {
        const id = Date.now();
        setFloatingReactions(prev => [...prev, { id, emoji }]);
    };

    const removeReaction = (id: number) => {
        setFloatingReactions(prev => prev.filter(r => r.id !== id));
    };

    const categoryConfig = getCategoryConfig(stream.category);

    return (
        <div className={cn(
            "flex flex-col lg:flex-row gap-0 bg-black",
            isFullscreen ? "fixed inset-0 z-50" : "rounded-xl overflow-hidden"
        )}>
            {/* Video Player */}
            <div className="relative flex-1 bg-gradient-to-br from-gray-900 to-black">
                {/* Video placeholder */}
                <div className="aspect-video lg:aspect-auto lg:h-full w-full relative">
                    {/* Gradient background */}
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-900/50 via-transparent to-purple-900/50" />

                    {/* Center content (placeholder) */}
                    <div className="absolute inset-0 flex items-center justify-center">
                        <motion.div
                            animate={{ scale: [1, 1.1, 1] }}
                            transition={{ duration: 3, repeat: Infinity }}
                            className="text-center"
                        >
                            <Avatar className="h-32 w-32 mx-auto mb-4 ring-4 ring-white/20">
                                <AvatarImage src={stream.host.photoURL} />
                                <AvatarFallback className="text-4xl bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                    {stream.host.displayName[0]}
                                </AvatarFallback>
                            </Avatar>
                            <h3 className="text-white text-xl font-bold mb-1">{stream.host.displayName}</h3>
                            <p className="text-white/60 text-sm">{stream.host.title}</p>
                        </motion.div>
                    </div>

                    {/* Top overlay */}
                    <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/60 to-transparent">
                        <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-2">
                                    <LiveBadge viewerCount={stream.viewerCount} />
                                    <Badge
                                        style={{ backgroundColor: `${categoryConfig.color}20`, color: categoryConfig.color, borderColor: `${categoryConfig.color}40` }}
                                        className="border"
                                    >
                                        {categoryConfig.icon} {categoryConfig.label}
                                    </Badge>
                                </div>
                                <h2 className="text-white text-lg font-bold truncate">{stream.title}</h2>
                            </div>

                            <div className="flex items-center gap-2">
                                {onClose && (
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        onClick={onClose}
                                        className="text-white hover:bg-white/20"
                                    >
                                        <X className="h-5 w-5" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Bottom controls */}
                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <span className="text-white/80 text-sm font-mono">
                                    {formatStreamDuration(duration)}
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                {/* Mute */}
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => setIsMuted(!isMuted)}
                                    className="text-white hover:bg-white/20"
                                >
                                    {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                                </Button>

                                {/* Like */}
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => {
                                        setIsLiked(!isLiked);
                                        if (!isLiked) handleReaction('❤️');
                                    }}
                                    className={cn("hover:bg-white/20", isLiked ? "text-red-500" : "text-white")}
                                >
                                    <Heart className={cn("h-5 w-5", isLiked && "fill-current")} />
                                </Button>

                                {/* Chat toggle */}
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => setShowChat(!showChat)}
                                    className={cn("text-white hover:bg-white/20", showChat && "bg-white/20")}
                                >
                                    <MessageSquare className="h-5 w-5" />
                                </Button>

                                {/* Fullscreen */}
                                {onToggleFullscreen && (
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        onClick={onToggleFullscreen}
                                        className="text-white hover:bg-white/20"
                                    >
                                        {isFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Floating reactions */}
                    <AnimatePresence>
                        {floatingReactions.map(({ id, emoji }) => (
                            <FloatingReaction
                                key={id}
                                reaction={emoji}
                                onComplete={() => removeReaction(id)}
                            />
                        ))}
                    </AnimatePresence>
                </div>
            </div>

            {/* Chat Panel */}
            <AnimatePresence>
                {showChat && (
                    <motion.div
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: 320, opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        className="flex flex-col bg-background border-l"
                    >
                        {/* Chat header */}
                        <div className="p-4 border-b flex items-center justify-between">
                            <h4 className="font-semibold flex items-center gap-2">
                                <MessageSquare className="h-4 w-4" />
                                Live Chat
                            </h4>
                            <Badge variant="secondary" className="text-xs">
                                <Users className="h-3 w-3 mr-1" />
                                {formatViewerCount(stream.viewerCount)}
                            </Badge>
                        </div>

                        {/* Messages */}
                        <ScrollArea className="flex-1 px-2">
                            <div className="space-y-1 py-2">
                                {messages.map(msg => (
                                    <ChatMessage key={msg.id} message={msg} />
                                ))}
                                <div ref={chatEndRef} />
                            </div>
                        </ScrollArea>

                        {/* Reactions bar */}
                        <div className="px-4 py-2 border-t flex items-center justify-center gap-2">
                            {STREAM_REACTIONS.map(emoji => (
                                <motion.button
                                    key={emoji}
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => handleReaction(emoji)}
                                    className="text-xl p-1 hover:bg-muted rounded-lg transition-colors"
                                >
                                    {emoji}
                                </motion.button>
                            ))}
                        </div>

                        {/* Input */}
                        <div className="p-4 border-t">
                            <div className="flex gap-2">
                                <Input
                                    placeholder="Send a message..."
                                    value={chatMessage}
                                    onChange={(e) => setChatMessage(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                    className="flex-1"
                                />
                                <Button
                                    size="icon"
                                    onClick={handleSendMessage}
                                    disabled={!chatMessage.trim()}
                                >
                                    <Send className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
