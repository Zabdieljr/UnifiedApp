'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import {
    ConsultationParticipant,
    VideoCallControls,
    VirtualBackground,
    CallQualityMetrics,
    VIRTUAL_BACKGROUNDS
} from '@/types/video-consultation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    Mic,
    MicOff,
    Video,
    VideoOff,
    Phone,
    PhoneOff,
    Monitor,
    Maximize2,
    Minimize2,
    MessageSquare,
    Users,
    Settings,
    MoreVertical,
    Sparkles,
    Wifi,
    WifiOff,
    Circle,
    PictureInPicture2,
    Palette,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface VideoCallInterfaceProps {
    localParticipant: ConsultationParticipant;
    remoteParticipants: ConsultationParticipant[];
    controls: VideoCallControls;
    onToggleMute: () => void;
    onToggleVideo: () => void;
    onToggleScreenShare: () => void;
    onToggleRecording: () => void;
    onToggleFullscreen: () => void;
    onTogglePiP: () => void;
    onToggleChat: () => void;
    onEndCall: () => void;
    onChangeBackground: (bg: VirtualBackground) => void;
    duration: number; // Seconds
    quality?: CallQualityMetrics;
    isConnecting?: boolean;
}

// Call duration timer
function CallTimer({ seconds }: { seconds: number }) {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    const format = (n: number) => n.toString().padStart(2, '0');

    return (
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/30 backdrop-blur-sm text-white text-sm font-mono">
            <Circle className="h-2 w-2 fill-red-500 text-red-500 animate-pulse" />
            {hours > 0 && `${format(hours)}:`}{format(mins)}:{format(secs)}
        </div>
    );
}

