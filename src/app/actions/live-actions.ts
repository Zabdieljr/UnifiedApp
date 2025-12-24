'use server';

import { adminDb } from '@/firebase/admin';
import { LiveStream } from '@/types/live';
import { LiveRoom, CreateRoomData } from '@/types/rooms';
import { FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';

// ============================================
// Live Stream Actions
// ============================================

export async function getLiveStreamsAction(): Promise<LiveStream[]> {
    try {
        const snapshot = await adminDb
            .collection('live_streams')
            .where('status', 'in', ['live', 'scheduled'])
            .orderBy('startedAt', 'desc')
            .limit(20)
            .get();

        if (snapshot.empty) {
            return [];
        }

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                startedAt: data.startedAt?.toDate(),
                scheduledAt: data.scheduledAt?.toDate(),
                createdAt: data.createdAt?.toDate(),
                updatedAt: data.updatedAt?.toDate(),
            } as LiveStream;
        });
    } catch (error) {
        console.error('[getLiveStreamsAction] Error:', error);
        return [];
    }
}

// ============================================
// Room Actions
// ============================================

export async function getLiveRoomsAction(): Promise<LiveRoom[]> {
    try {
        const snapshot = await adminDb
            .collection('rooms')
            .where('status', 'in', ['live', 'scheduled'])
            .orderBy('createdAt', 'desc')
            .limit(20)
            .get();

        if (snapshot.empty) {
            return [];
        }

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                startedAt: data.startedAt?.toDate(),
                scheduledFor: data.scheduledFor?.toDate(),
                createdAt: data.createdAt?.toDate(),
                // Map participants/listeners timestamps if needed, relying on UI to handle ISO string or Date object mismatch if types are loose
                // Assuming types expect Date objects
            } as any as LiveRoom;
        });
    } catch (error) {
        console.error('[getLiveRoomsAction] Error:', error);
        return [];
    }
}

