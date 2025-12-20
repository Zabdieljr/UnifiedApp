'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useUser } from '@/firebase';
import {
    Consultation,
    ConsultationParticipant,
    VideoCallControls,
    VirtualBackground,
    CallQualityMetrics
} from '@/types/video-consultation';
import { VideoCallInterface } from '@/components/consultations/video-call-interface';
import { WaitingRoom } from '@/components/consultations/waiting-room';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Video, Star, FileText, Download, Sparkles, ChevronLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';

// Mock consultation data
function generateMockConsultation(id: string): Consultation {
    const now = new Date();
    return {
        id,
        type: 'one-on-one',
        status: 'scheduled',
        consultantId: 'consultant-1',
        consultantName: 'Dr. Sarah Chen',
        consultantPhotoURL: undefined,
        clientId: 'current-user',
        clientName: 'You',
        participants: [],
        scheduledAt: new Date(now.getTime() + 60000), // 1 min from now for demo
        duration: 30,
        timezone: 'America/New_York',
        topic: 'Q4 Strategy Review',
        description: 'Discussing growth strategies for next quarter.',
        isRecordingEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        peakParticipants: 0,
        handsRaisedCount: 0,
        reactionsCount: 0,
    };
}

type CallState = 'loading' | 'waiting' | 'connecting' | 'in-call' | 'ended';

