'use client';

import { useState, useEffect } from 'react';
import { Consultation, formatConsultationTime } from '@/types/video-consultation';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Video,
    VideoOff,
    Mic,
    MicOff,
    Settings,
    Clock,
    CheckCircle2,
    Sparkles,
    Volume2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface WaitingRoomProps {
    consultation: Consultation;
    onJoinCall: () => void;
    onCancel: () => void;
    isConsultantReady?: boolean;
}

// Floating orb animation background
function AnimatedBackground() {
    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {[...Array(5)].map((_, i) => (
                <motion.div
                    key={i}
                    className="absolute rounded-full bg-gradient-to-r from-violet-500/20 to-purple-500/20 blur-3xl"
                    style={{
                        width: `${200 + i * 100}px`,
                        height: `${200 + i * 100}px`,
                    }}
                    animate={{
                        x: [0, 100, 0],
                        y: [0, -50, 0],
                        scale: [1, 1.2, 1],
                    }}
                    transition={{
                        duration: 10 + i * 2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: i * 2,
                    }}
                    initial={{
                        left: `${20 + i * 15}%`,
                        top: `${10 + i * 10}%`,
                    }}
                />
            ))}
        </div>
    );
}

// Self-preview component
function SelfPreview({
    isVideoOn,
    isMuted,
    onToggleVideo,
    onToggleMute,
}: {
    isVideoOn: boolean;
    isMuted: boolean;
    onToggleVideo: () => void;
    onToggleMute: () => void;
}) {
    return (
        <div className="relative">
            <div className="w-64 aspect-video rounded-2xl overflow-hidden bg-gray-900 shadow-2xl ring-4 ring-white/10">
                {isVideoOn ? (
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-600 to-purple-800 flex items-center justify-center">
                        <motion.div
                            animate={{ scale: [1, 1.05, 1] }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="text-white/30 text-4xl"
                        >
                            📹
                        </motion.div>
                    </div>
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Avatar className="h-20 w-20">
                            <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-2xl">
                                You
                            </AvatarFallback>
                        </Avatar>
                    </div>
                )}

                {/* Camera/mic status */}
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-2">
                    <button
                        onClick={onToggleMute}
                        className={cn(
                            "p-2 rounded-full transition-all",
                            isMuted ? "bg-red-500" : "bg-white/20 hover:bg-white/30"
                        )}
                    >
                        {isMuted ? (
                            <MicOff className="h-4 w-4 text-white" />
                        ) : (
                            <Mic className="h-4 w-4 text-white" />
                        )}
                    </button>
                    <button
                        onClick={onToggleVideo}
                        className={cn(
                            "p-2 rounded-full transition-all",
                            !isVideoOn ? "bg-red-500" : "bg-white/20 hover:bg-white/30"
                        )}
                    >
                        {isVideoOn ? (
                            <Video className="h-4 w-4 text-white" />
                        ) : (
                            <VideoOff className="h-4 w-4 text-white" />
                        )}
                    </button>
                </div>
            </div>

            <p className="text-center text-sm text-muted-foreground mt-3">
                Check your camera and microphone
            </p>
        </div>
    );
}

// Countdown timer
function CountdownTimer({ targetTime }: { targetTime: Date }) {
    const [timeLeft, setTimeLeft] = useState({ mins: 0, secs: 0 });

    useEffect(() => {
        const calculateTime = () => {
            const now = new Date();
            const diff = Math.max(0, targetTime.getTime() - now.getTime());
            const mins = Math.floor(diff / 60000);
            const secs = Math.floor((diff % 60000) / 1000);
            setTimeLeft({ mins, secs });
        };

        calculateTime();
        const interval = setInterval(calculateTime, 1000);
        return () => clearInterval(interval);
    }, [targetTime]);

    if (timeLeft.mins === 0 && timeLeft.secs === 0) {
        return (
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex items-center gap-2 text-green-500"
            >
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-medium">Ready to join</span>
            </motion.div>
        );
    }

    return (
        <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 text-muted-foreground" />
            <div className="text-center">
                <div className="text-3xl font-bold font-mono">
                    {String(timeLeft.mins).padStart(2, '0')}:{String(timeLeft.secs).padStart(2, '0')}
                </div>
                <div className="text-xs text-muted-foreground">until start</div>
            </div>
        </div>
    );
}

// Readiness checklist
function ReadinessChecklist() {
    const [checks, setChecks] = useState({
        camera: false,
        microphone: false,
        sound: false,
    });

    useEffect(() => {
        // Simulate checking devices
        const timer1 = setTimeout(() => setChecks(c => ({ ...c, camera: true })), 500);
        const timer2 = setTimeout(() => setChecks(c => ({ ...c, microphone: true })), 1000);
        const timer3 = setTimeout(() => setChecks(c => ({ ...c, sound: true })), 1500);

        return () => {
            clearTimeout(timer1);
            clearTimeout(timer2);
            clearTimeout(timer3);
        };
    }, []);

    const items = [
        { key: 'camera', label: 'Camera detected', icon: Video },
        { key: 'microphone', label: 'Microphone working', icon: Mic },
        { key: 'sound', label: 'Speakers connected', icon: Volume2 },
    ];

    return (
        <div className="space-y-2">
            {items.map((item) => (
                <motion.div
                    key={item.key}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                    className="flex items-center gap-3 p-2 rounded-lg bg-muted/50"
                >
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{
                            scale: checks[item.key as keyof typeof checks] ? 1 : 0.8,
                            backgroundColor: checks[item.key as keyof typeof checks] ? 'rgb(34, 197, 94)' : 'rgb(156, 163, 175)'
                        }}
                        className="h-6 w-6 rounded-full flex items-center justify-center"
                    >
                        {checks[item.key as keyof typeof checks] ? (
                            <CheckCircle2 className="h-4 w-4 text-white" />
                        ) : (
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                className="h-3 w-3 border-2 border-white border-t-transparent rounded-full"
                            />
                        )}
                    </motion.div>
                    <span className="text-sm">{item.label}</span>
                </motion.div>
            ))}
        </div>
    );
}

