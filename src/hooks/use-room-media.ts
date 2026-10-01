'use client';

/**
 * useRoomMedia — WebRTC mesh audio + optional video for live rooms.
 *
 * (Formerly useRoomAudio — generalized to also carry ONE video track per
 * participant: a camera for "podcast" mode, or a screen for screen-sharing.)
 *
 * Architecture:
 *  - Speakers connect to ALL other participants (send media to everyone).
 *  - Listeners connect to SPEAKERS only (receive, no mic/cam).
 *  - Each connection PRE-NEGOTIATES an audio AND a video transceiver
 *    (sendrecv), so a mic/camera/screen track can be attached or removed later
 *    with `sender.replaceTrack()` WITHOUT a renegotiation cycle. The offerer
 *    creates them; the answerer uses the ones the offer creates (transceivers
 *    added before applying a remote offer are never matched to its m-lines, so
 *    the answerer's media would silently go nowhere).
 *  - For each pair (A, B), the smaller UID offers; the other answers.
 *  - Signaling: Firestore `rooms/{roomId}/webrtc_signals/{sortedPairKey}`.
 *  - ICE candidates are buffered until setRemoteDescription completes.
 */

import { useEffect, useRef, useCallback } from 'react';
import { useFirestore } from '@/firebase';
import {
    collection,
    doc,
    onSnapshot,
    setDoc,
    addDoc,
} from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

// ============================================================
// ICE / STUN / TURN configuration
//
// Google's public STUN servers handle the common case, but STUN alone
// FAILS for ~15-30% of real-world pairs behind symmetric / strict NATs —
// the single most common reason media "doesn't work" in production. A TURN
// relay fixes that. Configure it via env (all NEXT_PUBLIC_* so the client
// bundle can read them):
//   NEXT_PUBLIC_TURN_URL=turn:turn.example.com:3478
//   NEXT_PUBLIC_TURN_USERNAME=...
//   NEXT_PUBLIC_TURN_CREDENTIAL=...
// ============================================================
function buildIceConfig(): RTCConfiguration {
    const iceServers: RTCIceServer[] = [
        {
            urls: [
                'stun:stun.l.google.com:19302',
                'stun:stun1.l.google.com:19302',
                'stun:stun2.l.google.com:19302',
            ],
        },
    ];

    const turnUrl = process.env.NEXT_PUBLIC_TURN_URL;
    if (turnUrl) {
        iceServers.push({
            urls: turnUrl,
            username: process.env.NEXT_PUBLIC_TURN_USERNAME,
            credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL,
        });
    } else if (typeof window !== 'undefined') {
        console.warn(
            '[RoomMedia] No TURN server configured (NEXT_PUBLIC_TURN_URL). ' +
            'Media will fail for participants behind strict/symmetric NATs.',
        );
    }

    return { iceServers };
}

const ICE_CONFIG: RTCConfiguration = buildIceConfig();

/** Max outgoing video bitrate per peer (bits/s) */
const VIDEO_MAX_BITRATE = 600_000;

/**
 * Cap outgoing video: in a mesh the sender uploads one copy per peer, so ~600 kbps lets a
 * host reach ~15-20 viewers on a home connection. Best effort (older browsers ignore it).
 */
function capVideoBitrate(sender: RTCRtpSender | undefined) {
    if (!sender) return;
    try {
        const params = sender.getParameters();
        if (!params.encodings?.length) params.encodings = [{}];
        params.encodings[0].maxBitrate = VIDEO_MAX_BITRATE;
        sender.setParameters(params).catch(() => {});
    } catch { /* not supported */ }
}

export interface UseRoomMediaOptions {
    roomId: string;
    userId: string;
    /** Whether the current user has speaker privileges */
    isSpeaker: boolean;
    /** UIDs of all speakers currently in the room */
    speakerIds: string[];
    /** UIDs of ALL participants (speakers + listeners) — speakers push media to listeners */
    allParticipantIds: string[];
    isMuted: boolean;
    isDeafened: boolean;
    /**
     * The video track the local user is currently sending (camera OR screen),
     * or null to send no video. Changing this attaches/detaches the track on
     * every existing peer connection with no renegotiation.
     */
    localVideoTrack?: MediaStreamTrack | null;
    /**
     * Emits UIDs of participants ACTUALLY producing sound right now (from real
     * Web Audio levels), for truthful "speaking" ripples. Includes `userId`.
     */
    onSpeakingChange?: (speakingUserIds: string[]) => void;
    /**
     * Emits a fresh Map of peerId → remote video MediaStream whenever remote
     * video appears or disappears. The consumer decides what to render (a
     * presenter's screen on the stage, a speaker's camera in a tile, …).
     */
    onRemoteVideoChange?: (streams: Map<string, MediaStream>) => void;
}