export async function createRoomAction(userId: string, data: CreateRoomData): Promise<{ success: boolean; roomId?: string; error?: string }> {
    if (!userId) return { success: false, error: 'User ID required' };

    try {
        const roomRef = adminDb.collection('rooms').doc();
        const now = new Date();

        // Fetch host details
        const userDoc = await adminDb.collection('users').doc(userId).get();
        const userData = userDoc.data();
        const hostName = userData?.name || userData?.displayName || 'Hidden User';
        const hostPhotoURL = userData?.avatarUrl || userData?.photoURL || null;

        // Host is also a speaker
        const hostAsSpeaker = {
            userId,
            displayName: hostName,
            photoURL: hostPhotoURL,
            role: 'host',
            isMuted: false,
            isSpeaking: false,
            speakingIntensity: 0,
            hasRaisedHand: false,
            joinedAt: now,
            isHost: true,
        };

        const newRoom = {
            id: roomRef.id,
            title: data.title,
            description: data.description,
            categoryId: data.categoryId,
            status: 'live',
            visibility: data.visibility,
            hostId: userId,
            hostName,
            hostPhotoURL,
            createdAt: now,
            startedAt: now,
            totalParticipants: 1,
            maxParticipants: data.maxParticipants || 100,
            listeners: [],
            speakers: [hostAsSpeaker],
            isRecording: data.allowRecording ?? false,
            tags: data.tags || [],
            peakParticipants: 1,
            handsRaisedCount: 0,
            reactionsCount: 0,
        };

        await roomRef.set(newRoom);
        revalidatePath('/rooms');
        return { success: true, roomId: roomRef.id };
    } catch (error: any) {
        console.error('[createRoomAction] Error:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// Room Detail Actions
// ============================================

export async function getRoomByIdAction(roomId: string): Promise<LiveRoom | null> {
    if (!roomId) return null;

    try {
        const doc = await adminDb.collection('rooms').doc(roomId).get();

        if (!doc.exists) {
            return null;
        }

        const data = doc.data()!;
        return {
            id: doc.id,
            ...data,
            startedAt: data.startedAt?.toDate(),
            endedAt: data.endedAt?.toDate(),
            scheduledFor: data.scheduledFor?.toDate(),
            createdAt: data.createdAt?.toDate(),
            speakers: (data.speakers || []).map((s: any) => ({
                ...s,
                joinedAt: s.joinedAt?.toDate?.() || new Date(s.joinedAt),
                handRaisedAt: s.handRaisedAt?.toDate?.() || undefined,
            })),
            listeners: (data.listeners || []).map((l: any) => ({
                ...l,
                joinedAt: l.joinedAt?.toDate?.() || new Date(l.joinedAt),
                handRaisedAt: l.handRaisedAt?.toDate?.() || undefined,
            })),
        } as LiveRoom;
    } catch (error) {
        console.error('[getRoomByIdAction] Error:', error);
        return null;
    }
}

export async function joinRoomAction(roomId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !userId) return { success: false, error: 'Room ID and User ID required' };

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) {
            return { success: false, error: 'Room not found' };
        }

        const roomData = roomDoc.data()!;

        // Check if user is already in the room
        const isAlreadySpeaker = roomData.speakers?.some((s: any) => s.userId === userId);
        const isAlreadyListener = roomData.listeners?.some((l: any) => l.userId === userId);

        if (isAlreadySpeaker || isAlreadyListener) {
            return { success: true }; // Already in room
        }

        // Fetch user details
        const userDoc = await adminDb.collection('users').doc(userId).get();
        const userData = userDoc.data();
        const displayName = userData?.name || userData?.displayName || 'Anonymous';
        const photoURL = userData?.avatarUrl || userData?.photoURL || null;

        const newListener = {
            userId,
            displayName,
            photoURL,
            role: 'listener',
            isMuted: true,
            isSpeaking: false,
            speakingIntensity: 0,
            hasRaisedHand: false,
            joinedAt: new Date(),
            isHost: false,
        };

        const newTotal = (roomData.totalParticipants || 0) + 1;

        await roomRef.update({
            listeners: FieldValue.arrayUnion(newListener),
            totalParticipants: newTotal,
            peakParticipants: Math.max(roomData.peakParticipants || 0, newTotal),
        });

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[joinRoomAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function leaveRoomAction(roomId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !userId) return { success: false, error: 'Room ID and User ID required' };

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) {
            return { success: false, error: 'Room not found' };
        }

        const roomData = roomDoc.data()!;

        // Remove from speakers
        const updatedSpeakers = (roomData.speakers || []).filter((s: any) => s.userId !== userId);
        // Remove from listeners
        const updatedListeners = (roomData.listeners || []).filter((l: any) => l.userId !== userId);

        const newTotal = updatedSpeakers.length + updatedListeners.length;

        // If host leaves and room is empty, end the room
        if (roomData.hostId === userId || newTotal === 0) {
            await roomRef.update({
                status: 'ended',
                endedAt: new Date(),
                speakers: updatedSpeakers,
                listeners: updatedListeners,
                totalParticipants: newTotal,
            });
        } else {
            await roomRef.update({
                speakers: updatedSpeakers,
                listeners: updatedListeners,
                totalParticipants: newTotal,
            });
        }

        revalidatePath(`/rooms/${roomId}`);
        revalidatePath('/rooms');
        return { success: true };
    } catch (error: any) {
        console.error('[leaveRoomAction] Error:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// Chat Actions
// ============================================

export interface RoomChatMessage {
    id: string;
    userId: string;
    displayName: string;
    photoURL?: string;
    content: string;
    timestamp: Date;
}

export async function sendRoomChatAction(
    roomId: string,
    userId: string,
    content: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (!roomId || !userId || !content.trim()) {
        return { success: false, error: 'Room ID, User ID, and content required' };
    }

    try {
        // Fetch user details
        const userDoc = await adminDb.collection('users').doc(userId).get();
        const userData = userDoc.data();
        const displayName = userData?.name || userData?.displayName || 'Anonymous';
        const photoURL = userData?.avatarUrl || userData?.photoURL || null;

        const messageRef = adminDb.collection('rooms').doc(roomId).collection('chat').doc();

        const message = {
            id: messageRef.id,
            userId,
            displayName,
            photoURL,
            content: content.trim(),
            timestamp: new Date(),
        };

        await messageRef.set(message);

        return { success: true, messageId: messageRef.id };
    } catch (error: any) {
        console.error('[sendRoomChatAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function getRoomChatAction(roomId: string, limit: number = 50): Promise<RoomChatMessage[]> {
    if (!roomId) return [];

    try {
        const snapshot = await adminDb
            .collection('rooms')
            .doc(roomId)
            .collection('chat')
            .orderBy('timestamp', 'asc')
            .limit(limit)
            .get();

        if (snapshot.empty) {
            return [];
        }

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                userId: data.userId,
                displayName: data.displayName,
                photoURL: data.photoURL,
                content: data.content,
                timestamp: data.timestamp?.toDate() || new Date(),
            };
        });
    } catch (error) {
        console.error('[getRoomChatAction] Error:', error);
        return [];
    }
}

// ============================================
// Hand Raise & Speaker Management
// ============================================

export async function raiseHandAction(
    roomId: string,
    userId: string,
    raise: boolean
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !userId) return { success: false, error: 'Room ID and User ID required' };

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) {
            return { success: false, error: 'Room not found' };
        }

        const roomData = roomDoc.data()!;
        const updatedListeners = (roomData.listeners || []).map((l: any) => {
            if (l.userId === userId) {
                return {
                    ...l,
                    hasRaisedHand: raise,
                    handRaisedAt: raise ? new Date() : null,
                };
            }
            return l;
        });

        const handsCount = updatedListeners.filter((l: any) => l.hasRaisedHand).length;

        await roomRef.update({
            listeners: updatedListeners,
            handsRaisedCount: handsCount,
        });

        return { success: true };
    } catch (error: any) {
        console.error('[raiseHandAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function promoteToSpeakerAction(
    roomId: string,
    userId: string,
    hostId: string
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !userId || !hostId) {
        return { success: false, error: 'Room ID, User ID, and Host ID required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) {
            return { success: false, error: 'Room not found' };
        }

        const roomData = roomDoc.data()!;

        // Verify requester is host
        if (roomData.hostId !== hostId) {
            return { success: false, error: 'Only the host can promote speakers' };
        }

        // Find listener to promote
        const listener = roomData.listeners?.find((l: any) => l.userId === userId);
        if (!listener) {
            return { success: false, error: 'User not found in listeners' };
        }

        // Create speaker from listener
        const newSpeaker = {
            ...listener,
            role: 'speaker',
            isMuted: true,
            hasRaisedHand: false,
            handRaisedAt: null,
        };

        // Remove from listeners, add to speakers
        const updatedListeners = roomData.listeners.filter((l: any) => l.userId !== userId);
        const updatedSpeakers = [...(roomData.speakers || []), newSpeaker];

        await roomRef.update({
            listeners: updatedListeners,
            speakers: updatedSpeakers,
            handsRaisedCount: updatedListeners.filter((l: any) => l.hasRaisedHand).length,
        });

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[promoteToSpeakerAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function demoteToListenerAction(
    roomId: string,
    userId: string,
    hostId: string
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !userId || !hostId) {
        return { success: false, error: 'Room ID, User ID, and Host ID required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) {
            return { success: false, error: 'Room not found' };
        }

        const roomData = roomDoc.data()!;

        // Verify requester is host
        if (roomData.hostId !== hostId) {
            return { success: false, error: 'Only the host can demote speakers' };
        }

        // Find speaker to demote (can't demote the host)
        const speaker = roomData.speakers?.find((s: any) => s.userId === userId);
        if (!speaker) {
            return { success: false, error: 'User not found in speakers' };
        }

        if (speaker.isHost) {
            return { success: false, error: 'Cannot demote the host' };
        }

        // Create listener from speaker
        const newListener = {
            ...speaker,
            role: 'listener',
            isMuted: true,
            isSpeaking: false,
            speakingIntensity: 0,
        };

        // Remove from speakers, add to listeners
        const updatedSpeakers = roomData.speakers.filter((s: any) => s.userId !== userId);
        const updatedListeners = [...(roomData.listeners || []), newListener];

        await roomRef.update({
            speakers: updatedSpeakers,
            listeners: updatedListeners,
        });

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[demoteToListenerAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function endRoomAction(
    roomId: string,
    hostId: string
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !hostId) {
        return { success: false, error: 'Room ID and Host ID required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) {
            return { success: false, error: 'Room not found' };
        }

        const roomData = roomDoc.data()!;

        // Verify requester is host
        if (roomData.hostId !== hostId) {
            return { success: false, error: 'Only the host can end the room' };
        }

        await roomRef.update({
            status: 'ended',
            endedAt: new Date(),
        });

        revalidatePath(`/rooms/${roomId}`);
        revalidatePath('/rooms');
        return { success: true };
    } catch (error: any) {
        console.error('[endRoomAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function sendReactionAction(
    roomId: string,
    emoji: string
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !emoji) {
        return { success: false, error: 'Room ID and emoji required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);

        await roomRef.update({
            reactionsCount: FieldValue.increment(1),
        });

        return { success: true };
    } catch (error: any) {
        console.error('[sendReactionAction] Error:', error);
        return { success: false, error: error.message };
    }
}