// Connection quality indicator
function QualityIndicator({ quality }: { quality?: CallQualityMetrics }) {
    const getQualityLevel = () => {
        if (!quality) return 'unknown';
        if (quality.latency < 50 && quality.packetLoss < 0.5) return 'excellent';
        if (quality.latency < 150 && quality.packetLoss < 2) return 'good';
        return 'poor';
    };

    const level = getQualityLevel();
    const bars = level === 'excellent' ? 4 : level === 'good' ? 3 : level === 'poor' ? 1 : 2;

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <div className="flex items-end gap-0.5 h-4">
                        {[1, 2, 3, 4].map((i) => (
                            <div
                                key={i}
                                className={cn(
                                    "w-1 rounded-full transition-all",
                                    i <= bars
                                        ? level === 'excellent' ? 'bg-green-500'
                                            : level === 'good' ? 'bg-yellow-500'
                                                : 'bg-red-500'
                                        : 'bg-white/30'
                                )}
                                style={{ height: `${i * 4}px` }}
                            />
                        ))}
                    </div>
                </TooltipTrigger>
                <TooltipContent>
                    <p className="font-medium capitalize">{level} connection</p>
                    {quality && (
                        <p className="text-xs text-muted-foreground">
                            {quality.latency}ms latency
                        </p>
                    )}
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

// Single video tile component
function VideoTile({
    participant,
    isLocal = false,
    isPrimary = false,
    showName = true,
}: {
    participant: ConsultationParticipant & { stream?: MediaStream };
    isLocal?: boolean;
    isPrimary?: boolean;
    showName?: boolean;
}) {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (videoRef.current && participant.stream) {
            videoRef.current.srcObject = participant.stream;
        }
    }, [participant.stream]);

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <div className={cn(
            "relative rounded-2xl overflow-hidden bg-gradient-to-br from-gray-800 to-gray-900",
            isPrimary ? "w-full h-full" : "w-full aspect-video",
            isLocal && !isPrimary && "ring-2 ring-primary/50"
        )}>
            {/* Video Element */}
            {participant.isVideoOn && participant.stream ? (
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted={isLocal} // Always mute local video to prevent feedback
                    className={cn(
                        "w-full h-full object-cover",
                        isLocal && "scale-x-[-1]" // Mirror local video
                    )}
                />
            ) : participant.isVideoOn ? (
                // Fallback if video on but no stream yet (or loading)
                <div className="absolute inset-0 bg-gradient-to-br from-violet-600 to-purple-800 flex items-center justify-center">
                    <div className="text-white/20 text-6xl animate-pulse">📹</div>
                </div>
            ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                    <Avatar className={cn(
                        "ring-4 ring-white/10",
                        isPrimary ? "h-32 w-32" : "h-16 w-16"
                    )}>
                        <AvatarImage src={participant.photoURL} />
                        <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-2xl">
                            {getInitials(participant.displayName)}
                        </AvatarFallback>
                    </Avatar>
                </div>
            )}

            {/* Participant info overlay */}
            {showName && (
                <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="text-white text-sm font-medium">
                                {isLocal ? 'You' : participant.displayName}
                            </span>
                            {participant.role === 'host' && (
                                <Badge variant="secondary" className="text-xs bg-amber-500/20 text-amber-400 border-amber-500/30">
                                    Host
                                </Badge>
                            )}
                        </div>

                        <div className="flex items-center gap-1.5">
                            {participant.isMuted && (
                                <div className="p-1 rounded-full bg-red-500/80">
                                    <MicOff className="h-3 w-3 text-white" />
                                </div>
                            )}
                            {!participant.isVideoOn && (
                                <div className="p-1 rounded-full bg-red-500/80">
                                    <VideoOff className="h-3 w-3 text-white" />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Speaking indicator */}
            {!participant.isMuted && (
                <motion.div
                    className="absolute inset-0 rounded-2xl ring-4 ring-green-500 pointer-events-none"
                    animate={{ opacity: [0, 0.5, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                />
            )}

            {/* Screen share indicator */}
            {participant.isScreenSharing && (
                <div className="absolute top-3 right-3">
                    <Badge className="bg-blue-500 text-white gap-1">
                        <Monitor className="h-3 w-3" />
                        Sharing
                    </Badge>
                </div>
            )}
        </div>
    );
}

// Control button component
function ControlButton({
    icon: Icon,
    label,
    isActive = false,
    isDestructive = false,
    onClick,
    disabled = false,
}: {
    icon: React.ElementType;
    label: string;
    isActive?: boolean;
    isDestructive?: boolean;
    onClick: () => void;
    disabled?: boolean;
}) {
    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClick}
                        disabled={disabled}
                        className={cn(
                            "h-12 w-12 rounded-full transition-all",
                            isDestructive
                                ? "bg-red-500 hover:bg-red-600 text-white"
                                : isActive
                                    ? "bg-white/20 text-white hover:bg-white/30"
                                    : "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
                        )}
                    >
                        <Icon className="h-5 w-5" />
                    </Button>
                </TooltipTrigger>
                <TooltipContent side="top">{label}</TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

export function VideoCallInterface({
    localParticipant,
    remoteParticipants,
    controls,
    onToggleMute,
    onToggleVideo,
    onToggleScreenShare,
    onToggleRecording,
    onToggleFullscreen,
    onTogglePiP,
    onToggleChat,
    onEndCall,
    onChangeBackground,
    duration,
    quality,
    isConnecting = false,
}: VideoCallInterfaceProps) {
    const [showMoreControls, setShowMoreControls] = useState(false);
    const [showBackgrounds, setShowBackgrounds] = useState(false);
    const primaryParticipant = remoteParticipants[0] || localParticipant;

    return (
        <div className="relative w-full h-full bg-black flex flex-col">
            {/* Connecting overlay */}
            <AnimatePresence>
                {isConnecting && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center"
                    >
                        <motion.div
                            animate={{ scale: [1, 1.1, 1] }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                            className="mb-6"
                        >
                            <Video className="h-16 w-16 text-primary" />
                        </motion.div>
                        <h2 className="text-2xl font-semibold text-white mb-2">Connecting...</h2>
                        <p className="text-white/60">Setting up your video call</p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main video area */}
            <div className="flex-1 relative">
                {/* Primary video (remote participant or screen share) */}
                <VideoTile
                    participant={primaryParticipant}
                    isPrimary
                    showName={remoteParticipants.length > 0}
                />

                {/* Picture-in-picture self view */}
                {remoteParticipants.length > 0 && (
                    <motion.div
                        drag
                        dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
                        className="absolute bottom-24 right-4 w-48 aspect-video rounded-xl overflow-hidden shadow-2xl cursor-move"
                    >
                        <VideoTile
                            participant={localParticipant}
                            isLocal
                            showName={false}
                        />
                    </motion.div>
                )}

                {/* Top bar overlay */}
                <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/50 to-transparent">
                    <div className="flex items-center justify-between">
                        {/* Call timer & recording */}
                        <div className="flex items-center gap-3">
                            <CallTimer seconds={duration} />
                            {controls.isRecording && (
                                <Badge className="bg-red-500 text-white gap-1 animate-pulse">
                                    <Circle className="h-2 w-2 fill-current" />
                                    REC
                                </Badge>
                            )}
                        </div>

                        {/* Connection quality */}
                        <QualityIndicator quality={quality} />
                    </div>
                </div>

                {/* Additional participants (if group call) */}
                {remoteParticipants.length > 1 && (
                    <div className="absolute top-20 right-4 flex flex-col gap-2">
                        {remoteParticipants.slice(1, 4).map((p) => (
                            <motion.div
                                key={p.userId}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="w-32 aspect-video rounded-lg overflow-hidden shadow-lg"
                            >
                                <VideoTile participant={p} showName />
                            </motion.div>
                        ))}
                        {remoteParticipants.length > 4 && (
                            <div className="w-32 h-20 rounded-lg bg-gray-800 flex items-center justify-center">
                                <span className="text-white text-sm">+{remoteParticipants.length - 4} more</span>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Virtual background picker */}
            <AnimatePresence>
                {showBackgrounds && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        className="absolute bottom-28 left-1/2 -translate-x-1/2 bg-gray-900/95 backdrop-blur-xl rounded-2xl p-4 shadow-2xl"
                    >
                        <h4 className="text-white text-sm font-medium mb-3">Virtual Background</h4>
                        <div className="flex gap-2">
                            {VIRTUAL_BACKGROUNDS.map((bg, i) => (
                                <button
                                    key={i}
                                    onClick={() => {
                                        onChangeBackground(bg);
                                        setShowBackgrounds(false);
                                    }}
                                    className={cn(
                                        "w-16 h-12 rounded-lg overflow-hidden transition-all",
                                        "hover:ring-2 hover:ring-primary hover:scale-105",
                                        controls.virtualBackground?.type === bg.type &&
                                        controls.virtualBackground?.imageUrl === bg.imageUrl &&
                                        "ring-2 ring-primary"
                                    )}
                                >
                                    {bg.type === 'none' && (
                                        <div className="w-full h-full bg-gray-700 flex items-center justify-center text-xs text-white">
                                            None
                                        </div>
                                    )}
                                    {bg.type === 'blur' && (
                                        <div className="w-full h-full bg-gradient-to-br from-purple-900 to-blue-900 blur-sm flex items-center justify-center">
                                            <span className="text-white text-xs blur-none">Blur</span>
                                        </div>
                                    )}
                                    {bg.type === 'image' && (
                                        <div
                                            className="w-full h-full bg-cover bg-center"
                                            style={{ backgroundImage: `url(${bg.imageUrl})` }}
                                        />
                                    )}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Control bar */}
            <motion.div
                initial={{ y: 100 }}
                animate={{ y: 0 }}
                className="absolute bottom-0 left-0 right-0 p-4"
            >
                <div className="flex items-center justify-center gap-3 bg-gray-900/80 backdrop-blur-xl rounded-2xl p-3 max-w-xl mx-auto">
                    {/* Mute */}
                    <ControlButton
                        icon={controls.isMuted ? MicOff : Mic}
                        label={controls.isMuted ? 'Unmute' : 'Mute'}
                        isActive={!controls.isMuted}
                        onClick={onToggleMute}
                    />

                    {/* Video */}
                    <ControlButton
                        icon={controls.isVideoOn ? Video : VideoOff}
                        label={controls.isVideoOn ? 'Turn off camera' : 'Turn on camera'}
                        isActive={controls.isVideoOn}
                        onClick={onToggleVideo}
                    />

                    {/* Screen share */}
                    <ControlButton
                        icon={Monitor}
                        label={controls.isScreenSharing ? 'Stop sharing' : 'Share screen'}
                        isActive={controls.isScreenSharing}
                        onClick={onToggleScreenShare}
                    />

                    {/* Virtual background */}
                    <ControlButton
                        icon={Palette}
                        label="Virtual background"
                        isActive={showBackgrounds}
                        onClick={() => setShowBackgrounds(!showBackgrounds)}
                    />

                    {/* Divider */}
                    <div className="w-px h-8 bg-white/20" />

                    {/* Chat */}
                    <ControlButton
                        icon={MessageSquare}
                        label="Chat"
                        isActive={controls.showChat}
                        onClick={onToggleChat}
                    />

                    {/* Record */}
                    <ControlButton
                        icon={Circle}
                        label={controls.isRecording ? 'Stop recording' : 'Start recording'}
                        isActive={controls.isRecording}
                        onClick={onToggleRecording}
                    />

                    {/* Fullscreen */}
                    <ControlButton
                        icon={controls.isFullscreen ? Minimize2 : Maximize2}
                        label={controls.isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                        onClick={onToggleFullscreen}
                    />

                    {/* Divider */}
                    <div className="w-px h-8 bg-white/20" />

                    {/* End call */}
                    <ControlButton
                        icon={PhoneOff}
                        label="End call"
                        isDestructive
                        onClick={onEndCall}
                    />
                </div>
            </motion.div>
        </div>
    );
}