export function useRoomMedia({
    roomId,
    userId,
    isSpeaker,
    speakerIds,
    allParticipantIds,
    isMuted,
    isDeafened,
    localVideoTrack,
    onSpeakingChange,
    onRemoteVideoChange,
}: UseRoomMediaOptions) {
    const firestore = useFirestore();
    const { toast } = useToast();

    // Local microphone stream
    const localStreamRef = useRef<MediaStream | null>(null);
    // peerId → RTCPeerConnection
    const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
    // peerId → HTMLAudioElement (remote playback)
    const audiosRef = useRef<Map<string, HTMLAudioElement>>(new Map());
    // Explicit per-peer senders so audio/video replaceTrack never cross wires
    const audioSendersRef = useRef<Map<string, RTCRtpSender>>(new Map());
    const videoSendersRef = useRef<Map<string, RTCRtpSender>>(new Map());
    // peerId → remote video stream
    const remoteVideoStreamsRef = useRef<Map<string, MediaStream>>(new Map());
    // Firestore unsubscribe functions, keyed by a unique string
    const unsubsRef = useRef<Map<string, () => void>>(new Map());
    // Buffered ICE candidates received before remote description was set
    const pendingCandidatesRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());

    // Stable refs so async callbacks always see the latest values
    const isMutedRef = useRef(isMuted);
    const isDeafenedRef = useRef(isDeafened);
    const isSpeakerRef = useRef(isSpeaker);
    const localVideoTrackRef = useRef<MediaStreamTrack | null>(localVideoTrack ?? null);
    const onSpeakingChangeRef = useRef(onSpeakingChange);
    const onRemoteVideoChangeRef = useRef(onRemoteVideoChange);
    isMutedRef.current = isMuted;
    isDeafenedRef.current = isDeafened;
    isSpeakerRef.current = isSpeaker;
    onSpeakingChangeRef.current = onSpeakingChange;
    onRemoteVideoChangeRef.current = onRemoteVideoChange;

    const emitRemoteVideo = () => {
        onRemoteVideoChangeRef.current?.(new Map(remoteVideoStreamsRef.current));
    };

    // ── Real speaking detection (Web Audio) ───────────────────
    const audioCtxRef = useRef<AudioContext | null>(null);
    const analysersRef = useRef<
        Map<string, { analyser: AnalyserNode; source: MediaStreamAudioSourceNode; data: Uint8Array }>
    >(new Map());
    const lastSpokeAtRef = useRef<Map<string, number>>(new Map());
    const lastEmittedSpeakingRef = useRef<string>('');

    const ensureAudioCtx = (): AudioContext | null => {
        if (typeof window === 'undefined') return null;
        if (!audioCtxRef.current) {
            const Ctx = window.AudioContext || (window as any).webkitAudioContext;
            if (!Ctx) return null;
            audioCtxRef.current = new Ctx();
        }
        if (audioCtxRef.current.state === 'suspended') {
            audioCtxRef.current.resume().catch(() => {});
        }
        return audioCtxRef.current;
    };

    const setupAnalyser = (id: string, stream: MediaStream) => {
        if (analysersRef.current.has(id)) return;
        if (stream.getAudioTracks().length === 0) return;
        const ctx = ensureAudioCtx();
        if (!ctx) return;
        try {
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 512;
            source.connect(analyser);
            analysersRef.current.set(id, {
                analyser,
                source,
                data: new Uint8Array(analyser.frequencyBinCount),
            });
        } catch (e) {
            console.warn('[RoomMedia] Analyser setup failed:', e);
        }
    };

    const teardownAnalyser = (id: string) => {
        const entry = analysersRef.current.get(id);
        if (entry) {
            try { entry.source.disconnect(); entry.analyser.disconnect(); } catch (_) {}
            analysersRef.current.delete(id);
        }
        lastSpokeAtRef.current.delete(id);
    };

    // Deterministic pair key (smaller UID first)
    const pairKey = (a: string, b: string) => (a < b ? `${a}::${b}` : `${b}::${a}`);

    // ── Mic acquisition ──────────────────────────────────────
    const acquireMic = useCallback(async (): Promise<MediaStream | null> => {
        if (localStreamRef.current) return localStreamRef.current;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                },
                video: false,
            });
            stream.getAudioTracks().forEach(t => { t.enabled = !isMutedRef.current; });
            localStreamRef.current = stream;
            setupAnalyser(userId, stream);
            return stream;
        } catch (err: any) {
            console.error('[RoomMedia] Mic access denied:', err);
            toast({
                title: 'Microphone required',
                description: 'Allow microphone access to speak in this room.',
                variant: 'destructive',
            });
            return null;
        }
    }, [toast]);

    // ── Remote audio playback ─────────────────────────────────
    const attachRemoteAudio = (peerId: string, stream: MediaStream) => {
        let el = audiosRef.current.get(peerId);
        if (!el) {
            el = new Audio();
            el.autoplay = true;
            el.style.display = 'none';
            document.body.appendChild(el);
            audiosRef.current.set(peerId, el);
        }
        if (el.srcObject !== stream) el.srcObject = stream;
        el.muted = isDeafenedRef.current;
        setupAnalyser(peerId, stream);
        el.play().catch(e => console.warn(`[RoomMedia] Autoplay blocked for ${peerId.slice(0, 6)}:`, e));
    };

    // ── ICE candidate buffering ──────────────────────────────
    const flushPendingCandidates = async (pc: RTCPeerConnection, peerId: string) => {
        const pending = pendingCandidatesRef.current.get(peerId) ?? [];
        for (const c of pending) {
            try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch (_) {}
        }
        pendingCandidatesRef.current.set(peerId, []);
    };

    const addCandidate = async (pc: RTCPeerConnection, peerId: string, data: RTCIceCandidateInit) => {
        if (pc.remoteDescription) {
            try { await pc.addIceCandidate(new RTCIceCandidate(data)); } catch (_) {}
        } else {
            const buf = pendingCandidatesRef.current.get(peerId) ?? [];
            buf.push(data);
            pendingCandidatesRef.current.set(peerId, buf);
        }
    };

    // ── Tear down a single peer connection ────────────────────
    const closePeer = useCallback((peerId: string) => {
        pcsRef.current.get(peerId)?.close();
        pcsRef.current.delete(peerId);
        audioSendersRef.current.delete(peerId);
        videoSendersRef.current.delete(peerId);

        const audio = audiosRef.current.get(peerId);
        if (audio) {
            audio.srcObject = null;
            audio.remove();
            audiosRef.current.delete(peerId);
        }

        if (remoteVideoStreamsRef.current.delete(peerId)) emitRemoteVideo();

        teardownAnalyser(peerId);
        pendingCandidatesRef.current.delete(peerId);

        const key = pairKey(userId, peerId);
        ['off:', 'ans:', 'ocands:', 'acands:'].forEach(prefix => {
            const unsub = unsubsRef.current.get(prefix + key);
            if (unsub) { unsub(); unsubsRef.current.delete(prefix + key); }
        });
    }, [userId]);

    // ── Create WebRTC connection to a peer ────────────────────
    const connectToPeer = useCallback(async (peerId: string) => {
        if (!firestore) return;
        if (pcsRef.current.has(peerId)) return;

        const pc = new RTCPeerConnection(ICE_CONFIG);
        pcsRef.current.set(peerId, pc);
        const amOfferer = userId < peerId;

        // Register this peer's audio/video senders and attach whatever we're sending now
        // (mic if we're a speaker, camera/screen if on). Later changes use replaceTrack.
        const attachLocalMedia = async (audioT: RTCRtpTransceiver, videoT: RTCRtpTransceiver) => {
            audioSendersRef.current.set(peerId, audioT.sender);
            videoSendersRef.current.set(peerId, videoT.sender);
            if (isSpeakerRef.current) {
                const stream = await acquireMic();
                if (stream && stream.getAudioTracks().length > 0) {
                    audioT.sender.replaceTrack(stream.getAudioTracks()[0]).catch(() => {});
                }
            }
            if (localVideoTrackRef.current) {
                videoT.sender.replaceTrack(localVideoTrackRef.current).catch(() => {});
            }
        };

        // Offerer: pre-negotiate BOTH media lines. (The answerer attaches in the offer handler.)
        if (amOfferer) {
            const audioT = pc.addTransceiver('audio', { direction: 'sendrecv' });
            const videoT = pc.addTransceiver('video', { direction: 'sendrecv' });
            await attachLocalMedia(audioT, videoT);
        }

        // Receive remote media
        pc.ontrack = (e) => {
            if (e.track.kind === 'video') {
                const stream = e.streams?.[0] || new MediaStream([e.track]);
                remoteVideoStreamsRef.current.set(peerId, stream);
                emitRemoteVideo();
                e.track.addEventListener('ended', () => {
                    if (remoteVideoStreamsRef.current.delete(peerId)) emitRemoteVideo();
                });
            } else {
                const stream = e.streams?.[0] || new MediaStream([e.track]);
                attachRemoteAudio(peerId, stream);
            }
        };

        pc.onconnectionstatechange = () => {
            const state = pc.connectionState;
            console.debug(`[RoomMedia] ${userId.slice(0, 6)}↔${peerId.slice(0, 6)}: ${state}`);
            if (state === 'failed') {
                closePeer(peerId);
                connectToPeer(peerId);
            }
        };

        const key = pairKey(userId, peerId);
        const signalRef = doc(firestore, 'rooms', roomId, 'webrtc_signals', key);

        if (amOfferer) {
            pc.onicecandidate = async (e) => {
                if (e.candidate) {
                    await addDoc(collection(signalRef, 'offer_candidates'), e.candidate.toJSON()).catch(() => {});
                }
            };

            try {
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                capVideoBitrate(videoSendersRef.current.get(peerId));
                await setDoc(signalRef, { offer: { type: offer.type, sdp: offer.sdp } }, { merge: true });
            } catch (e) {
                console.error('[RoomMedia] createOffer failed:', e);
                closePeer(peerId);
                return;
            }

            const unsubAnswer = onSnapshot(signalRef, async (snap) => {
                const data = snap.data();
                if (data?.answer && !pc.currentRemoteDescription) {
                    try {
                        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
                        await flushPendingCandidates(pc, peerId);
                    } catch (e) {
                        console.error('[RoomMedia] setRemoteDescription (answer) failed:', e);
                    }
                }
            });
            unsubsRef.current.set('ans:' + key, unsubAnswer);

            const unsubCands = onSnapshot(collection(signalRef, 'answer_candidates'), (snap) => {
                snap.docChanges().forEach(change => {
                    if (change.type === 'added') {
                        addCandidate(pc, peerId, change.doc.data() as RTCIceCandidateInit);
                    }
                });
            });
            unsubsRef.current.set('acands:' + key, unsubCands);

        } else {
            pc.onicecandidate = async (e) => {
                if (e.candidate) {
                    await addDoc(collection(signalRef, 'answer_candidates'), e.candidate.toJSON()).catch(() => {});
                }
            };

            const unsubOffer = onSnapshot(signalRef, async (snap) => {
                const data = snap.data();
                if (data?.offer && !pc.currentRemoteDescription) {
                    try {
                        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
                        await flushPendingCandidates(pc, peerId);
                        // Send on the transceivers the offer created
                        const transceivers = pc.getTransceivers();
                        const audioT = transceivers.find(t => t.receiver.track.kind === 'audio');
                        const videoT = transceivers.find(t => t.receiver.track.kind === 'video');
                        if (audioT && videoT) {
                            audioT.direction = 'sendrecv';
                            videoT.direction = 'sendrecv';
                            await attachLocalMedia(audioT, videoT);
                        }
                        const answer = await pc.createAnswer();
                        await pc.setLocalDescription(answer);
                        if (videoT) capVideoBitrate(videoT.sender);
                        await setDoc(signalRef, { answer: { type: answer.type, sdp: answer.sdp } }, { merge: true });
                    } catch (e) {
                        console.error('[RoomMedia] createAnswer failed:', e);
                    }
                }
            });
            unsubsRef.current.set('off:' + key, unsubOffer);

            const unsubCands = onSnapshot(collection(signalRef, 'offer_candidates'), (snap) => {
                snap.docChanges().forEach(change => {
                    if (change.type === 'added') {
                        addCandidate(pc, peerId, change.doc.data() as RTCIceCandidateInit);
                    }
                });
            });
            unsubsRef.current.set('ocands:' + key, unsubCands);
        }
    }, [firestore, roomId, userId, acquireMic, closePeer]);

    // ── Main effect: sync connections with participant list ───
    const speakerKey = speakerIds.join(',');
    const participantKey = allParticipantIds.join(',');

    useEffect(() => {
        if (!firestore || !userId) return;

        const targetIds = (isSpeaker ? allParticipantIds : speakerIds).filter(id => id !== userId);

        targetIds.forEach(peerId => {
            if (!pcsRef.current.has(peerId)) connectToPeer(peerId);
        });

        pcsRef.current.forEach((_, peerId) => {
            if (!targetIds.includes(peerId)) closePeer(peerId);
        });

        if (isSpeaker) {
            // Promoted to speaker: attach mic to existing connections (no renegotiation)
            acquireMic().then(stream => {
                if (!stream || stream.getAudioTracks().length === 0) return;
                const audioTrack = stream.getAudioTracks()[0];
                audioSendersRef.current.forEach(sender => {
                    if (sender.track !== audioTrack) {
                        sender.replaceTrack(audioTrack).catch(e => console.error('[RoomMedia] replace mic failed:', e));
                    }
                });
            });
        } else {
            // Demoted to listener: release mic (video is dropped by the localVideoTrack effect)
            if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach(t => t.stop());
                localStreamRef.current = null;
                teardownAnalyser(userId);
            }
            audioSendersRef.current.forEach(sender => {
                if (sender.track?.kind === 'audio') sender.replaceTrack(null).catch(() => {});
            });
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isSpeaker, speakerKey, participantKey, firestore, userId]);

    // ── Local video track add/remove (camera / screen) ────────
    useEffect(() => {
        const track = localVideoTrack ?? null;
        localVideoTrackRef.current = track;
        videoSendersRef.current.forEach(sender => {
            if (sender.track !== track) {
                sender.replaceTrack(track).catch(e => console.error('[RoomMedia] replace video failed:', e));
            }
        });
    }, [localVideoTrack]);

    // ── Mute / unmute ─────────────────────────────────────────
    useEffect(() => {
        localStreamRef.current?.getAudioTracks().forEach(t => { t.enabled = !isMuted; });
    }, [isMuted]);

    // ── Deafen / undeafen ─────────────────────────────────────
    useEffect(() => {
        audiosRef.current.forEach(audio => { audio.muted = isDeafened; });
    }, [isDeafened]);

    // ── Speaking-detection loop ───────────────────────────────
    useEffect(() => {
        const SPEAKING_RMS = 0.045;
        const HANGOVER_MS = 350;

        const interval = setInterval(() => {
            const now = Date.now();

            analysersRef.current.forEach(({ analyser, data }, id) => {
                analyser.getByteTimeDomainData(data);
                let sum = 0;
                for (let i = 0; i < data.length; i++) {
                    const v = (data[i] - 128) / 128;
                    sum += v * v;
                }
                const rms = Math.sqrt(sum / data.length);
                if (rms > SPEAKING_RMS) lastSpokeAtRef.current.set(id, now);
            });

            const speaking: string[] = [];
            lastSpokeAtRef.current.forEach((t, id) => {
                if (now - t < HANGOVER_MS) speaking.push(id);
            });

            const serialized = speaking.slice().sort().join(',');
            if (serialized !== lastEmittedSpeakingRef.current) {
                lastEmittedSpeakingRef.current = serialized;
                onSpeakingChangeRef.current?.(speaking);
            }
        }, 150);

        return () => clearInterval(interval);
    }, []);

    // ── Cleanup on unmount (user left the room) ───────────────
    useEffect(() => {
        return () => {
            pcsRef.current.forEach((_, peerId) => closePeer(peerId));
            localStreamRef.current?.getTracks().forEach(t => t.stop());
            localStreamRef.current = null;
            unsubsRef.current.forEach(fn => fn());
            unsubsRef.current.clear();
            analysersRef.current.forEach((_, id) => teardownAnalyser(id));
            analysersRef.current.clear();
            lastSpokeAtRef.current.clear();
            audioCtxRef.current?.close().catch(() => {});
            audioCtxRef.current = null;
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
}
