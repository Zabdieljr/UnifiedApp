'use server';

import { adminDb } from '@/firebase/admin';
import { LiveStream } from '@/types/live';
import { LiveRoom, CreateRoomData, ROOM_MAX_PARTICIPANTS, ModerationReason, ModerationLogEntry } from '@/types/rooms';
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

        // Enforce max 20 participants
        const maxParticipants = Math.min(data.maxParticipants || ROOM_MAX_PARTICIPANTS, ROOM_MAX_PARTICIPANTS);

        const newRoom = {
            id: roomRef.id,
            title: data.title,
            description: data.description,
            categoryId: data.categoryId,
            status: 'live',
            visibility: data.visibility || 'public',
            hostId: userId,
            hostName,
            hostPhotoURL,
            createdAt: now,
            startedAt: now,
            totalParticipants: 1,
            maxParticipants,
            listeners: [],
            speakers: [hostAsSpeaker],
            isRecording: data.allowRecording ?? false,
            tags: data.tags || [],
            // Access control
            invitedUsers: data.invitedUsers || [],
            bannedUsers: [],
            // Engagement metrics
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

        // Check if user is banned from this room
        if (roomData.bannedUsers?.includes(userId)) {
            return { success: false, error: 'You have been banned from this room' };
        }

        // Check if user is already in the room
        const isAlreadySpeaker = roomData.speakers?.some((s: any) => s.userId === userId);
        const isAlreadyListener = roomData.listeners?.some((l: any) => l.userId === userId);

        if (isAlreadySpeaker || isAlreadyListener) {
            return { success: true }; // Already in room
        }

        // Check room capacity (max 20)
        const currentTotal = roomData.totalParticipants || 0;
        const maxParticipants = roomData.maxParticipants || ROOM_MAX_PARTICIPANTS;
        if (currentTotal >= maxParticipants) {
            return { success: false, error: `Room is full (max ${maxParticipants} participants)` };
        }

        // Check invite-only visibility
        if (roomData.visibility === 'invite_only') {
            const isInvited = roomData.invitedUsers?.includes(userId);
            const isHost = roomData.hostId === userId;
            const isCoHost = roomData.coHosts?.includes(userId);

            if (!isInvited && !isHost && !isCoHost) {
                return { success: false, error: 'This is an invite-only room. You need an invitation to join.' };
            }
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

        const newTotal = currentTotal + 1;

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

// ============================================
// Host Moderation Actions
// ============================================

export async function muteParticipantAction(
    roomId: string,
    targetUserId: string,
    hostId: string,
    mute: boolean
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !targetUserId || !hostId) {
        return { success: false, error: 'Room ID, Target User ID, and Host ID required' };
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
            return { success: false, error: 'Only the host can mute participants' };
        }

        // Find and update the speaker
        const updatedSpeakers = (roomData.speakers || []).map((s: any) => {
            if (s.userId === targetUserId) {
                return {
                    ...s,
                    isMuted: mute,
                    isSpeaking: mute ? false : s.isSpeaking,
                    speakingIntensity: mute ? 0 : s.speakingIntensity,
                };
            }
            return s;
        });

        await roomRef.update({
            speakers: updatedSpeakers,
        });

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[muteParticipantAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function removeParticipantAction(
    roomId: string,
    targetUserId: string,
    hostId: string
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !targetUserId || !hostId) {
        return { success: false, error: 'Room ID, Target User ID, and Host ID required' };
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
            return { success: false, error: 'Only the host can remove participants' };
        }

        // Cannot remove yourself (the host)
        if (targetUserId === hostId) {
            return { success: false, error: 'Host cannot remove themselves. Use End Room instead.' };
        }

        // Remove from both speakers and listeners
        const updatedSpeakers = (roomData.speakers || []).filter((s: any) => s.userId !== targetUserId);
        const updatedListeners = (roomData.listeners || []).filter((l: any) => l.userId !== targetUserId);

        const newTotal = updatedSpeakers.length + updatedListeners.length;

        await roomRef.update({
            speakers: updatedSpeakers,
            listeners: updatedListeners,
            totalParticipants: newTotal,
            handsRaisedCount: updatedListeners.filter((l: any) => l.hasRaisedHand).length,
        });

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[removeParticipantAction] Error:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// Enhanced Moderation Actions with Logging
// ============================================

export async function kickParticipantAction(
    roomId: string,
    targetUserId: string,
    hostId: string,
    reason: ModerationReason,
    customNote?: string,
    banFromRoom: boolean = false
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !targetUserId || !hostId || !reason) {
        return { success: false, error: 'Room ID, Target User ID, Host ID, and reason required' };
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
            return { success: false, error: 'Only the host can kick participants' };
        }

        // Cannot kick yourself (the host)
        if (targetUserId === hostId) {
            return { success: false, error: 'Host cannot kick themselves. Use End Room instead.' };
        }

        // Get target user's name for logging
        const targetUser =
            roomData.speakers?.find((s: any) => s.userId === targetUserId) ||
            roomData.listeners?.find((l: any) => l.userId === targetUserId);

        const targetUserName = targetUser?.displayName || 'Unknown User';

        // Get host name for logging
        const hostName = roomData.hostName || 'Host';

        // Remove from both speakers and listeners
        const updatedSpeakers = (roomData.speakers || []).filter((s: any) => s.userId !== targetUserId);
        const updatedListeners = (roomData.listeners || []).filter((l: any) => l.userId !== targetUserId);

        const newTotal = updatedSpeakers.length + updatedListeners.length;

        // Prepare update object
        const updateData: any = {
            speakers: updatedSpeakers,
            listeners: updatedListeners,
            totalParticipants: newTotal,
            handsRaisedCount: updatedListeners.filter((l: any) => l.hasRaisedHand).length,
        };

        // Add to banned list if requested
        if (banFromRoom) {
            updateData.bannedUsers = FieldValue.arrayUnion(targetUserId);
        }

        await roomRef.update(updateData);

        // Log the moderation action
        const logEntry: Omit<ModerationLogEntry, 'id'> = {
            roomId,
            moderatorId: hostId,
            moderatorName: hostName,
            targetUserId,
            targetUserName,
            action: banFromRoom ? 'banned' : 'kicked',
            reason,
            customNote,
            timestamp: new Date(),
        };

        await roomRef.collection('moderationLogs').add(logEntry);

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[kickParticipantAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function inviteUserToRoomAction(
    roomId: string,
    hostId: string,
    inviteeId: string
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !hostId || !inviteeId) {
        return { success: false, error: 'Room ID, Host ID, and Invitee ID required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) {
            return { success: false, error: 'Room not found' };
        }

        const roomData = roomDoc.data()!;

        // Verify requester is host or co-host
        if (roomData.hostId !== hostId && !roomData.coHosts?.includes(hostId)) {
            return { success: false, error: 'Only the host or co-hosts can invite users' };
        }

        // Check if user is already invited
        if (roomData.invitedUsers?.includes(inviteeId)) {
            return { success: true }; // Already invited
        }

        // Check if user is banned
        if (roomData.bannedUsers?.includes(inviteeId)) {
            return { success: false, error: 'This user has been banned from the room' };
        }

        await roomRef.update({
            invitedUsers: FieldValue.arrayUnion(inviteeId),
        });

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[inviteUserToRoomAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function getRoomModerationLogsAction(
    roomId: string
): Promise<ModerationLogEntry[]> {
    if (!roomId) return [];

    try {
        const logsSnapshot = await adminDb
            .collection('rooms')
            .doc(roomId)
            .collection('moderationLogs')
            .orderBy('timestamp', 'desc')
            .limit(50)
            .get();

        if (logsSnapshot.empty) {
            return [];
        }

        return logsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                timestamp: data.timestamp?.toDate() || new Date(),
            } as ModerationLogEntry;
        });
    } catch (error) {
        console.error('[getRoomModerationLogsAction] Error:', error);
        return [];
    }
}

export async function unbanUserAction(
    roomId: string,
    hostId: string,
    targetUserId: string
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !hostId || !targetUserId) {
        return { success: false, error: 'Room ID, Host ID, and Target User ID required' };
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
            return { success: false, error: 'Only the host can unban users' };
        }

        await roomRef.update({
            bannedUsers: FieldValue.arrayRemove(targetUserId),
        });

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[unbanUserAction] Error:', error);
        return { success: false, error: error.message };
    }
}