export default function VideoConsultationCallPage() {
    const router = useRouter();
    const params = useParams();
    const consultationId = params.consultationId as string;
    const { user } = useUser();
    const { toast } = useToast();

    const [consultation, setConsultation] = useState<Consultation | null>(null);
    const [callState, setCallState] = useState<CallState>('loading');
    const [callDuration, setCallDuration] = useState(0);
    const [isConsultantReady, setIsConsultantReady] = useState(false);

    // Participants
    const [localParticipant, setLocalParticipant] = useState<ConsultationParticipant>({
        userId: 'current-user',
        displayName: user?.displayName || 'You',
        photoURL: user?.photoURL || undefined,
        role: 'client',
        isConnected: true,
        isMuted: true,
        isVideoOn: true,
        isScreenSharing: false,
        connectionQuality: 'excellent',
    });

    const [remoteParticipants, setRemoteParticipants] = useState<ConsultationParticipant[]>([]);

    // Controls
    const [controls, setControls] = useState<VideoCallControls>({
        isMuted: true,
        isVideoOn: true,
        isScreenSharing: false,
        isRecording: false,
        isFullscreen: false,
        isPictureInPicture: false,
        showChat: false,
        showParticipants: false,
        virtualBackground: null,
    });

    // Quality metrics
    const [quality, setQuality] = useState<CallQualityMetrics>({
        latency: 35,
        packetLoss: 0.1,
        bitrate: 2500,
        frameRate: 30,
        resolution: '1280x720',
    });

    // Load consultation
    useEffect(() => {
        const loadConsultation = async () => {
            await new Promise(resolve => setTimeout(resolve, 800));
            const data = generateMockConsultation(consultationId);
            setConsultation(data);
            setCallState('waiting');

            // Simulate consultant joining after 5 seconds
            setTimeout(() => setIsConsultantReady(true), 5000);
        };
        loadConsultation();
    }, [consultationId]);

    // Call duration timer
    useEffect(() => {
        if (callState !== 'in-call') return;

        const interval = setInterval(() => {
            setCallDuration(d => d + 1);
        }, 1000);

        return () => clearInterval(interval);
    }, [callState]);

    // Handle joining the call
    const handleJoinCall = useCallback(() => {
        setCallState('connecting');

        // Simulate connection
        setTimeout(() => {
            setCallState('in-call');

            // Add remote participant (consultant)
            setRemoteParticipants([{
                userId: consultation?.consultantId || 'consultant-1',
                displayName: consultation?.consultantName || 'Consultant',
                photoURL: consultation?.consultantPhotoURL,
                role: 'host',
                isConnected: true,
                isMuted: false,
                isVideoOn: true,
                isScreenSharing: false,
                connectionQuality: 'excellent',
            }]);

            toast({
                title: 'Connected!',
                description: `You're now in a call with ${consultation?.consultantName}`,
                duration: 3000,
            });
        }, 2000);
    }, [consultation, toast]);

    // Handle ending the call
    const handleEndCall = useCallback(() => {
        setCallState('ended');
        setRemoteParticipants([]);

        toast({
            title: 'Call ended',
            description: `Duration: ${Math.floor(callDuration / 60)}:${(callDuration % 60).toString().padStart(2, '0')}`,
        });
    }, [callDuration, toast]);

    // Control handlers
    const handleToggleMute = useCallback(() => {
        setControls(prev => ({ ...prev, isMuted: !prev.isMuted }));
        setLocalParticipant(prev => ({ ...prev, isMuted: !prev.isMuted }));
    }, []);

    const handleToggleVideo = useCallback(() => {
        setControls(prev => ({ ...prev, isVideoOn: !prev.isVideoOn }));
        setLocalParticipant(prev => ({ ...prev, isVideoOn: !prev.isVideoOn }));
    }, []);

    const handleToggleScreenShare = useCallback(() => {
        setControls(prev => ({ ...prev, isScreenSharing: !prev.isScreenSharing }));
        setLocalParticipant(prev => ({ ...prev, isScreenSharing: !prev.isScreenSharing }));
        toast({
            title: controls.isScreenSharing ? 'Screen sharing stopped' : 'Screen sharing started',
            duration: 2000,
        });
    }, [controls.isScreenSharing, toast]);

    const handleToggleRecording = useCallback(() => {
        setControls(prev => ({ ...prev, isRecording: !prev.isRecording }));
        toast({
            title: controls.isRecording ? 'Recording stopped' : 'Recording started',
            description: controls.isRecording ? 'Your recording has been saved' : 'This session is being recorded',
            duration: 3000,
        });
    }, [controls.isRecording, toast]);

    const handleToggleFullscreen = useCallback(() => {
        setControls(prev => ({ ...prev, isFullscreen: !prev.isFullscreen }));
        if (!controls.isFullscreen) {
            document.documentElement.requestFullscreen?.();
        } else {
            document.exitFullscreen?.();
        }
    }, [controls.isFullscreen]);

    const handleTogglePiP = useCallback(() => {
        setControls(prev => ({ ...prev, isPictureInPicture: !prev.isPictureInPicture }));
    }, []);

    const handleToggleChat = useCallback(() => {
        setControls(prev => ({ ...prev, showChat: !prev.showChat }));
    }, []);

    const handleChangeBackground = useCallback((bg: VirtualBackground) => {
        setControls(prev => ({ ...prev, virtualBackground: bg }));
        toast({
            title: 'Background changed',
            duration: 2000,
        });
    }, [toast]);

    // Loading state
    if (callState === 'loading' || !consultation) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <Video className="h-16 w-16 mx-auto mb-4 text-primary animate-pulse" />
                    <p className="text-muted-foreground">Loading consultation...</p>
                </div>
            </div>
        );
    }

    // Waiting room
    if (callState === 'waiting') {
        return (
            <WaitingRoom
                consultation={consultation}
                onJoinCall={handleJoinCall}
                onCancel={() => router.push('/video-consultations')}
                isConsultantReady={isConsultantReady}
            />
        );
    }

    // In-call or connecting
    if (callState === 'in-call' || callState === 'connecting') {
        return (
            <div className="fixed inset-0 z-50">
                <VideoCallInterface
                    localParticipant={localParticipant}
                    remoteParticipants={remoteParticipants}
                    controls={controls}
                    onToggleMute={handleToggleMute}
                    onToggleVideo={handleToggleVideo}
                    onToggleScreenShare={handleToggleScreenShare}
                    onToggleRecording={handleToggleRecording}
                    onToggleFullscreen={handleToggleFullscreen}
                    onTogglePiP={handleTogglePiP}
                    onToggleChat={handleToggleChat}
                    onEndCall={handleEndCall}
                    onChangeBackground={handleChangeBackground}
                    duration={callDuration}
                    quality={quality}
                    isConnecting={callState === 'connecting'}
                />
            </div>
        );
    }

    // Call ended
    return (
        <div className="min-h-screen flex items-center justify-center p-8">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
            >
                <Card className="max-w-lg p-8 text-center">
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                        className="h-20 w-20 rounded-full bg-green-500/20 mx-auto mb-6 flex items-center justify-center"
                    >
                        <Video className="h-10 w-10 text-green-500" />
                    </motion.div>

                    <h1 className="text-2xl font-bold mb-2">Call Completed!</h1>
                    <p className="text-muted-foreground mb-6">
                        Your consultation with {consultation.consultantName} has ended.
                    </p>

                    <div className="bg-muted/50 rounded-xl p-4 mb-6 text-left space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Duration</span>
                            <span className="font-medium">
                                {Math.floor(callDuration / 60)}:{(callDuration % 60).toString().padStart(2, '0')}
                            </span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Topic</span>
                            <span className="font-medium">{consultation.topic}</span>
                        </div>
                    </div>

                    {/* Rate the call */}
                    <div className="mb-6">
                        <p className="text-sm text-muted-foreground mb-2">Rate your experience</p>
                        <div className="flex justify-center gap-1">
                            {[1, 2, 3, 4, 5].map((i) => (
                                <button
                                    key={i}
                                    className="p-1 hover:scale-110 transition-transform"
                                    onClick={() => toast({ title: 'Thanks for your feedback!', duration: 2000 })}
                                >
                                    <Star className="h-8 w-8 text-amber-400 hover:fill-amber-400" />
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="space-y-2">
                        <Button asChild className="w-full gap-2">
                            <Link href="/video-consultations">
                                <ChevronLeft className="h-4 w-4" />
                                Back to Consultations
                            </Link>
                        </Button>
                        {consultation.aiSummary && (
                            <Button variant="outline" className="w-full gap-2">
                                <Sparkles className="h-4 w-4" />
                                View AI Summary
                            </Button>
                        )}
                    </div>
                </Card>
            </motion.div>
        </div>
    );
}
