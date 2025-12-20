'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useUser } from '@/firebase';
import {
    LiveRoom,
    RoomParticipant,
    HandRaise,
    RoomControlsState,
    ROOM_CATEGORIES,
    formatDuration
} from '@/types/rooms';
import { ParticipantGrid } from '@/components/rooms/participant-grid';
import { RoomControls } from '@/components/rooms/room-controls';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import {
    Radio,
    Clock,
    Users,
    MessageSquare,
    Send,
    X,
    ChevronLeft,
    Sparkles,
    Crown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';

// Mock room data generator
function generateMockRoom(roomId: string): LiveRoom {
    const now = new Date();

    return {
        id: roomId,
        title: 'Weekly AMA: Ask the Founders Anything',
        description: 'Join us for our weekly AMA session with the founding team. Ask questions about our roadmap, vision, and anything else on your mind!',
        category: ROOM_CATEGORIES.find(c => c.id === 'ama'),
        status: 'live',
        visibility: 'public',
        hostId: 'user-1',
        hostName: 'Sarah Chen',
        hostPhotoURL: undefined,
        coHosts: ['user-2'],
        speakers: [
            { userId: 'user-1', displayName: 'Sarah Chen', role: 'host', isMuted: false, isSpeaking: true, speakingIntensity: 0.7, hasRaisedHand: false, joinedAt: new Date(), isHost: true },
            { userId: 'user-2', displayName: 'Marcus Johnson', role: 'speaker', isMuted: false, isSpeaking: false, speakingIntensity: 0, hasRaisedHand: false, joinedAt: new Date(), isHost: false },
            { userId: 'user-3', displayName: 'Emily Rodriguez', role: 'speaker', isMuted: true, isSpeaking: false, speakingIntensity: 0, hasRaisedHand: false, joinedAt: new Date(), isHost: false },
            { userId: 'user-4', displayName: 'Alex Kim', role: 'speaker', isMuted: false, isSpeaking: false, speakingIntensity: 0, hasRaisedHand: false, joinedAt: new Date(), isHost: false },
        ],
        listeners: Array.from({ length: 38 }, (_, i) => ({
            userId: `listener-${i}`,
            displayName: `Listener ${i + 1}`,
            role: 'listener' as const,
            isMuted: true,
            isSpeaking: false,
            speakingIntensity: 0,
            hasRaisedHand: i < 5,
            handRaisedAt: i < 5 ? new Date(now.getTime() - i * 60000) : undefined,
            joinedAt: new Date(),
            isHost: false,
        })),
        totalParticipants: 42,
        maxParticipants: 100,
        startedAt: new Date(now.getTime() - 25 * 60 * 1000),
        createdAt: new Date(),
        isRecording: true,
        tags: ['ama', 'founders', 'community'],
        peakParticipants: 52,
        handsRaisedCount: 5,
        reactionsCount: 234,
    };
}

// Chat message type
interface ChatMessage {
    id: string;
    userId: string;
    displayName: string;
    photoURL?: string;
    content: string;
    timestamp: Date;
}

// Generate mock chat messages
function generateMockChat(): ChatMessage[] {
    return [
        { id: '1', userId: 'user-5', displayName: 'Jordan', content: 'Great discussion! 🔥', timestamp: new Date() },
        { id: '2', userId: 'user-6', displayName: 'Casey', content: 'Can you talk about the roadmap?', timestamp: new Date() },
        { id: '3', userId: 'user-7', displayName: 'Riley', content: 'Love this community! ❤️', timestamp: new Date() },
        { id: '4', userId: 'user-8', displayName: 'Quinn', content: 'When is the next feature dropping?', timestamp: new Date() },
        { id: '5', userId: 'user-9', displayName: 'Morgan', content: '+1 on the roadmap question', timestamp: new Date() },
    ];
}

// Room header with info
function RoomHeader({ room }: { room: LiveRoom }) {
    const category = ROOM_CATEGORIES.find(c => c.id === room.category?.id);

    return (
        <div className="border-b bg-background/95 backdrop-blur-sm sticky top-0 z-40 px-4 py-3">
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                    <Link href="/rooms">
                        <Button variant="ghost" size="icon" className="shrink-0">
                            <ChevronLeft className="h-5 w-5" />
                        </Button>
                    </Link>

                    <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                            {category && (
                                <Badge
                                    variant="secondary"
                                    className="text-xs shrink-0"
                                    style={{ backgroundColor: `${category.color}20`, color: category.color }}
                                >
                                    {category.emoji} {category.name}
                                </Badge>
                            )}
                            <Badge variant="secondary" className="bg-green-500/20 text-green-600 gap-1.5 shrink-0">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute h-full w-full rounded-full bg-green-400" />
                                    <span className="relative rounded-full h-2 w-2 bg-green-500" />
                                </span>
                                Live
                            </Badge>
                            {room.isRecording && (
                                <Badge variant="destructive" className="gap-1 text-xs shrink-0">
                                    <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                                    REC
                                </Badge>
                            )}
                        </div>

                        <h1 className="font-semibold text-lg truncate">{room.title}</h1>

                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                            <div className="flex items-center gap-1">
                                <Users className="h-4 w-4" />
                                <span>{room.totalParticipants}</span>
                            </div>
                            {room.startedAt && (
                                <div className="flex items-center gap-1">
                                    <Clock className="h-4 w-4" />
                                    <span>{formatDuration(room.startedAt)}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Chat panel component
function ChatPanel({
    messages,
    onSendMessage,
}: {
    messages: ChatMessage[];
    onSendMessage: (content: string) => void;
}) {
    const [newMessage, setNewMessage] = useState('');

    const handleSend = () => {
        if (!newMessage.trim()) return;
        onSendMessage(newMessage);
        setNewMessage('');
    };

    return (
        <div className="flex flex-col h-full">
            <ScrollArea className="flex-1 p-4">
                <div className="space-y-3">
                    <AnimatePresence initial={false}>
                        {messages.map((msg) => (
                            <motion.div
                                key={msg.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className="flex items-start gap-2"
                            >
                                <Avatar className="h-8 w-8 shrink-0">
                                    <AvatarImage src={msg.photoURL} />
                                    <AvatarFallback className="text-xs">
                                        {msg.displayName.charAt(0)}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm">
                                        <span className="font-medium">{msg.displayName}</span>
                                        <span className="text-muted-foreground ml-2">{msg.content}</span>
                                    </p>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            </ScrollArea>

            {/* Message input */}
            <div className="p-4 border-t">
                <div className="flex gap-2">
                    <Input
                        placeholder="Say something..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        className="flex-1"
                    />
                    <Button onClick={handleSend} size="icon">
                        <Send className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}

export default function RoomPage() {
    const router = useRouter();
    const params = useParams();
    const roomId = params.roomId as string;
    const { user } = useUser();
    const { toast } = useToast();

    const [room, setRoom] = useState<LiveRoom | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [handRaises, setHandRaises] = useState<HandRaise[]>([]);

    // Control states
    const [controls, setControls] = useState<RoomControlsState>({
        isMuted: true,
        isDeafened: false,
        isHandRaised: false,
        isRecording: false,
        showReactions: false,
        showParticipants: false,
        showChat: false,
    });

    // Determine user role in room
    const currentUserId = user?.uid || 'current-user';
    const isSpeaker = room?.speakers.some(s => s.userId === currentUserId) ?? false;
    const isHost = room?.hostId === currentUserId;

    // Load room data
    useEffect(() => {
        const loadRoom = async () => {
            setIsLoading(true);
            await new Promise(resolve => setTimeout(resolve, 800));

            const roomData = generateMockRoom(roomId);
            setRoom(roomData);
            setChatMessages(generateMockChat());

            // Extract hand raises from listeners
            const raises = roomData.listeners
                .filter(l => l.hasRaisedHand)
                .map(l => ({
                    userId: l.userId,
                    displayName: l.displayName,
                    photoURL: l.photoURL,
                    raisedAt: l.handRaisedAt || new Date(),
                }));
            setHandRaises(raises);

            setIsLoading(false);
        };
        loadRoom();
    }, [roomId]);

    // Simulate speaking animation
    useEffect(() => {
        if (!room) return;

        const interval = setInterval(() => {
            setRoom(prev => {
                if (!prev) return prev;

                return {
                    ...prev,
                    speakers: prev.speakers.map(speaker => ({
                        ...speaker,
                        isSpeaking: speaker.isHost ? true : Math.random() > 0.7,
                        speakingIntensity: speaker.isHost ? 0.5 + Math.random() * 0.5 : Math.random(),
                    })),
                };
            });
        }, 500);

        return () => clearInterval(interval);
    }, [room?.id]);

    // Control handlers
    const handleToggleMute = useCallback(() => {
        setControls(prev => ({ ...prev, isMuted: !prev.isMuted }));
        toast({
            title: controls.isMuted ? 'Microphone on' : 'Microphone muted',
            duration: 2000,
        });
    }, [controls.isMuted, toast]);

    const handleToggleDeafen = useCallback(() => {
        setControls(prev => ({ ...prev, isDeafened: !prev.isDeafened }));
    }, []);

    const handleRaiseHand = useCallback(() => {
        setControls(prev => ({ ...prev, isHandRaised: !prev.isHandRaised }));
        toast({
            title: controls.isHandRaised ? 'Hand lowered' : 'Hand raised',
            description: controls.isHandRaised ? undefined : 'The host will see your request',
            duration: 2000,
        });
    }, [controls.isHandRaised, toast]);

    const handleReaction = useCallback((emoji: string) => {
        toast({
            title: `You reacted ${emoji}`,
            duration: 1500,
        });
    }, [toast]);

    const handleLeaveRoom = useCallback(() => {
        toast({
            title: 'Left the room',
            description: 'You left quietly',
        });
        router.push('/rooms');
    }, [router, toast]);

    const handlePromoteToSpeaker = useCallback((userId: string) => {
        toast({
            title: 'Invitation sent',
            description
                : 'Waiting for them to accept...',
        });
    }, [toast]);

    const handleSendMessage = useCallback((content: string) => {
        const newMsg: ChatMessage = {
            id: Date.now().toString(),
            userId: currentUserId,
            displayName: user?.displayName || 'You',
            photoURL: user?.photoURL || undefined,
            content,
            timestamp: new Date(),
        };
        setChatMessages(prev => [...prev, newMsg]);
    }, [currentUserId, user]);

    if (isLoading) {
        return (
            <div className="h-screen flex flex-col">
                <Skeleton className="h-20 w-full" />
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                        <Radio className="h-16 w-16 mx-auto mb-4 text-primary animate-pulse" />
                        <p className="text-muted-foreground">Joining room...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!room) {
        return (
            <div className="h-screen flex items-center justify-center">
                <Card className="p-8 text-center max-w-md">
                    <Radio className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h2 className="text-xl font-semibold mb-2">Room not found</h2>
                    <p className="text-muted-foreground mb-4">
                        This room may have ended or doesn't exist.
                    </p>
                    <Button asChild>
                        <Link href="/rooms">Back to Rooms</Link>
                    </Button>
                </Card>
            </div>
        );
    }

    return (
        <div className="h-[calc(100vh-4rem)] flex flex-col pb-24">
            {/* Room Header */}
            <RoomHeader room={room} />

            {/* Main Content */}
            <div className="flex-1 overflow-auto">
                <div className="max-w-3xl mx-auto py-8 px-4">
                    {/* Room Description */}
                    {room.description && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="mb-8 p-4 rounded-xl bg-muted/50"
                        >
                            <p className="text-sm text-muted-foreground">{room.description}</p>
                        </motion.div>
                    )}

                    {/* Participant Grid */}
                    <ParticipantGrid
                        speakers={room.speakers}
                        listeners={room.listeners}
                        handRaises={handRaises}
                        isHost={isHost}
                        onPromoteToSpeaker={handlePromoteToSpeaker}
                        currentUserId={currentUserId}
                    />
                </div>
            </div>

            {/* Room Controls (floating bottom bar) */}
            <RoomControls
                isSpeaker={isSpeaker}
                isHost={isHost}
                controls={controls}
                onToggleMute={handleToggleMute}
                onToggleDeafen={handleToggleDeafen}
                onRaiseHand={handleRaiseHand}
                onLeaveRoom={handleLeaveRoom}
                onReaction={handleReaction}
                onToggleParticipants={() => setControls(prev => ({ ...prev, showParticipants: !prev.showParticipants }))}
                onToggleChat={() => setControls(prev => ({ ...prev, showChat: !prev.showChat }))}
                participantCount={room.totalParticipants}
                messageCount={chatMessages.length}
            />

            {/* Chat Side Panel */}
            <Sheet open={controls.showChat} onOpenChange={(open) => setControls(prev => ({ ...prev, showChat: open }))}>
                <SheetContent side="right" className="w-80 p-0">
                    <SheetHeader className="p-4 border-b">
                        <SheetTitle className="flex items-center gap-2">
                            <MessageSquare className="h-5 w-5" />
                            Room Chat
                        </SheetTitle>
                    </SheetHeader>
                    <ChatPanel messages={chatMessages} onSendMessage={handleSendMessage} />
                </SheetContent>
            </Sheet>

            {/* Participants Side Panel */}
            <Sheet open={controls.showParticipants} onOpenChange={(open) => setControls(prev => ({ ...prev, showParticipants: open }))}>
                <SheetContent side="right" className="w-80 p-0">
                    <SheetHeader className="p-4 border-b">
                        <SheetTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            Participants ({room.totalParticipants})
                        </SheetTitle>
                    </SheetHeader>
                    <ScrollArea className="h-[calc(100vh-80px)]">
                        <div className="p-4 space-y-4">
                            {/* Speakers */}
                            <div>
                                <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                                    Speakers ({room.speakers.length})
                                </h4>
                                <div className="space-y-2">
                                    {room.speakers.map((speaker) => (
                                        <div key={speaker.userId} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted">
                                            <Avatar className="h-9 w-9">
                                                <AvatarImage src={speaker.photoURL} />
                                                <AvatarFallback className="text-xs">
                                                    {speaker.displayName.charAt(0)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-1">
                                                    <span className="font-medium text-sm truncate">{speaker.displayName}</span>
                                                    {speaker.isHost && <Crown className="h-3 w-3 text-amber-500" />}
                                                </div>
                                                <span className="text-xs text-muted-foreground">
                                                    {speaker.isHost ? 'Host' : 'Speaker'}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Listeners */}
                            <div>
                                <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                                    Listeners ({room.listeners.length})
                                </h4>
                                <div className="space-y-2">
                                    {room.listeners.slice(0, 20).map((listener) => (
                                        <div key={listener.userId} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted">
                                            <Avatar className="h-9 w-9">
                                                <AvatarImage src={listener.photoURL} />
                                                <AvatarFallback className="text-xs">
                                                    {listener.displayName.charAt(0)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <span className="font-medium text-sm truncate">{listener.displayName}</span>
                                        </div>
                                    ))}
                                    {room.listeners.length > 20 && (
                                        <p className="text-xs text-muted-foreground text-center py-2">
                                            +{room.listeners.length - 20} more
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </ScrollArea>
                </SheetContent>
            </Sheet>
        </div>
    );
}
