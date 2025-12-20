'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
    StreamCategory,
    STREAM_CATEGORIES,
    BroadcastControls,
} from '@/types/live';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
    Radio,
    Video,
    VideoOff,
    Mic,
    MicOff,
    Monitor,
    Settings,
    Eye,
    MessageSquare,
    Users,
    Clock,
    Sparkles,
    AlertCircle,
    Check,
    ChevronLeft,
    Play,
    Square,
    Loader2,
    ScreenShare,
    ScreenShareOff,
    Disc,
    Wand2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';

// Preview component
function StreamPreview({
    controls,
    onToggleMic,
    onToggleCamera,
    onToggleScreenShare,
}: {
    controls: BroadcastControls;
    onToggleMic: () => void;
    onToggleCamera: () => void;
    onToggleScreenShare: () => void;
}) {
    return (
        <div className="relative aspect-video bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-2xl overflow-hidden">
            {/* Camera preview placeholder */}
            {controls.isCameraOn ? (
                <div className="absolute inset-0 flex items-center justify-center">
                    <motion.div
                        animate={{ scale: [1, 1.05, 1] }}
                        transition={{ duration: 3, repeat: Infinity }}
                    >
                        <Avatar className="h-32 w-32 ring-4 ring-white/20">
                            <AvatarFallback className="text-4xl bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                You
                            </AvatarFallback>
                        </Avatar>
                    </motion.div>
                </div>
            ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white/60">
                    <VideoOff className="h-16 w-16 mb-4" />
                    <p>Camera is off</p>
                </div>
            )}

            {/* Muted indicator */}
            {controls.isMuted && (
                <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/90 text-white text-sm">
                    <MicOff className="h-4 w-4" />
                    Muted
                </div>
            )}

            {/* Screen share indicator */}
            {controls.isScreenSharing && (
                <div className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/90 text-white text-sm">
                    <Monitor className="h-4 w-4" />
                    Sharing Screen
                </div>
            )}

            {/* Controls */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
                <Button
                    size="icon"
                    variant={controls.isMuted ? 'destructive' : 'secondary'}
                    onClick={onToggleMic}
                    className="h-12 w-12 rounded-full"
                >
                    {controls.isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </Button>
                <Button
                    size="icon"
                    variant={controls.isCameraOn ? 'secondary' : 'destructive'}
                    onClick={onToggleCamera}
                    className="h-12 w-12 rounded-full"
                >
                    {controls.isCameraOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                </Button>
                <Button
                    size="icon"
                    variant={controls.isScreenSharing ? 'default' : 'secondary'}
                    onClick={onToggleScreenShare}
                    className="h-12 w-12 rounded-full"
                >
                    {controls.isScreenSharing ? <ScreenShareOff className="h-5 w-5" /> : <ScreenShare className="h-5 w-5" />}
                </Button>
            </div>
        </div>
    );
}

// Category selector
function CategorySelector({
    selected,
    onSelect,
}: {
    selected: StreamCategory | null;
    onSelect: (category: StreamCategory) => void;
}) {
    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {STREAM_CATEGORIES.map((cat) => (
                <motion.button
                    key={cat.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelect(cat.id)}
                    className={cn(
                        "p-4 rounded-xl border-2 text-center transition-all",
                        selected === cat.id
                            ? "border-primary bg-primary/10"
                            : "border-muted hover:border-muted-foreground/20 hover:bg-muted/50"
                    )}
                >
                    <div className="text-2xl mb-2">{cat.icon}</div>
                    <p className="font-medium text-sm">{cat.label}</p>
                </motion.button>
            ))}
        </div>
    );
}

// Device check component
function DeviceCheck({ isReady, label }: { isReady: boolean; label: string }) {
    return (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
            <div className={cn(
                "h-8 w-8 rounded-full flex items-center justify-center",
                isReady ? "bg-green-500/20 text-green-500" : "bg-amber-500/20 text-amber-500"
            )}>
                {isReady ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            </div>
            <span className="text-sm">{label}</span>
            <Badge variant={isReady ? 'default' : 'secondary'} className="ml-auto text-xs">
                {isReady ? 'Ready' : 'Check'}
            </Badge>
        </div>
    );
}

export default function BroadcasterStudioPage() {
    const router = useRouter();
    const { toast } = useToast();

    // Stream settings
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState<StreamCategory | null>(null);
    const [isPublic, setIsPublic] = useState(true);
    const [enableChat, setEnableChat] = useState(true);
    const [enableRecording, setEnableRecording] = useState(true);

    // Broadcast controls
    const [controls, setControls] = useState<BroadcastControls>({
        isMuted: false,
        isCameraOn: true,
        isScreenSharing: false,
        isRecording: false,
        isChatVisible: true,
        isViewerListVisible: false,
        quality: 'auto',
    });

    // Stream state
    const [isLive, setIsLive] = useState(false);
    const [isStarting, setIsStarting] = useState(false);
    const [streamDuration, setStreamDuration] = useState(0);
    const [viewerCount, setViewerCount] = useState(0);

    // Device checks
    const [cameraReady, setCameraReady] = useState(true);
    const [micReady, setMicReady] = useState(true);
    const [connectionReady, setConnectionReady] = useState(true);

    // Duration timer
    useEffect(() => {
        if (!isLive) return;
        const timer = setInterval(() => {
            setStreamDuration(d => d + 1);
            // Simulate viewer count changes
            setViewerCount(v => Math.max(0, v + Math.floor(Math.random() * 5) - 2));
        }, 1000);
        return () => clearInterval(timer);
    }, [isLive]);

    const toggleMic = () => setControls(c => ({ ...c, isMuted: !c.isMuted }));
    const toggleCamera = () => setControls(c => ({ ...c, isCameraOn: !c.isCameraOn }));
    const toggleScreenShare = () => setControls(c => ({ ...c, isScreenSharing: !c.isScreenSharing }));

    const canGoLive = title.trim() && category && cameraReady && micReady && connectionReady;

    const handleGoLive = async () => {
        if (!canGoLive) return;

        setIsStarting(true);
        await new Promise(resolve => setTimeout(resolve, 2000));
        setIsLive(true);
        setIsStarting(false);
        setViewerCount(Math.floor(Math.random() * 50) + 10);

        toast({
            title: "You're LIVE! 🎬",
            description: "Your stream has started. Share the link with your audience!",
        });
    };

    const handleEndStream = async () => {
        setIsLive(false);
        setStreamDuration(0);
        setViewerCount(0);

        toast({
            title: "Stream ended",
            description: `You streamed for ${Math.floor(streamDuration / 60)} minutes`,
        });

        router.push('/live');
    };

    const formatDuration = (seconds: number) => {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        if (hrs > 0) {
            return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" asChild>
                        <Link href="/live">
                            <ChevronLeft className="h-4 w-4 mr-2" />
                            Back
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Radio className="h-6 w-6 text-red-500" />
                            Streaming Studio
                        </h1>
                        <p className="text-muted-foreground">Set up and start your live stream</p>
                    </div>
                </div>

                {isLive && (
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500 text-white">
                            <motion.span
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ duration: 1, repeat: Infinity }}
                                className="h-2 w-2 rounded-full bg-white"
                            />
                            LIVE
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                            <Eye className="h-4 w-4" />
                            {viewerCount} viewers
                        </div>
                        <div className="flex items-center gap-2 text-sm font-mono">
                            <Clock className="h-4 w-4" />
                            {formatDuration(streamDuration)}
                        </div>
                    </div>
                )}
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                {/* Preview */}
                <div className="lg:col-span-2 space-y-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg">Preview</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <StreamPreview
                                controls={controls}
                                onToggleMic={toggleMic}
                                onToggleCamera={toggleCamera}
                                onToggleScreenShare={toggleScreenShare}
                            />
                        </CardContent>
                    </Card>

                    {/* Stream details - only show when not live */}
                    {!isLive && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Wand2 className="h-5 w-5 text-violet-500" />
                                    Stream Details
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-2">
                                    <Label htmlFor="title">Stream Title *</Label>
                                    <Input
                                        id="title"
                                        placeholder="What are you streaming today?"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        className="text-lg"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="description">Description</Label>
                                    <Textarea
                                        id="description"
                                        placeholder="Tell viewers what to expect..."
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        rows={3}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Category *</Label>
                                    <CategorySelector selected={category} onSelect={setCategory} />
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Sidebar */}
                <div className="space-y-4">
                    {/* Go Live button */}
                    <Card className={cn(
                        "overflow-hidden",
                        isLive && "ring-2 ring-red-500"
                    )}>
                        <CardContent className="p-6">
                            {isLive ? (
                                <Button
                                    onClick={handleEndStream}
                                    variant="destructive"
                                    className="w-full h-14 text-lg gap-2"
                                >
                                    <Square className="h-5 w-5" />
                                    End Stream
                                </Button>
                            ) : (
                                <Button
                                    onClick={handleGoLive}
                                    disabled={!canGoLive || isStarting}
                                    className="w-full h-14 text-lg gap-2 bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700"
                                >
                                    {isStarting ? (
                                        <>
                                            <Loader2 className="h-5 w-5 animate-spin" />
                                            Going Live...
                                        </>
                                    ) : (
                                        <>
                                            <Play className="h-5 w-5" />
                                            Go Live
                                        </>
                                    )}
                                </Button>
                            )}

                            {!canGoLive && !isLive && (
                                <p className="text-sm text-muted-foreground text-center mt-3">
                                    Add a title and category to go live
                                </p>
                            )}
                        </CardContent>
                    </Card>

                    {/* Device checks */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">Device Check</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <DeviceCheck isReady={cameraReady} label="Camera" />
                            <DeviceCheck isReady={micReady} label="Microphone" />
                            <DeviceCheck isReady={connectionReady} label="Connection" />
                        </CardContent>
                    </Card>

                    {/* Stream settings */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <Settings className="h-4 w-4" />
                                Settings
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="public" className="text-sm">Public Stream</Label>
                                <Switch
                                    id="public"
                                    checked={isPublic}
                                    onCheckedChange={setIsPublic}
                                />
                            </div>
                            <div className="flex items-center justify-between">
                                <Label htmlFor="chat" className="text-sm">Enable Chat</Label>
                                <Switch
                                    id="chat"
                                    checked={enableChat}
                                    onCheckedChange={setEnableChat}
                                />
                            </div>
                            <div className="flex items-center justify-between">
                                <Label htmlFor="recording" className="text-sm">Save Recording</Label>
                                <Switch
                                    id="recording"
                                    checked={enableRecording}
                                    onCheckedChange={setEnableRecording}
                                />
                            </div>

                            <Separator />

                            <div className="space-y-2">
                                <Label className="text-sm">Quality</Label>
                                <Select
                                    value={controls.quality}
                                    onValueChange={(v) => setControls(c => ({ ...c, quality: v as any }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="auto">Auto</SelectItem>
                                        <SelectItem value="1080p">1080p HD</SelectItem>
                                        <SelectItem value="720p">720p</SelectItem>
                                        <SelectItem value="480p">480p</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Live stats - only when live */}
                    {isLive && (
                        <Card className="bg-gradient-to-br from-violet-500/10 to-purple-500/10 border-violet-500/20">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium">Live Stats</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="text-center p-3 rounded-lg bg-background/50">
                                        <p className="text-2xl font-bold">{viewerCount}</p>
                                        <p className="text-xs text-muted-foreground">Viewers</p>
                                    </div>
                                    <div className="text-center p-3 rounded-lg bg-background/50">
                                        <p className="text-2xl font-bold font-mono">{formatDuration(streamDuration)}</p>
                                        <p className="text-xs text-muted-foreground">Duration</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
