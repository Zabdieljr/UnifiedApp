'use client';

import { useState, useEffect, useRef, use, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, db } from '@/firebase';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import {
    getConsultationByIdAction,
    startSessionAction,
    endSessionAction,
    submitSessionRatingAction
} from '@/app/actions/consultation-actions';
import { Consultation } from '@/types/video-consultation';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { doc, onSnapshot, updateDoc, setDoc, collection, addDoc, deleteDoc, getDocs } from 'firebase/firestore';
import {
    Mic,
    MicOff,
    Video,
    VideoOff,
    PhoneOff,
    MonitorUp,
    MessageSquare,
    Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SessionTimer } from '@/components/consultations/session-timer';
import { PostCallRating } from '@/components/consultations/post-call-rating';

// WebRTC configuration
const rtcConfig: RTCConfiguration = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
    ],
};

export default function VideoCallPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const { user } = useUser();
    const { toast } = useToast();

    const [consultation, setConsultation] = useState<Consultation | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [status, setStatus] = useState<'connecting' | 'connected' | 'ended'>('connecting');
    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

    // Controls
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(false);
    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const [showChat, setShowChat] = useState(false);
    const [elapsedTime, setElapsedTime] = useState(0);

    // Chat state
    const [chatMessages, setChatMessages] = useState<Array<{
        id: string;
        userId: string;
        userName: string;
        content: string;
        timestamp: Date;
    }>>([]);
    const [newMessage, setNewMessage] = useState('');

    // Session tracking
    const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null);
    const [showRatingModal, setShowRatingModal] = useState(false);
    const [finalDuration, setFinalDuration] = useState(0);

    // Screen share ref
    const screenStreamRef = useRef<MediaStream | null>(null);

    const localVideoRef = useRef<HTMLVideoElement>(null);
    const remoteVideoRef = useRef<HTMLVideoElement>(null);
    const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
    const iceCandidatesQueue = useRef<RTCIceCandidate[]>([]);
    const sessionStartedRef = useRef(false); // Track if session start was already triggered

    // Load Consultation Data
    useEffect(() => {
        async function load() {
            if (!user) return;
            try {
                const { consultation, error } = await getConsultationByIdAction(await getIdTokenOrThrow(), id);
                if (error || !consultation) {
                    toast({ title: 'Error', description: 'Consultation not found', variant: 'destructive' });
                    router.push('/video-consultations');
                    return;
                }

                // Verify participant
                if (consultation.clientId !== user.uid && consultation.consultantId !== user.uid) {
                    toast({ title: 'Access Denied', description: 'You are not a participant in this call.', variant: 'destructive' });
                    router.push('/video-consultations');
                    return;
                }

                setConsultation(consultation);

                // Initialize sessionStartTime from existing actualStartTime if session already started
                if (consultation.actualStartTime && !sessionStartedRef.current) {
                    const startTime = consultation.actualStartTime instanceof Date
                        ? consultation.actualStartTime
                        : new Date(consultation.actualStartTime);
                    setSessionStartTime(startTime);
                    sessionStartedRef.current = true;
                    console.log('[Session] Restoring start time from Firestore:', startTime);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        }
        load();
    }, [id, user, router, toast]);

    // Initialize WebRTC
    useEffect(() => {
        if (!consultation || !user) return;

        // Prevent re-initialization if already connected or setting up
        if (peerConnectionRef.current) {
            console.log('[WebRTC] Already setup, skipping...');
            return;
        }

        console.log('[WebRTC] Starting setup for consultation:', id);

        let pc: RTCPeerConnection;
        let unsubscribeOffer: (() => void) | undefined;
        let unsubscribeAnswer: (() => void) | undefined;
        let unsubscribeOfferCandidates: (() => void) | undefined;
        let unsubscribeAnswerCandidates: (() => void) | undefined;

        async function setupWebRTC() {
            try {
                // 1. Get local media FIRST
                let stream: MediaStream;
                try {
                    console.log('[WebRTC] Requesting user media...');
                    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
                    console.log('[WebRTC] Got local stream with tracks:', stream.getTracks().map(t => `${t.kind}:${t.id}`));
                    setLocalStream(stream);
                } catch (mediaErr) {
                    console.error('Media access error:', mediaErr);
                    toast({
                        title: 'Camera Access Denied',
                        description: 'Please allow access to your camera and microphone to join the call.',
                        variant: 'destructive'
                    });
                    return;
                }

                // 2. Create peer connection
                pc = new RTCPeerConnection(rtcConfig);
                peerConnectionRef.current = pc;

                // 3. Add local tracks to connection
                stream.getTracks().forEach(track => {
                    console.log('[WebRTC] Adding local track to PC:', track.kind);
                    pc.addTrack(track, stream);
                });

                // 4. Handle incoming remote stream
                const remoteMediaStream = new MediaStream();
                setRemoteStream(remoteMediaStream);

                pc.ontrack = (event) => {
                    console.log('[WebRTC] ontrack event received:', event.track.kind);
                    event.streams[0].getTracks().forEach(track => {
                        console.log('[WebRTC] Adding remote track to stream:', track.kind, track.id);
                        remoteMediaStream.addTrack(track);
                    });

                    // Create a new MediaStream reference to trigger state update
                    setRemoteStream(new MediaStream(remoteMediaStream.getTracks()));
                    setStatus('connected');
                };

                pc.onconnectionstatechange = () => {
                    console.log('[WebRTC] Connection state:', pc.connectionState);
                    if (pc.connectionState === 'connected') {
                        setStatus('connected');
                        // Start session tracking - use ref to prevent duplicate calls
                        if (!sessionStartedRef.current) {
                            sessionStartedRef.current = true;
                            const now = new Date();
                            setSessionStartTime(now);
                            getIdTokenOrThrow().then(t => startSessionAction(t, id)).catch(console.error);
                            console.log('[Session] Started at:', now);
                        }
                    } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
                        console.warn('[WebRTC] Disconnected/Failed');
                        // Optional: Attempt restart or notify user
                    }
                };

                pc.oniceconnectionstatechange = () => {
                    console.log('[WebRTC] ICE Connection state:', pc.iceConnectionState);
                }

                // Helper to safely add ICE candidates
                const addIceCandidate = (candidate: RTCIceCandidate) => {
                    if (pc.remoteDescription && pc.remoteDescription.type) {
                        pc.addIceCandidate(candidate).catch(e => console.error('[WebRTC] Error adding ICE candidate:', e));
                    } else {
                        console.log('[WebRTC] Buffering ICE candidate (remote description not set)');
                        iceCandidatesQueue.current.push(candidate);
                    }
                };

                const processIceQueue = async () => {
                    console.log('[WebRTC] Processing buffered ICE candidates:', iceCandidatesQueue.current.length);
                    while (iceCandidatesQueue.current.length > 0) {
                        const candidate = iceCandidatesQueue.current.shift();
                        if (candidate) {
                            try {
                                await pc.addIceCandidate(candidate);
                            } catch (e) {
                                console.error('[WebRTC] Error adding buffered ICE candidate:', e);
                            }
                        }
                    }
                };

                // 5. Signaling via Firestore
                try {
                    const callDocRef = doc(db, 'calls', id);
                    const offerCandidatesRef = collection(callDocRef, 'offerCandidates');
                    const answerCandidatesRef = collection(callDocRef, 'answerCandidates');

                    const isHost = user!.uid === consultation!.consultantId;
                    console.log('[WebRTC] Role:', isHost ? 'HOST' : 'GUEST');

                    // Collect ICE candidates and store them
                    pc.onicecandidate = async (event) => {
                        if (event.candidate) {
                            const candidateCollection = isHost ? offerCandidatesRef : answerCandidatesRef;
                            try {
                                await addDoc(candidateCollection, event.candidate.toJSON());
                            } catch (e) {
                                console.error('Error sending ICE candidate:', e);
                            }
                        }
                    };

                    if (isHost) {
                        // HOST: Create offer
                        console.log('[WebRTC] Creating offer...');
                        const offer = await pc.createOffer();
                        console.log('[WebRTC] Offer created, SDP video present:', offer.sdp?.includes('m=video'));
                        await pc.setLocalDescription(offer);

                        await setDoc(callDocRef, {
                            offer: { type: offer.type, sdp: offer.sdp },
                            createdAt: new Date(),
                        });

                        // Listen for answer
                        unsubscribeAnswer = onSnapshot(callDocRef, async (snapshot) => {
                            const data = snapshot.data();
                            if (data?.answer && !pc.currentRemoteDescription) {
                                console.log('[WebRTC] Received answer');
                                const answer = new RTCSessionDescription(data.answer);
                                await pc.setRemoteDescription(answer);
                                await processIceQueue();
                            }
                        });

                        // Listen for ICE candidates from guest
                        unsubscribeAnswerCandidates = onSnapshot(answerCandidatesRef, (snapshot) => {
                            snapshot.docChanges().forEach((change) => {
                                if (change.type === 'added') {
                                    const candidate = new RTCIceCandidate(change.doc.data());
                                    addIceCandidate(candidate);
                                }
                            });
                        });

                    } else {
                        // GUEST: Listen for offer, then create answer
                        unsubscribeOffer = onSnapshot(callDocRef, async (snapshot) => {
                            const data = snapshot.data();
                            if (data?.offer && !pc.currentRemoteDescription) {
                                console.log('[WebRTC] Received offer, creating answer...');
                                await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
                                await processIceQueue();

                                const answer = await pc.createAnswer();
                                console.log('[WebRTC] Answer created, SDP video present:', answer.sdp?.includes('m=video'));
                                await pc.setLocalDescription(answer);

                                await updateDoc(callDocRef, {
                                    answer: { type: answer.type, sdp: answer.sdp },
                                });
                            }
                        });

                        // Listen for ICE candidates from host
                        unsubscribeOfferCandidates = onSnapshot(offerCandidatesRef, (snapshot) => {
                            snapshot.docChanges().forEach((change) => {
                                if (change.type === 'added') {
                                    const candidate = new RTCIceCandidate(change.doc.data());
                                    addIceCandidate(candidate);
                                }
                            });
                        });
                    }
                } catch (signalingErr) {
                    console.error('Signaling error:', signalingErr);
                    toast({
                        title: 'Connection Error',
                        description: 'Could not connect to the secure room. Please try again.',
                        variant: 'destructive'
                    });
                }

            } catch (err) {
                console.error('Unexpected setup error:', err);
            }
        }

        setupWebRTC();

        // Cleanup
        return () => {
            console.log('[WebRTC] Cleaning up...');
            if (unsubscribeOffer) unsubscribeOffer();
            if (unsubscribeAnswer) unsubscribeAnswer();
            if (unsubscribeOfferCandidates) unsubscribeOfferCandidates();
            if (unsubscribeAnswerCandidates) unsubscribeAnswerCandidates();
            if (pc) pc.close();
            if (localStream) {
                localStream.getTracks().forEach(track => track.stop());
            }
            peerConnectionRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, user?.uid, consultation?.id]); // Minimize dependency changes

    // Effect to attach local video
    useEffect(() => {
        if (localVideoRef.current && localStream) {
            console.log('[WebRTC] Attaching local stream to video element');
            localVideoRef.current.srcObject = localStream;
            localVideoRef.current.play().catch(e => console.error('[WebRTC] Error playing local video:', e));
        }
    }, [localStream]);

    // Effect to attach remote video
    useEffect(() => {
        if (remoteVideoRef.current && remoteStream) {
            console.log('[WebRTC] Attaching remote stream to video element. Tracks:', remoteStream.getTracks().length);
            remoteVideoRef.current.srcObject = remoteStream;
            remoteVideoRef.current.play().catch(e => console.error('[WebRTC] Error playing remote video:', e));
        }
    }, [remoteStream]);

    // Timer
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (status === 'connected') {
            interval = setInterval(() => {
                setElapsedTime(prev => prev + 1);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [status]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const handleEndCall = async () => {
        setStatus('ended');

        // Stop local stream
        if (localStream) {
            localStream.getTracks().forEach(track => track.stop());
        }

        // Close peer connection
        if (peerConnectionRef.current) {
            peerConnectionRef.current.close();
        }

        // Calculate session duration
        const duration = sessionStartTime
            ? Math.floor((new Date().getTime() - sessionStartTime.getTime()) / 1000)
            : elapsedTime;
        setFinalDuration(duration);

        // End session in Firestore
        await endSessionAction(await getIdTokenOrThrow(), id, duration);

        // Clean up Firestore signaling data
        if (db) {
            try {
                const callDocRef = doc(db, 'calls', id);
                const offerCandidatesRef = collection(callDocRef, 'offerCandidates');
                const answerCandidatesRef = collection(callDocRef, 'answerCandidates');

                // Delete candidates
                const offerDocs = await getDocs(offerCandidatesRef);
                offerDocs.forEach(d => deleteDoc(d.ref));
                const answerDocs = await getDocs(answerCandidatesRef);
                answerDocs.forEach(d => deleteDoc(d.ref));

                // Delete call doc
                await deleteDoc(callDocRef);
            } catch (e) {
                console.error('Cleanup error:', e);
            }
        }

        // Show rating modal for client
        const isClient = user?.uid === consultation?.clientId;
        if (isClient) {
            setShowRatingModal(true);
        } else {
            toast({ title: 'Call Ended', description: 'Session completed successfully.' });
            setTimeout(() => router.push('/video-consultations'), 1500);
        }
    };

    const handleRatingSubmit = async (rating: number, feedback?: string) => {
        if (!user || !consultation) return;

        await submitSessionRatingAction(await getIdTokenOrThrow(), {
            consultationId: id,
            rating,
            feedback,
        });

        toast({ title: 'Thank you!', description: 'Your feedback has been submitted.' });
        router.push('/video-consultations');
    };

    const toggleMute = () => {
        if (localStream) {
            localStream.getAudioTracks().forEach(track => track.enabled = isMuted);
            setIsMuted(!isMuted);
        }
    };

    const toggleVideo = () => {
        if (localStream) {
            localStream.getVideoTracks().forEach(track => track.enabled = isVideoOff);
            setIsVideoOff(!isVideoOff);
        }
    };

    const toggleScreenShare = async () => {
        if (!peerConnectionRef.current || !localStream) {
            toast({ title: 'Error', description: 'Connection not ready', variant: 'destructive' });
            return;
        }

        const pc = peerConnectionRef.current;

        if (isScreenSharing) {
            // Stop screen share, restore camera
            if (screenStreamRef.current) {
                screenStreamRef.current.getTracks().forEach(t => t.stop());
                screenStreamRef.current = null;
            }

            // Get the original camera track
            const cameraTrack = localStream.getVideoTracks()[0];
            if (cameraTrack) {
                const sender = pc.getSenders().find(s => s.track?.kind === 'video');
                if (sender) {
                    await sender.replaceTrack(cameraTrack);
                }
            }

            setIsScreenSharing(false);
            toast({ title: 'Screen share stopped' });
        } else {
            // Start screen share
            try {
                const screenStream = await navigator.mediaDevices.getDisplayMedia({
                    video: true,
                    audio: false
                } as DisplayMediaStreamOptions);
                screenStreamRef.current = screenStream;
                const screenTrack = screenStream.getVideoTracks()[0];

                // Replace camera track with screen track
                const sender = pc.getSenders().find(s => s.track?.kind === 'video');
                if (sender) {
                    await sender.replaceTrack(screenTrack);
                }

                // Handle user stopping share via browser's "Stop sharing" button
                screenTrack.onended = () => {
                    toggleScreenShare();
                };

                setIsScreenSharing(true);
                toast({ title: 'Screen share started', description: 'Others can now see your screen' });
            } catch (err) {
                console.error('Screen share error:', err);
                // User cancelled or permission denied - no error needed
            }
        }
    };

    const sendChatMessage = async () => {
        if (!newMessage.trim() || !user || !consultation) return;

        try {
            const chatRef = collection(db, 'consultations', id, 'chat');
            await addDoc(chatRef, {
                userId: user.uid,
                userName: user.displayName || 'Anonymous',
                content: newMessage.trim(),
                timestamp: new Date()
            });
            setNewMessage('');
        } catch (err) {
            console.error('Error sending message:', err);
        }
    };

    // Subscribe to chat messages
    useEffect(() => {
        if (!id) return;

        const chatRef = collection(db, 'consultations', id, 'chat');
        const unsubscribe = onSnapshot(chatRef, (snapshot) => {
            const messages = snapshot.docs.map(d => {
                const data = d.data();
                return {
                    id: d.id,
                    userId: data.userId,
                    userName: data.userName,
                    content: data.content,
                    timestamp: data.timestamp?.toDate?.() || new Date()
                };
            }).sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
            setChatMessages(messages);
        });

        return () => unsubscribe();
    }, [id]);

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-zinc-950 text-white">
                <div className="text-center space-y-4">
                    <div className="h-16 w-16 rounded-full border-4 border-violet-500 border-t-transparent animate-spin mx-auto" />
                    <p className="text-lg font-medium text-zinc-400">Loading secure room...</p>
                </div>
            </div>
        );
    }

    if (!consultation || !user) return null;

    const isClient = user.uid === consultation.clientId;
    const counterpartName = isClient ? consultation.consultantName : consultation.clientName;
    const counterpartPhoto = isClient ? consultation.consultantPhotoURL : undefined;

    return (
        <div className="flex h-[calc(100vh-4rem)] flex-col bg-zinc-950 overflow-hidden relative rounded-xl border border-zinc-800 shadow-2xl m-4">

            {/* Header */}
            <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent">
                <div className="flex items-center gap-3">
                    <Shield className="h-5 w-5 text-green-500" />
                    <div>
                        <h2 className="font-semibold text-white text-sm shadow-sm">{consultation.topic}</h2>
                        <div className="flex items-center gap-2 text-xs text-zinc-300">
                            <span className="flex h-2 w-2 relative">
                                <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", status === 'connected' ? "bg-green-400" : "bg-amber-400")}></span>
                                <span className={cn("relative inline-flex rounded-full h-2 w-2", status === 'connected' ? "bg-green-500" : "bg-amber-500")}></span>
                            </span>
                            {status === 'connecting' ? 'Connecting...' : formatTime(elapsedTime)}
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-black/40 text-white border-zinc-700 backdrop-blur-md">
                        {isClient ? 'Client View' : 'Expert View'}
                    </Badge>
                </div>
            </div>

            {/* Main Video Area (Remote) */}
            <div className="flex-1 relative flex items-center justify-center bg-zinc-900">
                {status === 'connected' && remoteStream ? (
                    <video
                        ref={remoteVideoRef}
                        autoPlay
                        playsInline
                        className="max-w-full max-h-full object-contain"
                    />
                ) : (
                    <div className="text-center space-y-6">
                        <div className="relative mx-auto">
                            <Avatar className="h-32 w-32 border-4 border-violet-500/30 ring-4 ring-violet-500/10 shadow-2xl">
                                <AvatarImage src={counterpartPhoto} />
                                <AvatarFallback className="text-4xl bg-violet-900 text-violet-100">
                                    {counterpartName?.charAt(0)}
                                </AvatarFallback>
                            </Avatar>
                            {status === 'connected' && (
                                <div className="absolute -bottom-2 -right-2 bg-zinc-800 p-1.5 rounded-full border border-zinc-700">
                                    <MicOff className="h-4 w-4 text-red-500" />
                                </div>
                            )}
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold text-white">{counterpartName}</h3>
                            <p className="text-zinc-400 animate-pulse">
                                {status === 'connecting' ? 'Connecting...' : 'Waiting for video...'}
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Local Video (PIP) */}
            <div className="absolute top-20 right-4 w-48 aspect-video bg-zinc-800 rounded-lg overflow-hidden border border-zinc-700 shadow-2xl ring-1 ring-white/10 group">
                {localStream ? (
                    <video
                        ref={localVideoRef}
                        autoPlay
                        muted
                        playsInline
                        className={cn("w-full h-full object-cover transform scale-x-[-1]", isVideoOff && "hidden")}
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-800">
                        <Avatar className="h-12 w-12">
                            <AvatarFallback>{user.displayName?.charAt(0)}</AvatarFallback>
                        </Avatar>
                    </div>
                )}

                {isVideoOff && (
                    <div className="absolute inset-0 flex items-center justify-center bg-zinc-800">
                        <VideoOff className="h-8 w-8 text-zinc-500" />
                    </div>
                )}

                <div className="absolute bottom-2 left-2 text-xs font-medium text-white/90 bg-black/50 px-2 py-0.5 rounded backdrop-blur-sm">
                    You
                </div>
            </div>


            {/* Controls Bar - Sticky at bottom */}
            <div className="sticky bottom-0 h-24 bg-zinc-950 border-t border-zinc-800 flex items-center justify-center gap-4 px-8 pb-4 z-20">

                <div className="flex items-center gap-4">
                    <Button
                        variant={isMuted ? "destructive" : "secondary"}
                        size="icon"
                        className="h-14 w-14 rounded-full shadow-lg transition-all"
                        onClick={toggleMute}
                    >
                        {isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                    </Button>

                    <Button
                        variant={isVideoOff ? "destructive" : "secondary"}
                        size="icon"
                        className="h-14 w-14 rounded-full shadow-lg transition-all"
                        onClick={toggleVideo}
                    >
                        {isVideoOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
                    </Button>

                    <Button
                        variant={isScreenSharing ? "default" : "ghost"}
                        size="icon"
                        className={cn(
                            "h-12 w-12 rounded-full transition-all",
                            isScreenSharing
                                ? "bg-violet-600 hover:bg-violet-700 text-white"
                                : "text-zinc-400 hover:text-white hover:bg-zinc-800"
                        )}
                        onClick={toggleScreenShare}
                    >
                        <MonitorUp className="h-5 w-5" />
                    </Button>

                    <Button
                        variant={showChat ? "default" : "ghost"}
                        size="icon"
                        className={cn(
                            "h-12 w-12 rounded-full transition-all relative",
                            showChat
                                ? "bg-blue-600 hover:bg-blue-700 text-white"
                                : "text-zinc-400 hover:text-white hover:bg-zinc-800"
                        )}
                        onClick={() => setShowChat(!showChat)}
                    >
                        <MessageSquare className="h-5 w-5" />
                        {chatMessages.length > 0 && !showChat && (
                            <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full text-xs flex items-center justify-center">
                                {chatMessages.length > 9 ? '9+' : chatMessages.length}
                            </span>
                        )}
                    </Button>

                    <div className="w-px h-8 bg-zinc-800 mx-2" />

                    <Button
                        variant="destructive"
                        size="icon"
                        className="h-14 w-14 rounded-full bg-red-600 hover:bg-red-700 shadow-lg glow-red"
                        onClick={handleEndCall}
                    >
                        <PhoneOff className="h-6 w-6" />
                    </Button>
                </div>
            </div>

            {/* Session Timer - positioned bottom left, compact on mobile */}
            {status === 'connected' && (
                <div className="absolute bottom-28 left-4 z-20 max-w-[calc(100vw-8rem)] sm:max-w-none">
                    <SessionTimer
                        bookedDuration={consultation.duration || consultation.durationMinutes || 30}
                        startTime={sessionStartTime}
                        onTimeUp={() => {
                            toast({
                                title: '⏰ Time is up!',
                                description: 'Your booked session time has ended.',
                            });
                        }}
                        onTick={(seconds) => setElapsedTime(seconds)}
                        displayMode="mini"
                        expandable={true}
                    />
                </div>
            )}

            {/* Chat Panel */}
            {showChat && (
                <div className="absolute right-4 top-20 bottom-28 w-80 bg-zinc-900/95 backdrop-blur-md border border-zinc-700 rounded-lg shadow-2xl flex flex-col overflow-hidden z-30">
                    <div className="p-3 border-b border-zinc-700 flex items-center justify-between">
                        <h3 className="font-semibold text-white text-sm">In-Call Chat</h3>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => setShowChat(false)}
                        >
                            <span className="sr-only">Close</span>
                            ×
                        </Button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                        {chatMessages.length === 0 ? (
                            <p className="text-center text-zinc-500 text-sm py-8">
                                No messages yet. Say hello! 👋
                            </p>
                        ) : (
                            chatMessages.map(msg => (
                                <div
                                    key={msg.id}
                                    className={cn(
                                        "p-2 rounded-lg text-sm",
                                        msg.userId === user?.uid
                                            ? "bg-violet-600 text-white ml-8"
                                            : "bg-zinc-800 text-zinc-100 mr-8"
                                    )}
                                >
                                    {msg.userId !== user?.uid && (
                                        <p className="text-xs text-zinc-400 mb-1">{msg.userName}</p>
                                    )}
                                    <p>{msg.content}</p>
                                </div>
                            ))
                        )}
                    </div>
                    <div className="p-3 border-t border-zinc-700">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && sendChatMessage()}
                                placeholder="Type a message..."
                                className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                            />
                            <Button
                                size="sm"
                                onClick={sendChatMessage}
                                disabled={!newMessage.trim()}
                            >
                                Send
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Post-Call Rating Modal */}
            <PostCallRating
                isOpen={showRatingModal}
                onClose={() => {
                    setShowRatingModal(false);
                    router.push('/video-consultations');
                }}
                onSubmit={handleRatingSubmit}
                counterpartName={counterpartName || 'Expert'}
                counterpartPhoto={counterpartPhoto}
                sessionDuration={finalDuration}
                topic={consultation.topic}
            />
        </div>
    );
}