export function WaitingRoom({
    consultation,
    onJoinCall,
    onCancel,
    isConsultantReady = false,
}: WaitingRoomProps) {
    const [isVideoOn, setIsVideoOn] = useState(true);
    const [isMuted, setIsMuted] = useState(false);
    const [canJoin, setCanJoin] = useState(false);

    // Check if it's time to join
    useEffect(() => {
        const checkTime = () => {
            const now = new Date();
            const scheduledTime = new Date(consultation.scheduledAt);
            const joinWindowStart = new Date(scheduledTime.getTime() - 5 * 60000);
            setCanJoin(now >= joinWindowStart);
        };

        checkTime();
        const interval = setInterval(checkTime, 1000);
        return () => clearInterval(interval);
    }, [consultation.scheduledAt]);

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-8 relative">
            <AnimatedBackground />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative z-10 max-w-2xl w-full"
            >
                <Card className="bg-background/80 backdrop-blur-xl border-white/10 shadow-2xl">
                    <CardContent className="p-8">
                        {/* Header */}
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
                                <Sparkles className="h-4 w-4" />
                                Video Consultation
                            </div>
                            <h1 className="text-2xl font-bold mb-2">{consultation.topic}</h1>
                            <p className="text-muted-foreground">
                                with {consultation.consultantName} • {formatConsultationTime(consultation.scheduledAt)}
                            </p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-8">
                            {/* Left: Self preview */}
                            <div className="flex flex-col items-center justify-center">
                                <SelfPreview
                                    isVideoOn={isVideoOn}
                                    isMuted={isMuted}
                                    onToggleVideo={() => setIsVideoOn(!isVideoOn)}
                                    onToggleMute={() => setIsMuted(!isMuted)}
                                />
                            </div>

                            {/* Right: Status & checklist */}
                            <div className="space-y-6">
                                {/* Consultant status */}
                                <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
                                    <Avatar className="h-12 w-12 ring-2 ring-background">
                                        <AvatarImage src={consultation.consultantPhotoURL} />
                                        <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                            {getInitials(consultation.consultantName)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                        <p className="font-medium">{consultation.consultantName}</p>
                                        <div className="flex items-center gap-2">
                                            {isConsultantReady ? (
                                                <Badge className="bg-green-500/20 text-green-500 border-green-500/30">
                                                    Ready
                                                </Badge>
                                            ) : (
                                                <Badge variant="secondary">
                                                    Waiting to join
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Countdown */}
                                <div className="flex justify-center">
                                    <CountdownTimer targetTime={consultation.scheduledAt} />
                                </div>

                                {/* Readiness checklist */}
                                <ReadinessChecklist />
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-between mt-8 pt-6 border-t">
                            <Button variant="ghost" onClick={onCancel}>
                                Leave waiting room
                            </Button>

                            <Button
                                size="lg"
                                onClick={onJoinCall}
                                disabled={!canJoin}
                                className={cn(
                                    "transition-all",
                                    canJoin
                                        ? "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-lg shadow-green-500/25"
                                        : ""
                                )}
                            >
                                <Video className="h-5 w-5 mr-2" />
                                {canJoin ? 'Join Call' : 'Waiting...'}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}
