'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { useUser, useFirestore } from '@/firebase';
import { useRoomMedia } from '@/hooks/use-room-media';
import { onSnapshot, doc, collection, query, orderBy, limit as firestoreLimit } from 'firebase/firestore';
import {
    LiveRoom,
    RoomParticipant,
    HandRaise,
    RoomControlsState,
    RoomPoll,
    RoomRecommendation,
    RoomFile,
    RoomBranding,
    PinRecommendationPayload,
    RECOMMENDATIONS_LABEL,
    ROOM_CATEGORIES,
    formatDuration,
    ModerationReason,
} from '@/types/rooms';
import { ParticipantGrid } from '@/components/rooms/participant-grid';
import { RoomControls } from '@/components/rooms/room-controls';
import { InviteUsersDialog } from '@/components/rooms/invite-users-dialog';
import { KickUserDialog } from '@/components/rooms/kick-user-dialog';
import { ModerationLogSheet } from '@/components/rooms/moderation-log-sheet';
import { JoinRequestsPopover } from '@/components/rooms/join-requests-popover';
import { RoomPollsPanel } from '@/components/rooms/room-polls-panel';
import { CreatePollDialog } from '@/components/rooms/create-poll-dialog';
import { RoomStage } from '@/components/rooms/room-stage';
import { StreamStage } from '@/components/rooms/stream-stage';
import { RoomWhiteboard } from '@/components/rooms/room-whiteboard';
import { PresentControl } from '@/components/rooms/present-control';
import { RoomRecommendationsPanel } from '@/components/rooms/room-recommendations-panel';
import { AddRecommendationDialog } from '@/components/rooms/add-recommendation-dialog';
import { RoomRecap } from '@/components/rooms/room-recap';
import { RoomBoard } from '@/components/rooms/room-board';
import { BrandingStudioDialog } from '@/components/rooms/branding-studio-dialog';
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
import {
    getRoomByIdAction,
    getRoomChatAction,
    joinRoomAction,
    leaveRoomAction,
    sendRoomChatAction,
    raiseHandAction,
    promoteToSpeakerAction,
    demoteToListenerAction,
    muteParticipantAction,
    removeParticipantAction,
    inviteUserToRoomAction,
    kickParticipantAction,
    sendReactionAction,
    assignModeratorAction,
    removeModeratorAction,
    endRoomAction,
    streamHeartbeatAction,
    endStreamIfHostGoneAction,
    RoomChatMessage,
} from '@/app/actions/live-actions';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
    createPollAction,
    voteInPollAction,
    closePollAction,
    deletePollAction,
} from '@/app/actions/room-polls-actions';
import {
    setStagePdfPageAction,
    clearStageAction,
    startScreenShareAction,
    startWhiteboardAction,
    setCameraStateAction,
    presentFileAction,
    deleteFileAction,
} from '@/app/actions/room-stage-actions';
import {
    pinRecommendationAction,
    editRecommendationAction,
    unpinRecommendationAction,
    trackRecommendationClickAction,
} from '@/app/actions/room-recommendations-actions';
import {
    setRoomBrandingAction,
    clearRoomBrandingAction,
    setStudioIdentityAction,
} from '@/app/actions/room-branding-actions';
import { BarChart3, ClipboardList } from 'lucide-react';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { getIdTokenOrThrow } from '@/firebase/id-token';

