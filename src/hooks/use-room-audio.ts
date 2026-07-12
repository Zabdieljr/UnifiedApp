'use client';

/**
 * useRoomAudio — WebRTC mesh audio for live rooms.
 *
 * Architecture:
 *  - Speakers connect to ALL other participants (send audio to everyone).
 *  - Listeners connect to SPEAKERS only (receive audio, no mic).
 *  - For each pair (A, B), the one with the lexicographically smaller UID
 *    creates the WebRTC offer.  The other answers.
 *  - Signaling uses Firestore subcollection:
 *      rooms/{roomId}/webrtc_signals/{sortedPairKey}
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
// ICE / STUN configuration
// Uses Google's public STUN servers.
// For production behind strict NATs, add a TURN server here.
// ============================================================
const ICE_CONFIG: RTCConfiguration = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
    ],
};

export interface UseRoomAudioOptions {
    roomId: string;
    userId: string;
    /** Whether the current user has speaker privileges */
    isSpeaker: boolean;
    /** UIDs of all speakers currently in the room */
    speakerIds: string[];
    /** UIDs of ALL participants (speakers + listeners) — needed by speakers to push audio to listeners */
    allParticipantIds: string[];
    isMuted: boolean;
    isDeafened: boolean;
}

export function useRoomAudio({
    roomId,
    userId,
    isSpeaker,
    speakerIds,
    allParticipantIds,
    isMuted,
    isDeafened,
}: UseRoomAudioOptions) {
    const firestore = useFirestore();
    const { toast } = useToast();

    // Local microphone stream
    const localStreamRef = useRef<MediaStream | null>(null);
    // peerId → RTCPeerConnection
    const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
    // peerId → HTMLAudioElement (remote playback)
    const audiosRef = useRef<Map<string, HTMLAudioElement>>(new Map());
    // Firestore unsubscribe functions, keyed by a unique string
    const unsubsRef = useRef<Map<string, () => void>>(new Map());
    // Buffered ICE candidates received before remote description was set
    const pendingCandidatesRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());

    // Stable refs so async callbacks always see the latest values
    const isMutedRef = useRef(isMuted);
    const isDeafenedRef = useRef(isDeafened);
    const isSpeakerRef = useRef(isSpeaker);
    isMutedRef.current = isMuted;
    isDeafenedRef.current = isDeafened;
    isSpeakerRef.current = isSpeaker;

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
            // Apply current mute state immediately
            stream.getAudioTracks().forEach(t => { t.enabled = !isMutedRef.current; });
            localStreamRef.current = stream;
            return stream;
        } catch (err: any) {
            console.error('[RoomAudio] Mic access denied:', err);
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
            // Safari/Chrome on iOS strictly require the element to be in the DOM
            el.style.display = 'none';
            document.body.appendChild(el);
            audiosRef.current.set(peerId, el);
        }
        if (el.srcObject !== stream) el.srcObject = stream;
        el.muted = isDeafenedRef.current;
        
        // Browsers block autoplay if there's no interaction; catch the error so it doesn't crash
        el.play().catch(e => console.warn(`[RoomAudio] Autoplay blocked for ${peerId.slice(0, 6)}:`, e));
    };

    // ── Add buffered ICE candidates after remote desc is set ──
    const flushPendingCandidates = async (pc: RTCPeerConnection, peerId: string) => {
        const pending = pendingCandidatesRef.current.get(peerId) ?? [];
        for (const c of pending) {
            try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch (_) {}
        }
        pendingCandidatesRef.current.set(peerId, []);
    };

    // ── Safely add a single ICE candidate ────────────────────
    const addCandidate = async (pc: RTCPeerConnection, peerId: string, data: RTCIceCandidateInit) => {
        if (pc.remoteDescription) {
            try { await pc.addIceCandidate(new RTCIceCandidate(data)); } catch (_) {}
        } else {
            // Buffer until remote description arrives
            const buf = pendingCandidatesRef.current.get(peerId) ?? [];
            buf.push(data);
            pendingCandidatesRef.current.set(peerId, buf);
        }
    };

    // ── Tear down a single peer connection ────────────────────
    const closePeer = useCallback((peerId: string) => {
        pcsRef.current.get(peerId)?.close();
        pcsRef.current.delete(peerId);

        const audio = audiosRef.current.get(peerId);
        if (audio) { 
            audio.srcObject = null;
            audio.remove(); // Cleanup DOM element
            audiosRef.current.delete(peerId); 
        }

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
        if (pcsRef.current.has(peerId)) return; // already connected

        const pc = new RTCPeerConnection(ICE_CONFIG);
        pcsRef.current.set(peerId, pc);

        // ALWAYS negotiate audio conceptually to avoid renegotiation glares during promotion
        const audioTransceiver = pc.addTransceiver('audio', { direction: 'sendrecv' });

        // Add local mic track if we are a speaker
        if (isSpeakerRef.current) {
            const stream = await acquireMic();
            if (stream && stream.getAudioTracks().length > 0) {
                audioTransceiver.sender.replaceTrack(stream.getAudioTracks()[0]);
            }
        }

        // Receive remote audio from this peer
        pc.ontrack = (e) => {
            // Guarantee we have a MediaStream to attach to the Audio tag
            const stream = e.streams?.[0] || new MediaStream([e.track]);
            attachRemoteAudio(peerId, stream);
        };

        pc.onconnectionstatechange = () => {
            const state = pc.connectionState;
            console.debug(`[RoomAudio] ${userId.slice(0, 6)}↔${peerId.slice(0, 6)}: ${state}`);
            if (state === 'failed') {
                closePeer(peerId);
                connectToPeer(peerId); // Retry
            }
        };

        const key = pairKey(userId, peerId);
        const signalRef = doc(firestore, 'rooms', roomId, 'webrtc_signals', key);
        const amOfferer = userId < peerId;

        if (amOfferer) {
            // ── OFFERER SIDE ─────────────────────────────────
            // Send our ICE candidates to the 'offer_candidates' subcollection
            pc.onicecandidate = async (e) => {
                if (e.candidate) {
                    await addDoc(collection(signalRef, 'offer_candidates'), e.candidate.toJSON()).catch(() => {});
                }
            };

            // Create and publish the offer
            try {
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                await setDoc(signalRef, { offer: { type: offer.type, sdp: offer.sdp } }, { merge: true });
            } catch (e) {
                console.error('[RoomAudio] createOffer failed:', e);
                closePeer(peerId);
                return;
            }

            // Watch for the answer
            const unsubAnswer = onSnapshot(signalRef, async (snap) => {
                const data = snap.data();
                if (data?.answer && !pc.currentRemoteDescription) {
                    try {
                        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
                        await flushPendingCandidates(pc, peerId);
                    } catch (e) {
                        console.error('[RoomAudio] setRemoteDescription (answer) failed:', e);
                    }
                }
            });
            unsubsRef.current.set('ans:' + key, unsubAnswer);

            // Watch for answerer's ICE candidates
            const unsubCands = onSnapshot(collection(signalRef, 'answer_candidates'), (snap) => {
                snap.docChanges().forEach(change => {
                    if (change.type === 'added') {
                        addCandidate(pc, peerId, change.doc.data() as RTCIceCandidateInit);
                    }
                });
            });
            unsubsRef.current.set('acands:' + key, unsubCands);

        } else {
            // ── ANSWERER SIDE ────────────────────────────────
            // Send our ICE candidates to the 'answer_candidates' subcollection
            pc.onicecandidate = async (e) => {
                if (e.candidate) {
                    await addDoc(collection(signalRef, 'answer_candidates'), e.candidate.toJSON()).catch(() => {});
                }
            };

            // Watch for the offer, then answer it
            const unsubOffer = onSnapshot(signalRef, async (snap) => {
                const data = snap.data();
                if (data?.offer && !pc.currentRemoteDescription) {
                    try {
                        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
                        await flushPendingCandidates(pc, peerId);
                        const answer = await pc.createAnswer();
                        await pc.setLocalDescription(answer);
                        await setDoc(signalRef, { answer: { type: answer.type, sdp: answer.sdp } }, { merge: true });
                    } catch (e) {
                        console.error('[RoomAudio] createAnswer failed:', e);
                    }
                }
            });
            unsubsRef.current.set('off:' + key, unsubOffer);

            // Watch for offerer's ICE candidates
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

        // Speakers send audio to everyone; listeners only receive from speakers
        const targetIds = (isSpeaker ? allParticipantIds : speakerIds).filter(id => id !== userId);

        // Connect to new peers
        targetIds.forEach(peerId => {
            if (!pcsRef.current.has(peerId)) {
                connectToPeer(peerId);
            }
        });

        // Disconnect from peers no longer in the target list
        pcsRef.current.forEach((_, peerId) => {
            if (!targetIds.includes(peerId)) {
                closePeer(peerId);
            }
        });

        // When promoted to speaker, add local track to existing connections without renegotiation!
        if (isSpeaker) {
            acquireMic().then(stream => {
                if (!stream || stream.getAudioTracks().length === 0) return;
                const audioTrack = stream.getAudioTracks()[0];
                
                pcsRef.current.forEach(pc => {
                    const senders = pc.getSenders();
                    // Find the existing audio sender created by our transceiver
                    const audioSender = senders.find(s => s.track?.kind === 'audio' || !s.track);
                    if (audioSender && audioSender.track !== audioTrack) {
                        try {
                            audioSender.replaceTrack(audioTrack);
                        } catch (e) {
                            console.error('[RoomAudio] Failed to replace stream track:', e);
                        }
                    }
                });
            });
        } else {
            // Demoted to listener — release mic
            if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach(t => t.stop());
                localStreamRef.current = null;
            }
            // Remove audio track from peer connections 
            pcsRef.current.forEach(pc => {
                pc.getSenders().forEach(s => {
                    // Send silence by dropping track
                    if (s.track?.kind === 'audio') {
                        s.replaceTrack(null);
                    }
                });
            });
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isSpeaker, speakerKey, participantKey, firestore, userId]);

    // ── Mute / unmute ─────────────────────────────────────────
    useEffect(() => {
        localStreamRef.current?.getAudioTracks().forEach(t => { t.enabled = !isMuted; });
    }, [isMuted]);

    // ── Deafen / undeafen ─────────────────────────────────────
    useEffect(() => {
        audiosRef.current.forEach(audio => { audio.muted = isDeafened; });
    }, [isDeafened]);

    // ── Cleanup on unmount (user left the room) ───────────────
    useEffect(() => {
        return () => {
            pcsRef.current.forEach((_, peerId) => closePeer(peerId));
            localStreamRef.current?.getTracks().forEach(t => t.stop());
            localStreamRef.current = null;
            unsubsRef.current.forEach(fn => fn());
            unsubsRef.current.clear();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
}
