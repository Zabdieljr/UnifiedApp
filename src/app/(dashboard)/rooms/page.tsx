'use client';

import { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useUser, db } from '@/firebase';
import { collection, query, where, onSnapshot, limit as fsLimit } from 'firebase/firestore';
import { LiveRoom, RoomParticipant, ROOM_CATEGORIES, CreateRoomData } from '@/types/rooms';
import { RoomCard } from '@/components/rooms/room-card';
import { PresenterRecommendations } from '@/components/rooms/presenter-recommendations';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
    Radio,
    Plus,
    Search,
    Mic,
    Calendar,
    Users,
    Sparkles,
    Zap,
    TrendingUp,
    Globe,
    Lock,
    History,
    ClipboardList,
    ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useFeatureAccess } from '@/hooks/use-permissions';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { getIdTokenOrThrow } from '@/firebase/id-token';


// Create Room Dialog
function CreateRoomDialog({
    open,
    onOpenChange,
    onCreateRoom,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreateRoom: (data: CreateRoomData) => void;
}) {
    const t = useTranslations('rooms');
    const tc = useTranslations('common');
    const tcat = useTranslations('rooms.categories');
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('general');
    const [visibility, setVisibility] = useState<'public' | 'invite_only'>('public');
    const [isCreating, setIsCreating] = useState(false);

    const handleCreate = async () => {
        if (!title.trim()) return;

        setIsCreating(true);
        await new Promise(resolve => setTimeout(resolve, 500));

        onCreateRoom({
            title,
            description,
            categoryId: category,
            visibility,
            tags: [],
            allowRecording: false,
            maxParticipants: 20, // Always 20
        });

        setIsCreating(false);
        setTitle('');
        setDescription('');
        setVisibility('public');
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                            <Mic className="h-4 w-4 text-white" />
                        </div>
                        {t('createTitle')}
                    </DialogTitle>
                    <DialogDescription>
                        Create a space for real-time audio conversations (max 20 participants)
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Title */}
                    <div className="space-y-2">
                        <Label htmlFor="title">{t('roomTitle')}</Label>
                        <Input
                            id="title"
                            placeholder={t('titlePlaceholder')}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="h-12"
                        />
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                        <Label htmlFor="description">{t('description')}</Label>
                        <Textarea
                            id="description"
                            placeholder={t('descriptionPlaceholder')}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={3}
                        />
                    </div>

                    {/* Visibility Toggle */}
                    <div className="space-y-3">
                        <Label>{t('visibility')}</Label>
                        <div className="flex gap-2">
                            <Button
                                type="button"
                                variant={visibility === 'public' ? 'default' : 'outline'}
                                onClick={() => setVisibility('public')}
                                className="flex-1 gap-2"
                            >
                                <Globe className="h-4 w-4" />
                                {t('public')}
                            </Button>
                            <Button
                                type="button"
                                variant={visibility === 'invite_only' ? 'default' : 'outline'}
                                onClick={() => setVisibility('invite_only')}
                                className="flex-1 gap-2"
                            >
                                <Lock className="h-4 w-4" />
                                {t('inviteOnly')}
                            </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {visibility === 'public'
                                ? t('publicHint')
                                : t('inviteHint')
                            }
                        </p>
                    </div>

                    {/* Category */}
                    <div className="space-y-2">
                        <Label>{t('category')}</Label>
                        <RadioGroup value={category} onValueChange={setCategory} className="grid grid-cols-4 gap-2">
                            {ROOM_CATEGORIES.slice(0, 8).map((cat) => (
                                <div key={cat.id}>
                                    <RadioGroupItem
                                        value={cat.id}
                                        id={cat.id}
                                        className="sr-only peer"
                                    />
                                    <Label
                                        htmlFor={cat.id}
                                        className={cn(
                                            "flex flex-col items-center gap-1 p-3 rounded-xl border-2 cursor-pointer transition-all",
                                            "hover:bg-muted peer-aria-checked:border-primary peer-aria-checked:bg-primary/10"
                                        )}
                                    >
                                        <span className="text-xl">{cat.emoji}</span>
                                        <span className="text-xs">{tcat.has(cat.id) ? tcat(cat.id) : cat.name}</span>
                                    </Label>
                                </div>
                            ))}
                        </RadioGroup>
                    </div>
                </div>

                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        {tc('cancel')}
                    </Button>
                    <Button
                        onClick={handleCreate}
                        disabled={!title.trim() || isCreating}
                        className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                    >
                        {isCreating ? t('creating') : t('startRoom')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function RoomsLobbyPage() {
    const t = useTranslations('rooms');
    const tc = useTranslations('common');
    const router = useRouter();
    const { user } = useUser();
    const { toast } = useToast();

    const [rooms, setRooms] = useState<LiveRoom[]>([]);
    const [pastRooms, setPastRooms] = useState<LiveRoom[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState('all');
    const [showCreateDialog, setShowCreateDialog] = useState(false);

    // Check if user can create rooms
    const { canEdit: canCreateRoom } = useFeatureAccess('Rooms');

    // Load rooms initially with server action, then subscribe to real-time updates
    useEffect(() => {
        const loadRooms = async () => {
            setIsLoading(true);
            try {
                const { getLiveRoomsAction } = await import('@/app/actions/live-actions');
                const data = await getLiveRoomsAction();
                setRooms(data);
            } catch (err) {
                console.error('Failed to load rooms', err);
            } finally {
                setIsLoading(false);
            }
        };
        loadRooms();

        // Subscribe to real-time updates for rooms
        // Simple query to avoid complex index requirements (sorting done client-side)
        const roomsQuery = query(
            collection(db, 'rooms'),
            where('status', 'in', ['live', 'scheduled'])
        );

        const unsubscribe = onSnapshot(roomsQuery, (snapshot) => {
            const updatedRooms = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    ...data,
                    startedAt: data.startedAt?.toDate?.() || data.startedAt,
                    endedAt: data.endedAt?.toDate?.() || data.endedAt,
                    scheduledFor: data.scheduledFor?.toDate?.() || data.scheduledFor,
                    createdAt: data.createdAt?.toDate?.() || data.createdAt,
                    speakers: (data.speakers || []).map((s: any) => ({
                        ...s,
                        joinedAt: s.joinedAt?.toDate?.() || s.joinedAt || new Date(),
                        handRaisedAt: s.handRaisedAt?.toDate?.() || s.handRaisedAt,
                    })),
                    listeners: (data.listeners || []).map((l: any) => ({
                        ...l,
                        joinedAt: l.joinedAt?.toDate?.() || l.joinedAt || new Date(),
                        handRaisedAt: l.handRaisedAt?.toDate?.() || l.handRaisedAt,
                    })),
                    joinRequests: (data.joinRequests || []).map((r: any) => ({
                        ...r,
                        requestedAt: r.requestedAt?.toDate?.() || r.requestedAt || new Date(),
                    })),
                } as LiveRoom;
            });

            // Sort by createdAt descending (client-side to bypass index requirement)
            updatedRooms.sort((a, b) => {
                const timeA = a.createdAt instanceof Date ? a.createdAt.getTime() : 0;
                const timeB = b.createdAt instanceof Date ? b.createdAt.getTime() : 0;
                return timeB - timeA;
            });

            setRooms(updatedRooms);
        }, (error) => {
            console.error('Error listening to rooms:', error);
        });

        // Ended rooms (podcast history). Single where + limit avoids a composite index;
        // we sort newest-first client-side.
        const endedQuery = query(
            collection(db, 'rooms'),
            where('status', '==', 'ended'),
            fsLimit(30)
        );
        const unsubEnded = onSnapshot(endedQuery, (snapshot) => {
            // Rooms hidden by an admin stay in the database but aren't listed
            const ended = snapshot.docs.filter(doc => doc.get('hidden') !== true).map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    ...data,
                    startedAt: data.startedAt?.toDate?.() || data.startedAt,
                    endedAt: data.endedAt?.toDate?.() || data.endedAt,
                    createdAt: data.createdAt?.toDate?.() || data.createdAt,
                    speakers: data.speakers || [],
                    listeners: data.listeners || [],
                } as LiveRoom;
            });
            ended.sort((a, b) => {
                const ta = (a.endedAt instanceof Date ? a.endedAt : a.createdAt instanceof Date ? a.createdAt : new Date(0)).getTime();
                const tb = (b.endedAt instanceof Date ? b.endedAt : b.createdAt instanceof Date ? b.createdAt : new Date(0)).getTime();
                return tb - ta;
            });
            setPastRooms(ended);
        }, (error) => {
            console.error('Error listening to past rooms:', error);
        });

        return () => {
            unsubscribe();
            unsubEnded();
        };
    }, []);

    // Filter rooms
    const filteredRooms = rooms.filter((room) => {
        // Live Streams have their own page (/live)
        if (room.format === 'stream') return false;
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            if (!room.title.toLowerCase().includes(query) &&
                !room.hostName.toLowerCase().includes(query)) {
                return false;
            }
        }

        if (activeTab === 'live') return room.status === 'live';
        if (activeTab === 'scheduled') return room.status === 'scheduled';
        return true;
    });

    const handleJoinRoom = (roomId: string) => {
        router.push(`/rooms/${roomId}`);
    };

    const handleCreateRoom = async (data: CreateRoomData) => {
        if (!user) return;

        try {
            const { createRoomAction } = await import('@/app/actions/live-actions');
            const result = await createRoomAction(await getIdTokenOrThrow(), data);

            if (result.success && result.roomId) {
                toast({
                    title: t('created'),
                    description: t('createdBody'),
                });
                router.push(`/rooms/${result.roomId}`);
            } else {
                toast({
                    title: tc('error'),
                    description: result.error || t('createFailed'),
                    variant: 'destructive',
                });
            }
        } catch (err) {
            toast({
                title: tc('error'),
                description: t('createFailed'),
                variant: 'destructive',
            });
        }
    };

    const liveCount = rooms.filter(r => r.status === 'live').length;
    const scheduledCount = rooms.filter(r => r.status === 'scheduled').length;

    return (
        <RoleBasedGuard feature="LiveStreaming">
            <div className="space-y-6">
                {/* Hero Header */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 p-8 text-white">
                    <div className="absolute inset-0 opacity-10">
                        <div className="absolute -top-24 -right-24 w-96 h-96 bg-white rounded-full blur-3xl" />
                        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-white rounded-full blur-3xl" />
                    </div>

                    {/* Floating audio waves decoration */}
                    <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden md:flex items-end gap-1 opacity-30">
                        {[0.4, 0.7, 1, 0.8, 0.5, 0.9, 0.6].map((h, i) => (
                            <motion.div
                                key={i}
                                className="w-2 rounded-full bg-white"
                                animate={{ height: [`${h * 40}px`, `${h * 80}px`, `${h * 40}px`] }}
                                transition={{ duration: 1, repeat: Infinity, delay: i * 0.1 }}
                            />
                        ))}
                    </div>

                    <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <div className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                    <Radio className="h-6 w-6" />
                                </div>
                                <div>
                                    <h1 className="text-3xl font-bold">{t('title')}</h1>
                                    <p className="text-white/80">
                                        {t('subtitle')}
                                    </p>
                                </div>
                            </div>

                            {/* Stats */}
                            <div className="flex items-center gap-4 mt-4">
                                {liveCount > 0 && (
                                    <Badge className="bg-white/20 text-white border-white/30 gap-2">
                                        <span className="relative flex h-2 w-2">
                                            <span className="animate-ping absolute h-full w-full rounded-full bg-red-400" />
                                            <span className="relative rounded-full h-2 w-2 bg-red-500" />
                                        </span>
                                        {t('liveNow', { count: liveCount })}
                                    </Badge>
                                )}
                                {scheduledCount > 0 && (
                                    <Badge className="bg-white/20 text-white border-white/30 gap-1">
                                        <Calendar className="h-3 w-3" />
                                        {t('upcoming', { count: scheduledCount })}
                                    </Badge>
                                )}
                            </div>
                        </div>

                        {canCreateRoom ? (
                            <Button
                                size="lg"
                                onClick={() => setShowCreateDialog(true)}
                                className="bg-white text-green-600 hover:bg-white/90 gap-2 shadow-xl"
                            >
                                <Plus className="h-5 w-5" />
                                {t('startARoom')}
                            </Button>
                        ) : (
                            <p className="text-white/80 text-sm max-w-[200px]">
                                {t('hostsOnly')}
                            </p>
                        )}
                    </div>
                </div>

                {/* Search and Filters */}
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={t('search')}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10 h-11"
                        />
                    </div>

                    {/* On phones the filter row scrolls on its own instead of widening the page */}
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="min-w-0 max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        <TabsList className="h-11 w-max">
                            <TabsTrigger value="all" className="gap-2">
                                <Sparkles className="h-4 w-4" />
                                {t('all')}
                            </TabsTrigger>
                            <TabsTrigger value="live" className="gap-2">
                                <Zap className="h-4 w-4" />
                                {t('live')}
                            </TabsTrigger>
                            <TabsTrigger value="scheduled" className="gap-2">
                                <Calendar className="h-4 w-4" />
                                {t('scheduled')}
                            </TabsTrigger>
                            <TabsTrigger value="past" className="gap-2">
                                <History className="h-4 w-4" />
                                {t('past')}
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>
                </div>

                {/* Rooms Grid */}
                {activeTab === 'past' ? (
                    <div className="space-y-6">
                        {user?.uid && (
                            <PresenterRecommendations
                                userId={user.uid}
                                title={t('yourRecommendations')}
                                hideWhenEmpty
                            />
                        )}
                        {(() => {
                        const q = searchQuery.trim().toLowerCase();
                        const past = q
                            ? pastRooms.filter(r => r.title?.toLowerCase().includes(q) || r.hostName?.toLowerCase().includes(q))
                            : pastRooms;
                        if (past.length === 0) {
                            return (
                                <Card className="text-center py-16">
                                    <CardContent>
                                        <History className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                                        <h3 className="text-lg font-semibold mb-2">{t('noPast')}</h3>
                                        <p className="text-muted-foreground">
                                            {t('noPastBody')}
                                        </p>
                                    </CardContent>
                                </Card>
                            );
                        }
                        return (
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                {past.map(room => (
                                    <button
                                        key={room.id}
                                        onClick={() => router.push(`/rooms/${room.id}`)}
                                        className="text-left rounded-xl border p-4 hover:border-primary/50 hover:bg-muted/30 transition-colors flex items-center gap-3"
                                    >
                                        <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-600/20 flex items-center justify-center shrink-0">
                                            <Radio className="h-5 w-5 text-emerald-600" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium truncate">{room.title}</p>
                                            <p className="text-xs text-muted-foreground truncate">
                                                {room.hostName}
                                                {room.endedAt instanceof Date && ` · ${room.endedAt.toLocaleDateString()}`}
                                                {typeof room.peakParticipants === 'number' && ` · ${t('peak', { count: room.peakParticipants })}`}
                                            </p>
                                            <span className="inline-flex items-center gap-1 text-xs text-primary mt-1">
                                                <ClipboardList className="h-3 w-3" /> {t('viewRecap')}
                                            </span>
                                        </div>
                                        <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                                    </button>
                                ))}
                            </div>
                        );
                        })()}
                    </div>
                ) : isLoading ? (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-[280px] rounded-xl" />
                        ))}
                    </div>
                ) : filteredRooms.length === 0 ? (
                    <Card className="text-center py-16">
                        <CardContent>
                            <Radio className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                            <h3 className="text-lg font-semibold mb-2">{t('noRooms')}</h3>
                            <p className="text-muted-foreground mb-4">
                                {searchQuery
                                    ? t('tryOther')
                                    : canCreateRoom
                                        ? t('beFirst')
                                        : t('nothingNow')
                                }
                            </p>
                            {!searchQuery && canCreateRoom && (
                                <Button
                                    onClick={() => setShowCreateDialog(true)}
                                    className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                                >
                                    <Plus className="h-4 w-4 mr-2" />
                                    {t('startARoom')}
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <AnimatePresence mode="popLayout">
                            {filteredRooms.map((room) => (
                                <RoomCard
                                    key={room.id}
                                    room={room}
                                    currentUserId={user?.uid}
                                    onJoin={() => handleJoinRoom(room.id)}
                                    onRequestJoin={async () => {
                                        if (!user?.uid) return;
                                        try {
                                            const { requestToJoinRoomAction } = await import('@/app/actions/live-actions');
                                            const result = await requestToJoinRoomAction(room.id, await getIdTokenOrThrow());
                                            if (result.success) {
                                                // Check if user was already invited (approved)
                                                if (result.alreadyInvited) {
                                                    toast({
                                                        title: t('approved'),
                                                        description: t('joining'),
                                                    });
                                                    router.push(`/rooms/${room.id}`);
                                                } else {
                                                    toast({
                                                        title: t('requestSent'),
                                                        description: t('requestSentBody'),
                                                    });
                                                }
                                                // Real-time subscription will update the UI automatically
                                            } else {
                                                toast({
                                                    title: t('requestFailed'),
                                                    description: result.error || t('tryAgain'),
                                                    variant: 'destructive',
                                                });
                                            }
                                        } catch (err) {
                                            toast({
                                                title: tc('error'),
                                                description: t('joinRequestFailed'),
                                                variant: 'destructive',
                                            });
                                        }
                                    }}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                )}

                {/* Create Room Dialog */}
                <CreateRoomDialog
                    open={showCreateDialog}
                    onOpenChange={setShowCreateDialog}
                    onCreateRoom={handleCreateRoom}
                />
            </div>
        </RoleBasedGuard>
    );
}