// Chat message type (re-export from actions for convenience)
type ChatMessage = RoomChatMessage;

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

                    {room.branding?.logoUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={room.branding.logoUrl}
                            alt=""
                            className="h-10 w-10 rounded-lg object-cover shrink-0 mt-0.5"
                            style={room.branding.accentColor ? { boxShadow: `0 0 0 2px ${room.branding.accentColor}` } : undefined}
                        />
                    )}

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
    const bottomRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to bottom whenever messages change
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = () => {
        if (!newMessage.trim()) return;
        onSendMessage(newMessage);
        setNewMessage('');
    };

    return (
        <div className="flex flex-col" style={{ height: 'calc(100vh - 80px)' }}>
            <div className="flex-1 overflow-y-auto p-4">
                <div className="space-y-3">
                    {messages.length === 0 && (
                        <p className="text-center text-xs text-muted-foreground py-8">
                            No messages yet. Say something!
                        </p>
                    )}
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
                    <div ref={bottomRef} />
                </div>
            </div>

            {/* Message input */}
            <div className="p-4 border-t shrink-0">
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

/**
 * Camera request for a Live Stream, shaped like the stream: vertical (phones held upright, or
 * chosen in the Studio) or horizontal. Regular rooms keep the browser default.
 */
function streamCameraConstraints(layout: string | undefined): MediaTrackConstraints | boolean {
    if (!layout) return true;
    const vertical = layout === 'vertical' || (layout === 'auto' && window.innerHeight > window.innerWidth);
    return {
        facingMode: 'user',
        width: { ideal: vertical ? 720 : 1280 },
        height: { ideal: vertical ? 1280 : 720 },
        aspectRatio: { ideal: vertical ? 9 / 16 : 16 / 9 },
        // Chrome crops a landscape webcam to the chosen shape instead of stretching it
        resizeMode: 'crop-and-scale',
    } as MediaTrackConstraints;
}

export default function RoomPage() {
    const router = useRouter();
    const params = useParams();
    const roomId = params.roomId as string;
    // Arriving from the Streaming Studio: ?golive=1&cam=0|1&mic=0|1 (the host's preview choices)
    const searchParams = useSearchParams();
    const goLive = searchParams.get('golive') === '1';
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();

    const [room, setRoom] = useState<LiveRoom | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [handRaises, setHandRaises] = useState<HandRaise[]>([]);
    // UIDs actually producing sound right now (from real Web Audio levels, not faked)
    const [speakingIds, setSpeakingIds] = useState<string[]>([]);
    // Local outbound video (camera OR screen — one slot) + remote video by peer
    const [localVideoStream, setLocalVideoStream] = useState<MediaStream | null>(null);
    const [remoteVideoStreams, setRemoteVideoStreams] = useState<Map<string, MediaStream>>(new Map());
    const [videoMode, setVideoMode] = useState<'off' | 'camera' | 'screen'>('off');
    // Track whose 'ended' event (browser "Stop sharing") should tear down the share
    const screenTrackRef = useRef<MediaStreamTrack | null>(null);
    const localVideoTrack = useMemo(() => localVideoStream?.getVideoTracks()[0] ?? null, [localVideoStream]);

    // Control states
    const [controls, setControls] = useState<RoomControlsState>({
        isMuted: !(goLive && searchParams.get('mic') === '1'),
        isDeafened: false,
        isHandRaised: false,
        isRecording: false,
        showReactions: false,
        showParticipants: false,
        showChat: false,
        showPolls: false,
        showRecommendations: false,
    });

    // Live polls
    const [polls, setPolls] = useState<RoomPoll[]>([]);
    const [showCreatePoll, setShowCreatePoll] = useState(false);
    const activePollCount = useMemo(() => polls.filter(p => p.status === 'open').length, [polls]);

    // Recommendations board
    const [recommendations, setRecommendations] = useState<RoomRecommendation[]>([]);
    const [showAddRecommendation, setShowAddRecommendation] = useState(false);
    // Shared files history (for the bulletin board)
    const [files, setFiles] = useState<RoomFile[]>([]);
    // Studio branding
    const [showBrandingStudio, setShowBrandingStudio] = useState(false);
    // Determine user role in room
    const currentUserId = user?.uid || 'current-user';
    const isSpeaker = room?.speakers.some(s => s.userId === currentUserId) ?? false;
    const isHost = room?.hostId === currentUserId;
    const isModerator = !isHost && (room?.coHosts?.includes(currentUserId) ?? false);
    const moderatorIds = room?.coHosts ?? [];
    // Ended rooms render a read-only recap — the live media mesh stays inert
    const roomEnded = room?.status === 'ended' || room?.status === 'cancelled';

    // Derived participant ID lists for WebRTC
    const speakerIds = useMemo(() => (room?.speakers ?? []).map(s => s.userId), [room?.speakers]);
    const allParticipantIds = useMemo(() => [
        ...(room?.speakers ?? []).map(s => s.userId),
        ...(room?.listeners ?? []).map(l => l.userId),
    ], [room?.speakers, room?.listeners]);

    // WebRTC media — peer connections, mic, remote audio playback, and video pipe.
    // For an ended room (recap view) everything is forced inert: no mic, no peers.
    useRoomMedia({
        roomId,
        userId: currentUserId,
        isSpeaker: isSpeaker && !roomEnded,
        speakerIds: roomEnded ? [] : speakerIds,
        allParticipantIds: roomEnded ? [] : allParticipantIds,
        isMuted: controls.isMuted,
        isDeafened: controls.isDeafened,
        localVideoTrack,
        onSpeakingChange: setSpeakingIds,
        onRemoteVideoChange: setRemoteVideoStreams,
    });

    // Speakers with REAL speaking state (a muted speaker never counts as speaking)
    const speakersWithLiveState = useMemo(
        () => (room?.speakers ?? []).map(s => ({
            ...s,
            isSpeaking: !s.isMuted && speakingIds.includes(s.userId),
        })),
        [room?.speakers, speakingIds],
    );

    // Camera video streams for speakers with their camera on (self uses the local
    // capture; others use the remote stream). Screen-sharers aren't included here —
    // their video goes on the stage, not a tile.
    const speakerVideoStreams = useMemo(() => {
        const m = new Map<string, MediaStream>();
        for (const s of room?.speakers ?? []) {
            if (!s.isCameraOn) continue;
            // In a Live Stream the host's camera is the big picture, not a tile
            if (room?.format === 'stream' && s.userId === room.hostId) continue;
            if (s.userId === currentUserId) {
                if (videoMode === 'camera' && localVideoStream) m.set(s.userId, localVideoStream);
            } else {
                const rs = remoteVideoStreams.get(s.userId);
                if (rs) m.set(s.userId, rs);
            }
        }
        return m;
    }, [room, remoteVideoStreams, localVideoStream, videoMode, currentUserId]);

    // Live Stream: the host's camera for the big stage (own capture for the host)
    const hostCameraStream = useMemo(() => {
        if (room?.format !== 'stream') return null;
        if (room.hostId === currentUserId) return videoMode === 'camera' ? localVideoStream : null;
        const host = room.speakers.find(s => s.userId === room.hostId);
        return host?.isCameraOn ? (remoteVideoStreams.get(room.hostId) ?? null) : null;
    }, [room, currentUserId, videoMode, localVideoStream, remoteVideoStreams]);

    // Dialog states
    const [showInviteDialog, setShowInviteDialog] = useState(false);
    const [showKickDialog, setShowKickDialog] = useState(false);
    const [showModerationLog, setShowModerationLog] = useState(false);
    const [kickTargetUser, setKickTargetUser] = useState<{ id: string; name: string; photo?: string } | null>(null);

    // Track if we've joined
    const hasJoined = useRef(false);

    // Join room once, then subscribe to real-time updates
    useEffect(() => {
        if (!roomId || !user?.uid || !firestore) return;

        // Helper to convert Firestore client-SDK Timestamps to Date
        const ts = (v: any): Date | undefined => {
            if (!v) return undefined;
            if (typeof v.toDate === 'function') return v.toDate();
            if (v instanceof Date) return v;
            return undefined;
        };

        // Join the room (once)
        const doJoin = async () => {
            if (hasJoined.current) return;
            hasJoined.current = true;
            setIsLoading(true);
            try {
                await joinRoomAction(roomId, await getIdTokenOrThrow());
            } catch (e) {
                console.error('[RoomPage] joinRoomAction error:', e);
            } finally {
                setIsLoading(false);
            }
        };
        doJoin();

        // Real-time room document subscription
        const roomRef = doc(firestore, 'rooms', roomId);
        const unsubRoom = onSnapshot(roomRef, (snap) => {
            if (!snap.exists()) {
                setRoom(null);
                return;
            }
            const d = snap.data();
            const convertedRoom: LiveRoom = {
                id: snap.id,
                ...d,
                startedAt: ts(d.startedAt),
                endedAt: ts(d.endedAt),
                scheduledFor: ts(d.scheduledFor),
                createdAt: ts(d.createdAt),
                speakers: (d.speakers || []).map((s: any) => ({
                    ...s,
                    joinedAt: ts(s.joinedAt) || new Date(),
                    handRaisedAt: ts(s.handRaisedAt),
                })),
                listeners: (d.listeners || []).map((l: any) => ({
                    ...l,
                    joinedAt: ts(l.joinedAt) || new Date(),
                    handRaisedAt: ts(l.handRaisedAt),
                })),
                joinRequests: (d.joinRequests || []).map((r: any) => ({
                    ...r,
                    requestedAt: ts(r.requestedAt) || new Date(),
                })),
                stage: d.stage
                    ? { ...d.stage, updatedAt: ts(d.stage.updatedAt) }
                    : undefined,
            } as LiveRoom;
            setRoom(convertedRoom);

            // Sync hand raises from listeners
            const raises = (convertedRoom.listeners || [])
                .filter((l: RoomParticipant) => l.hasRaisedHand)
                .map((l: RoomParticipant) => ({
                    userId: l.userId,
                    displayName: l.displayName,
                    photoURL: l.photoURL,
                    raisedAt: l.handRaisedAt || new Date(),
                }));
            setHandRaises(raises);
        }, (error) => {
            console.error('[RoomPage] Room snapshot error:', error);
            toast({ title: 'Connection error', description: 'Could not load room data.', variant: 'destructive' });
        });

        // Real-time chat subscription
        const chatQuery = query(
            collection(firestore, 'rooms', roomId, 'chat'),
            orderBy('timestamp', 'asc'),
            firestoreLimit(100)
        );
        const unsubChat = onSnapshot(chatQuery, (snap) => {
            const messages: ChatMessage[] = snap.docs.map(docSnap => {
                const d = docSnap.data();
                return {
                    id: docSnap.id,
                    userId: d.userId,
                    displayName: d.displayName,
                    photoURL: d.photoURL,
                    content: d.content,
                    timestamp: ts(d.timestamp) || new Date(),
                };
            });
            setChatMessages(messages);
        }, (error) => {
            console.error('[RoomPage] Chat snapshot error:', error);
        });

        // Real-time polls subscription
        const pollsQuery = query(
            collection(firestore, 'rooms', roomId, 'polls'),
            orderBy('createdAt', 'desc'),
            firestoreLimit(50)
        );
        const unsubPolls = onSnapshot(pollsQuery, (snap) => {
            const loaded: RoomPoll[] = snap.docs.map(docSnap => {
                const d = docSnap.data();
                return {
                    id: docSnap.id,
                    question: d.question,
                    options: d.options || [],
                    createdBy: d.createdBy,
                    createdByName: d.createdByName,
                    createdAt: ts(d.createdAt) || new Date(),
                    status: d.status || 'open',
                    totalVotes: d.totalVotes || 0,
                    voters: d.voters || {},
                };
            });
            setPolls(loaded);
        }, (error) => {
            console.error('[RoomPage] Polls snapshot error:', error);
        });

        // Real-time recommendations board subscription
        const recsQuery = query(
            collection(firestore, 'rooms', roomId, 'recommendations'),
            orderBy('pinnedAt', 'desc'),
            firestoreLimit(50)
        );
        const unsubRecs = onSnapshot(recsQuery, (snap) => {
            const loaded: RoomRecommendation[] = snap.docs.map(docSnap => {
                const d = docSnap.data();
                return {
                    id: docSnap.id,
                    roomId,
                    roomTitle: d.roomTitle || '',
                    kind: d.kind,
                    title: d.title,
                    thumbnailUrl: d.thumbnailUrl,
                    note: d.note,
                    productId: d.productId,
                    price: d.price,
                    url: d.url,
                    pinnedBy: d.pinnedBy,
                    pinnedByName: d.pinnedByName,
                    pinnedByRole: d.pinnedByRole,
                    pinnedAt: ts(d.pinnedAt) || new Date(),
                    clickCount: d.clickCount || 0,
                };
            });
            setRecommendations(loaded);
        }, (error) => {
            console.error('[RoomPage] Recommendations snapshot error:', error);
        });

        // Real-time shared-files history
        const filesQuery = query(
            collection(firestore, 'rooms', roomId, 'files'),
            orderBy('uploadedAt', 'desc'),
            firestoreLimit(30)
        );
        const unsubFiles = onSnapshot(filesQuery, (snap) => {
            setFiles(snap.docs.map(docSnap => {
                const d = docSnap.data();
                return {
                    id: docSnap.id,
                    name: d.name,
                    url: d.url,
                    uploadedBy: d.uploadedBy,
                    uploadedByName: d.uploadedByName,
                    uploadedAt: ts(d.uploadedAt) || new Date(),
                };
            }));
        }, (error) => {
            console.error('[RoomPage] Files snapshot error:', error);
        });

        return () => {
            unsubRoom();
            unsubChat();
            unsubPolls();
            unsubRecs();
            unsubFiles();
        };
    }, [roomId, user?.uid, firestore, toast]);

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

    const handleRaiseHand = useCallback(async () => {
        if (!user?.uid) return;

        const newState = !controls.isHandRaised;
        setControls(prev => ({ ...prev, isHandRaised: newState }));

        const result = await raiseHandAction(roomId, await getIdTokenOrThrow(), newState);
        if (result.success) {
            toast({
                title: newState ? 'Hand raised' : 'Hand lowered',
                description: newState ? 'The host will see your request' : undefined,
                duration: 2000,
            });
        } else {
            // Revert on error
            setControls(prev => ({ ...prev, isHandRaised: !newState }));
        }
    }, [controls.isHandRaised, roomId, user?.uid, toast]);

    const handleReaction = useCallback(async (emoji: string) => {
        await sendReactionAction(await getIdTokenOrThrow(), roomId, emoji);
        toast({
            title: `You reacted ${emoji}`,
            duration: 1500,
        });
    }, [roomId, toast]);

    const handleShare = useCallback(() => {
        const url = `${window.location.origin}/rooms/${roomId}`;
        navigator.clipboard.writeText(url).then(() => {
            toast({ title: 'Room link copied!', description: 'Share it to invite others.', duration: 2000 });
        }).catch(() => {
            toast({ title: 'Could not copy link', variant: 'destructive' });
        });
    }, [roomId, toast]);

    const handleLeaveRoom = useCallback(async () => {
        if (user?.uid) {
            await leaveRoomAction(roomId, await getIdTokenOrThrow());
        }
        toast({
            title: 'Left the room',
            description: 'You left quietly',
        });
        router.push('/rooms');
    }, [roomId, user?.uid, router, toast]);

    const handlePromoteToSpeaker = useCallback(async (targetUserId: string) => {
        if (!user?.uid || !(isHost || isModerator)) return;

        const result = await promoteToSpeakerAction(roomId, targetUserId, await getIdTokenOrThrow());
        if (result.success) {
            toast({ title: 'Promoted to speaker', description: 'User is now a speaker' });
            // onSnapshot handles the UI update automatically
        } else {
            toast({
                title: 'Error',
                description: result.error || 'Could not promote user',
                variant: 'destructive',
            });
        }
    }, [roomId, user?.uid, isHost, isModerator, toast]);

    const handleDemoteToListener = useCallback(async (targetUserId: string) => {
        if (!user?.uid || !(isHost || isModerator)) return;

        const result = await demoteToListenerAction(roomId, targetUserId, await getIdTokenOrThrow());
        if (result.success) {
            toast({ title: 'Demoted to listener', description: 'User is now a listener' });
            // onSnapshot handles the UI update automatically
        } else {
            toast({
                title: 'Error',
                description: result.error || 'Could not demote user',
                variant: 'destructive',
            });
        }
    }, [roomId, user?.uid, isHost, isModerator, toast]);

    const handleMuteParticipant = useCallback(async (targetUserId: string, mute: boolean) => {
        if (!user?.uid || !(isHost || isModerator)) return;

        const result = await muteParticipantAction(roomId, targetUserId, await getIdTokenOrThrow(), mute);
        if (result.success) {
            toast({ title: mute ? 'Participant muted' : 'Participant unmuted', duration: 2000 });
            // onSnapshot handles the UI update automatically
        } else {
            toast({
                title: 'Error',
                description: result.error || 'Could not mute participant',
                variant: 'destructive',
            });
        }
    }, [roomId, user?.uid, isHost, isModerator, toast]);

    const handleRemoveParticipant = useCallback(async (targetUserId: string) => {
        if (!user?.uid || !(isHost || isModerator)) return;

        // Find the user to kick
        const targetSpeaker = room?.speakers.find(s => s.userId === targetUserId);
        const targetListener = room?.listeners?.find(l => l.userId === targetUserId);
        const target = targetSpeaker || targetListener;

        if (target) {
            setKickTargetUser({
                id: targetUserId,
                name: target.displayName,
                photo: target.photoURL,
            });
            setShowKickDialog(true);
        }
    }, [room, user?.uid, isHost, isModerator]);

    const handleKickUser = useCallback(async (reason: ModerationReason, customNote?: string, ban?: boolean) => {
        if (!user?.uid || !(isHost || isModerator) || !kickTargetUser) return;

        const result = await kickParticipantAction(
            roomId,
            kickTargetUser.id,
            await getIdTokenOrThrow(),
            reason,
            customNote,
            ban
        );

        if (result.success) {
            toast({
                title: ban ? 'User banned' : 'User removed',
                description: ban ? 'User has been removed and banned from the room' : 'User has been removed from the room',
            });
            // onSnapshot handles the UI update automatically
        } else {
            toast({
                title: 'Error',
                description: result.error || 'Could not remove participant',
                variant: 'destructive',
            });
        }
        setKickTargetUser(null);
    }, [roomId, user?.uid, isHost, isModerator, kickTargetUser, toast]);

    const handleInviteUser = useCallback(async (inviteeId: string) => {
        if (!user?.uid || !isHost) return;

        const result = await inviteUserToRoomAction(roomId, await getIdTokenOrThrow(), inviteeId);
        if (result.success) {
            toast({ title: 'Invitation sent', description: 'User can now join this room', duration: 2000 });
            // onSnapshot handles the UI update automatically
        } else {
            toast({
                title: 'Error',
                description: result.error || 'Could not invite user',
                variant: 'destructive',
            });
        }
    }, [roomId, user?.uid, isHost, toast]);

    const handleAssignModerator = useCallback(async (targetUserId: string) => {
        if (!user?.uid || !isHost) return;
        const result = await assignModeratorAction(roomId, await getIdTokenOrThrow(), targetUserId);
        if (result.success) {
            toast({ title: 'Moderator assigned', duration: 2000 });
        } else {
            toast({ title: 'Error', description: result.error || 'Could not assign moderator', variant: 'destructive' });
        }
    }, [roomId, user?.uid, isHost, toast]);

    const handleRemoveModerator = useCallback(async (targetUserId: string) => {
        if (!user?.uid || !isHost) return;
        const result = await removeModeratorAction(roomId, await getIdTokenOrThrow(), targetUserId);
        if (result.success) {
            toast({ title: 'Moderator removed', duration: 2000 });
        } else {
            toast({ title: 'Error', description: result.error || 'Could not remove moderator', variant: 'destructive' });
        }
    }, [roomId, user?.uid, isHost, toast]);

    const handleSendMessage = useCallback(async (content: string) => {
        if (!user?.uid) return;
        // onSnapshot delivers the message to all clients (including sender) in real-time
        const result = await sendRoomChatAction(roomId, await getIdTokenOrThrow(), content);
        if (!result.success) {
            toast({ title: 'Error sending message', variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast]);

    // ── Poll handlers ─────────────────────────────────────────
    const handleCreatePoll = useCallback(async (question: string, options: string[]) => {
        if (!user?.uid) return;
        const result = await createPollAction(roomId, await getIdTokenOrThrow(), question, options);
        if (!result.success) {
            toast({ title: 'Could not create poll', description: result.error, variant: 'destructive' });
            throw new Error(result.error); // keep the dialog open on failure
        }
        toast({ title: 'Poll launched', duration: 2000 });
    }, [roomId, user?.uid, toast]);

    const handleVotePoll = useCallback(async (pollId: string, optionId: string) => {
        if (!user?.uid) return;
        const result = await voteInPollAction(roomId, pollId, await getIdTokenOrThrow(), optionId);
        if (!result.success) {
            toast({ title: 'Could not record vote', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast]);

    const handleClosePoll = useCallback(async (pollId: string) => {
        if (!user?.uid) return;
        const result = await closePollAction(roomId, pollId, await getIdTokenOrThrow());
        if (!result.success) {
            toast({ title: 'Could not close poll', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast]);

    const handleDeletePoll = useCallback(async (pollId: string) => {
        if (!user?.uid) return;
        const result = await deletePollAction(roomId, pollId, await getIdTokenOrThrow());
        if (!result.success) {
            toast({ title: 'Could not delete poll', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast]);

    // ── Recommendations board handlers ────────────────────────
    const handlePinRecommendation = useCallback(async (payload: PinRecommendationPayload) => {
        if (!user?.uid) return;
        const result = await pinRecommendationAction(roomId, await getIdTokenOrThrow(), payload);
        if (!result.success) {
            toast({ title: 'Could not add', description: result.error, variant: 'destructive' });
            throw new Error(result.error); // keep the dialog open on failure
        }
        toast({ title: 'Pinned to the board', duration: 2000 });
    }, [roomId, user?.uid, toast]);

    const handleEditRecommendation = useCallback(async (recId: string, patch: { title?: string; url?: string; note?: string }) => {
        if (!user?.uid) return;
        const result = await editRecommendationAction(roomId, recId, await getIdTokenOrThrow(), patch);
        if (!result.success) {
            toast({ title: 'Could not update', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast]);

    const handleRemoveRecommendation = useCallback(async (recId: string) => {
        if (!user?.uid) return;
        const result = await unpinRecommendationAction(roomId, recId, await getIdTokenOrThrow());
        if (!result.success) {
            toast({ title: 'Could not remove', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast]);

    const handleOpenRecommendation = useCallback((rec: RoomRecommendation) => {
        getIdTokenOrThrow().then(t => trackRecommendationClickAction(t, roomId, rec.id)).catch(() => {});
        if (rec.url.startsWith('/')) {
            router.push(rec.url); // internal shop product
        } else {
            const ok = window.confirm(`This opens an external link in a new tab:\n${rec.url}`);
            if (ok) window.open(rec.url, '_blank', 'noopener,noreferrer');
        }
    }, [roomId, router]);

    const handleOpenFile = useCallback((file: RoomFile) => {
        window.open(file.url, '_blank', 'noopener,noreferrer');
    }, []);

    const handleDeleteFile = useCallback(async (file: RoomFile) => {
        if (!user?.uid) return;
        const result = await deleteFileAction(roomId, await getIdTokenOrThrow(), file.id);
        if (!result.success) {
            toast({ title: 'Could not delete file', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast]);

    // ── Branding handlers ─────────────────────────────────────
    const handleSaveBranding = useCallback(async (branding: RoomBranding, saveAsIdentity: boolean) => {
        if (!user?.uid) return;
        const result = await setRoomBrandingAction(roomId, await getIdTokenOrThrow(), branding);
        if (!result.success) {
            toast({ title: 'Could not save branding', description: result.error, variant: 'destructive' });
            throw new Error(result.error);
        }
        if (saveAsIdentity) {
            await setStudioIdentityAction(await getIdTokenOrThrow(), branding).catch(() => {});
        }
        toast({ title: saveAsIdentity ? 'Branding applied & saved as your identity' : 'Branding applied', duration: 2000 });
    }, [roomId, user?.uid, toast]);

    const handleClearBranding = useCallback(async () => {
        if (!user?.uid) return;
        const result = await clearRoomBrandingAction(roomId, await getIdTokenOrThrow());
        if (!result.success) {
            toast({ title: 'Could not reset branding', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast]);

    // ── Shared stage (PDF / screen) handlers ──────────────────
    const handleStagePageChange = useCallback(async (page: number) => {
        if (!user?.uid) return;
        const result = await setStagePdfPageAction(roomId, await getIdTokenOrThrow(), page);
        if (!result.success) {
            toast({ title: 'Could not change page', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast]);

    // Stop any local outbound video (camera/screen) without clearing the stage.
    // Detaches the 'ended' handler first so it doesn't re-trigger a stage clear.
    const stopLocalVideo = useCallback(() => {
        if (screenTrackRef.current) screenTrackRef.current.onended = null;
        screenTrackRef.current = null;
        setLocalVideoStream(prev => {
            prev?.getTracks().forEach(t => t.stop());
            return null;
        });
    }, []);

    const handleShareScreen = useCallback(async () => {
        if (!user?.uid) return;
        let media: MediaStream;
        try {
            media = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        } catch {
            return; // user dismissed the picker
        }
        const track = media.getVideoTracks()[0];
        if (!track) {
            media.getTracks().forEach(t => t.stop());
            return;
        }

        stopLocalVideo(); // replace any prior camera/screen (one video slot)
        if (videoMode === 'camera') getIdTokenOrThrow().then(t => setCameraStateAction(roomId, t, false)).catch(() => {});
        setLocalVideoStream(media);
        setVideoMode('screen');
        screenTrackRef.current = track;
        // Native browser "Stop sharing" → tear the stage down cleanly
        track.onended = () => {
            screenTrackRef.current = null;
            setLocalVideoStream(prev => { prev?.getTracks().forEach(t => t.stop()); return null; });
            setVideoMode('off');
            getIdTokenOrThrow().then(t => clearStageAction(roomId, t)).catch(() => {});
        };

        const result = await startScreenShareAction(roomId, await getIdTokenOrThrow());
        if (!result.success) {
            track.onended = null;
            media.getTracks().forEach(t => t.stop());
            screenTrackRef.current = null;
            setLocalVideoStream(null);
            setVideoMode('off');
            toast({ title: 'Could not share screen', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast, stopLocalVideo, videoMode]);

    // Switching the stage only frees the video slot if it was a SCREEN share —
    // a camera tile is independent of the stage and must survive PDF/whiteboard.
    const releaseScreenIfActive = useCallback(() => {
        if (videoMode === 'screen') {
            stopLocalVideo();
            setVideoMode('off');
        }
    }, [videoMode, stopLocalVideo]);

    const handlePresentFile = useCallback(async (file: RoomFile) => {
        if (!user?.uid) return;
        releaseScreenIfActive(); // PDF takes the stage; keep the camera tile
        const result = await presentFileAction(roomId, await getIdTokenOrThrow(), file.id);
        if (!result.success) {
            toast({ title: 'Could not present file', description: result.error, variant: 'destructive' });
        } else {
            toast({ title: 'Presenting', description: file.name, duration: 2000 });
        }
    }, [roomId, user?.uid, toast, releaseScreenIfActive]);

    // Stop whatever is on the stage (screen video only stops if it was the source)
    const handleStopStage = useCallback(async () => {
        if (!user?.uid) return;
        releaseScreenIfActive();
        const result = await clearStageAction(roomId, await getIdTokenOrThrow());
        if (!result.success) {
            toast({ title: 'Could not stop sharing', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast, releaseScreenIfActive]);

    const handleOpenWhiteboard = useCallback(async () => {
        if (!user?.uid) return;
        releaseScreenIfActive(); // whiteboard takes the stage; keep the camera tile
        const result = await startWhiteboardAction(roomId, await getIdTokenOrThrow());
        if (!result.success) {
            toast({ title: 'Could not open whiteboard', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast, releaseScreenIfActive]);

    // Live Stream picture shape (undefined for regular rooms)
    const streamLayout = room?.format === 'stream' ? (room.streamLayout ?? 'auto') : undefined;

    // Toggle the local camera (podcast video tile). Mutually exclusive with screen share.
    const handleToggleCamera = useCallback(async () => {
        if (!user?.uid) return;

        if (videoMode === 'camera') {
            stopLocalVideo();
            setVideoMode('off');
            getIdTokenOrThrow().then(t => setCameraStateAction(roomId, t, false)).catch(() => {});
            return;
        }

        // If currently screen-sharing, stop that first (frees the single video slot + clears the stage)
        if (videoMode === 'screen') {
            await handleStopStage();
        }

        let media: MediaStream;
        try {
            media = await navigator.mediaDevices.getUserMedia({ video: streamCameraConstraints(streamLayout), audio: false });
        } catch {
            toast({ title: 'Camera unavailable', description: 'Allow camera access to turn on video.', variant: 'destructive' });
            return;
        }
        stopLocalVideo();
        setLocalVideoStream(media);
        setVideoMode('camera');
        const result = await setCameraStateAction(roomId, await getIdTokenOrThrow(), true);
        if (!result.success) {
            media.getTracks().forEach(t => t.stop());
            setLocalVideoStream(null);
            setVideoMode('off');
            toast({ title: 'Could not turn on camera', description: result.error, variant: 'destructive' });
        }
    }, [roomId, user?.uid, toast, stopLocalVideo, videoMode, handleStopStage, streamLayout]);

    // Going live from the Studio: turn the host's camera on (if chosen), then tidy the URL
    const goLiveAppliedRef = useRef(false);
    useEffect(() => {
        if (!goLive || goLiveAppliedRef.current || !room || !user?.uid) return;
        goLiveAppliedRef.current = true;
        if (room.format === 'stream' && room.hostId === user.uid && searchParams.get('cam') === '1') {
            setTimeout(() => handleToggleCamera(), 0);
        }
        router.replace(`/rooms/${roomId}`);
    }, [goLive, room, user?.uid, searchParams, handleToggleCamera, router, roomId]);

    // ── Live Stream: end, host heartbeat, auto-end when the host is gone ──
    const isStreamLive = room?.format === 'stream' && room.status === 'live';
    const [showEndStream, setShowEndStream] = useState(false);
    const [endingStream, setEndingStream] = useState(false);

    const handleEndStream = useCallback(async () => {
        setEndingStream(true);
        const result = await endRoomAction(roomId, await getIdTokenOrThrow()).catch(() => ({ success: false, error: undefined }));
        setEndingStream(false);
        setShowEndStream(false);
        if (!result.success) {
            toast({ title: 'Could not end the stream', description: result.error, variant: 'destructive' });
            return;
        }
        stopLocalVideo();
        setVideoMode('off');
        toast({ title: 'Stream ended', description: "Here's how it went." });
    }, [roomId, toast, stopLocalVideo]);

    // Heart taps: batched into one reaction call per second, however fast people tap
    const pendingLikesRef = useRef(0);
    const likeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const handleLike = useCallback(() => {
        pendingLikesRef.current += 1;
        if (likeTimerRef.current) return;
        likeTimerRef.current = setTimeout(async () => {
            const taps = pendingLikesRef.current;
            pendingLikesRef.current = 0;
            likeTimerRef.current = null;
            if (taps > 0) sendReactionAction(await getIdTokenOrThrow(), roomId, '❤️', taps).catch(() => {});
        }, 1000);
    }, [roomId]);

    // Host: tell the server we're still here, so a closed page ends the stream on its own
    useEffect(() => {
        if (!isStreamLive || !isHost) return;
        const beat = () => { getIdTokenOrThrow().then(t => streamHeartbeatAction(roomId, t)).catch(() => {}); };
        beat();
        const timer = setInterval(beat, 20_000);
        return () => clearInterval(timer);
    }, [isStreamLive, isHost, roomId]);

    // Viewers: if the host has been gone ~90 s, the server ends the stream (everyone sees the recap)
    useEffect(() => {
        if (!isStreamLive || isHost || !user?.uid) return;
        const check = () => { getIdTokenOrThrow().then(t => endStreamIfHostGoneAction(roomId, t)).catch(() => {}); };
        const timer = setInterval(check, 30_000);
        return () => clearInterval(timer);
    }, [isStreamLive, isHost, roomId, user?.uid]);

    // If demoted from speaker, drop any outbound video (listeners send nothing)
    useEffect(() => {
        if (!isSpeaker && videoMode !== 'off') {
            stopLocalVideo();
            setVideoMode('off');
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isSpeaker]);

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

    // Ended room → read-only recap (recommendations + poll results + stats)
    if (roomEnded) {
        return (
            <RoleBasedGuard feature="Rooms">
                <div className="min-h-[calc(100vh-4rem)]">
                    <RoomRecap
                        room={room}
                        recommendations={recommendations}
                        polls={polls}
                        files={files}
                        messages={chatMessages}
                        onOpenRecommendation={handleOpenRecommendation}
                        onOpenFile={handleOpenFile}
                    />
                </div>
            </RoleBasedGuard>
        );
    }

    // Shared-stage derived state
    const stage = room.stage;
    const isStageActive = !!stage && stage.kind !== 'none';
    const isPresenting = isStageActive && stage!.ownerId === currentUserId;
    const canControlStage = isHost || isModerator || isPresenting;
    // The video stream to show for a screen share: our own local capture if we
    // are the presenter, otherwise the presenter's remote stream.
    const stageScreenStream = stage?.kind === 'screen'
        ? (stage.ownerId === currentUserId ? localVideoStream : (remoteVideoStreams.get(stage.ownerId) ?? null))
        : null;

    return (
        <RoleBasedGuard feature="Rooms">
            <div className="h-[calc(100vh-4rem)] flex flex-col pb-24">
                {/* Room Header */}
                <RoomHeader room={room} />

                {/* Main Content + left bulletin board */}
                <div className="flex-1 overflow-hidden flex">
                    {/* Left bulletin board (desktop) */}
                    <aside className="hidden lg:flex flex-col w-80 shrink-0 border-r bg-muted/10">
                        <RoomBoard
                            roomTitle={room.title}
                            stage={room.stage}
                            recommendations={recommendations}
                            polls={polls}
                            files={files}
                            messages={chatMessages}
                            canManage={isHost || isModerator}
                            accentColor={room.branding?.accentColor}
                            logoUrl={room.branding?.logoUrl}
                            onBrandClick={() => setShowBrandingStudio(true)}
                            onOpenRecommendations={() => setControls(prev => ({ ...prev, showRecommendations: true }))}
                            onAddRecommendation={() => setShowAddRecommendation(true)}
                            onOpenPolls={() => setControls(prev => ({ ...prev, showPolls: true }))}
                            onOpenChat={() => setControls(prev => ({ ...prev, showChat: true }))}
                            onOpenRecommendationItem={handleOpenRecommendation}
                            onOpenFile={handleOpenFile}
                            onPresentFile={handlePresentFile}
                            onDeleteFile={handleDeleteFile}
                        />
                    </aside>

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

                        {/* Live Stream: the host's camera is the big picture (a shared screen/file replaces it) */}
                        {room.format === 'stream' && !roomEnded && !isStageActive && (
                            <StreamStage
                                stream={hostCameraStream}
                                isSelf={isHost}
                                hostName={room.hostName}
                                hostPhotoURL={room.hostPhotoURL}
                                viewerCount={room.listeners.length}
                                onEnd={isHost ? () => setShowEndStream(true) : undefined}
                                layout={room.streamLayout ?? 'auto'}
                                reactionsCount={room.reactionsCount ?? 0}
                                onLike={handleLike}
                            />
                        )}

                        {/* Shared Stage — whiteboard renders its own canvas; PDF/screen use RoomStage */}
                        {isStageActive && stage && stage.kind === 'whiteboard' && (
                            <RoomWhiteboard
                                roomId={roomId}
                                userId={currentUserId}
                                ownerName={stage.ownerName}
                                canDraw={isSpeaker}
                                canControl={canControlStage}
                                onStop={handleStopStage}
                            />
                        )}
                        {isStageActive && stage && stage.kind !== 'whiteboard' && (
                            <RoomStage
                                stage={stage}
                                canControl={canControlStage}
                                screenStream={stageScreenStream}
                                onPageChange={handleStagePageChange}
                                onStopSharing={handleStopStage}
                            />
                        )}

                        {/* Participant Grid */}
                        <ParticipantGrid
                            speakers={speakersWithLiveState}
                            listeners={room.listeners}
                            videoStreams={speakerVideoStreams}
                            accentColor={room.branding?.accentColor}
                            handRaises={handRaises}
                            isHost={isHost}
                            isModerator={isModerator}
                            moderatorIds={moderatorIds}
                            onPromoteToSpeaker={handlePromoteToSpeaker}
                            onDemoteToListener={handleDemoteToListener}
                            onMuteParticipant={handleMuteParticipant}
                            onRemoveParticipant={handleRemoveParticipant}
                            onAssignModerator={handleAssignModerator}
                            onRemoveModerator={handleRemoveModerator}
                            onInviteClick={() => setShowInviteDialog(true)}
                            currentUserId={currentUserId}
                        />
                    </div>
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
                    onLeaveRoom={room.format === 'stream' && isHost ? () => setShowEndStream(true) : handleLeaveRoom}
                    leaveLabel={room.format === 'stream' && isHost ? 'End stream' : undefined}
                    onReaction={handleReaction}
                    onToggleParticipants={() => setControls(prev => ({ ...prev, showParticipants: !prev.showParticipants }))}
                    onToggleChat={() => setControls(prev => ({ ...prev, showChat: !prev.showChat }))}
                    onTogglePolls={() => setControls(prev => ({ ...prev, showPolls: !prev.showPolls }))}
                    onToggleRecommendations={() => setControls(prev => ({ ...prev, showRecommendations: !prev.showRecommendations }))}
                    onOpenWhiteboard={isSpeaker ? handleOpenWhiteboard : undefined}
                    onToggleCamera={handleToggleCamera}
                    onShare={handleShare}
                    participantCount={room.totalParticipants}
                    messageCount={chatMessages.length}
                    activePollCount={activePollCount}
                    recommendationCount={recommendations.length}
                    isCameraOn={videoMode === 'camera'}
                    presentControl={isSpeaker ? (
                        <PresentControl
                            roomId={roomId}
                            userId={currentUserId}
                            isPresenting={isPresenting}
                            onShareScreen={handleShareScreen}
                            onStopSharing={handleStopStage}
                            onBeforeStart={releaseScreenIfActive}
                        />
                    ) : undefined}
                />

                {/* Join Requests Popover - visible to host and moderators */}
                {(isHost || isModerator) && (
                    <div className="fixed bottom-24 right-8 z-50">
                        <JoinRequestsPopover
                            roomId={roomId}
                            hostId={room.hostId}
                            currentUserId={currentUserId}
                            isHost={isHost}
                            isModerator={isModerator}
                        />
                    </div>
                )}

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

                {/* Polls Side Panel */}
                <Sheet open={controls.showPolls} onOpenChange={(open) => setControls(prev => ({ ...prev, showPolls: open }))}>
                    <SheetContent side="right" className="w-96 max-w-full p-0">
                        <SheetHeader className="p-4 border-b">
                            <SheetTitle className="flex items-center gap-2">
                                <BarChart3 className="h-5 w-5" />
                                Polls
                            </SheetTitle>
                        </SheetHeader>
                        <RoomPollsPanel
                            polls={polls}
                            currentUserId={currentUserId}
                            canManage={isHost || isModerator}
                            onVote={handleVotePoll}
                            onClosePoll={handleClosePoll}
                            onDeletePoll={handleDeletePoll}
                            onCreateClick={() => setShowCreatePoll(true)}
                        />
                    </SheetContent>
                </Sheet>

                {/* Create Poll Dialog */}
                <CreatePollDialog
                    open={showCreatePoll}
                    onOpenChange={setShowCreatePoll}
                    onCreate={handleCreatePoll}
                />

                {/* Recommendations Board — its own standalone surface */}
                <Sheet open={controls.showRecommendations} onOpenChange={(open) => setControls(prev => ({ ...prev, showRecommendations: open }))}>
                    <SheetContent side="right" className="w-96 max-w-full p-0">
                        <SheetHeader className="p-4 border-b">
                            <SheetTitle className="flex items-center gap-2">
                                <ClipboardList className="h-5 w-5" />
                                {RECOMMENDATIONS_LABEL}
                            </SheetTitle>
                        </SheetHeader>
                        <RoomRecommendationsPanel
                            recommendations={recommendations}
                            canManage={isHost || isModerator}
                            onAddClick={() => setShowAddRecommendation(true)}
                            onOpen={handleOpenRecommendation}
                            onRemove={handleRemoveRecommendation}
                            onEdit={handleEditRecommendation}
                        />
                    </SheetContent>
                </Sheet>

                {/* Add Recommendation Dialog */}
                <AddRecommendationDialog
                    open={showAddRecommendation}
                    onOpenChange={setShowAddRecommendation}
                    roomId={roomId}
                    userId={currentUserId}
                    onPin={handlePinRecommendation}
                />

                {/* Branding Studio */}
                <BrandingStudioDialog
                    open={showBrandingStudio}
                    onOpenChange={setShowBrandingStudio}
                    roomId={roomId}
                    userId={currentUserId}
                    branding={room.branding}
                    onSave={handleSaveBranding}
                    onClear={handleClearBranding}
                />

                {/* Invite Users Dialog */}
                <InviteUsersDialog
                    open={showInviteDialog}
                    onOpenChange={setShowInviteDialog}
                    onInvite={handleInviteUser}
                    invitedUsers={room.invitedUsers || []}
                    roomTitle={room.title}
                />

                {/* Kick User Dialog */}
                {kickTargetUser && (
                    <KickUserDialog
                        open={showKickDialog}
                        onOpenChange={(open) => {
                            setShowKickDialog(open);
                            if (!open) setKickTargetUser(null);
                        }}
                        onKick={handleKickUser}
                        userName={kickTargetUser.name}
                        userPhoto={kickTargetUser.photo}
                    />
                )}

                {/* Moderation Log Sheet */}
                <ModerationLogSheet
                    open={showModerationLog}
                    onOpenChange={setShowModerationLog}
                    roomId={roomId}
                />

                {/* End stream (host) */}
                <AlertDialog open={showEndStream} onOpenChange={setShowEndStream}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>End the stream for everyone?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Viewers will see that the stream has ended. You&apos;ll get a short recap.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={endingStream}>Keep streaming</AlertDialogCancel>
                            <AlertDialogAction
                                onClick={(e) => { e.preventDefault(); handleEndStream(); }}
                                disabled={endingStream}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                                {endingStream ? 'Ending…' : 'End stream'}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </RoleBasedGuard>
    );
}
