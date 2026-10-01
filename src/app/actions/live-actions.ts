'use server';

import { adminDb } from '@/firebase/admin';
import { LiveStream } from '@/types/live';
import { LiveRoom, CreateRoomData, ROOM_MAX_PARTICIPANTS, ModerationReason, ModerationLogEntry, JoinRequest } from '@/types/rooms';
import { FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import { createNotificationAction } from '@/lib/notifications/create-notification';
import { requireUser } from '@/lib/security/require-auth';

// ============================================
// Live Stream Actions
// ============================================

/** SECURITY: host, co-host (moderator), or Admin of the room. */
async function isRoomManagerOrAdmin(roomId: string, uid: string, role: string): Promise<boolean> {
    if (role === 'Admin') return true;
    const snap = await adminDb.collection('rooms').doc(roomId).get();
    const data = snap.data();
    return !!data && (data.hostId === uid || (data.coHosts ?? []).includes(uid));
}

/** A stream's host counts as gone after this long without a heartbeat (page closed, app left). */
const STREAM_HOST_TIMEOUT_MS = 90_000;

function hostGone(lastSeen: Date | undefined, now: number): boolean {
    return !!lastSeen && now - new Date(lastSeen).getTime() > STREAM_HOST_TIMEOUT_MS;
}

/** The stream host's page calls this every ~20 s while streaming. */
export async function streamHeartbeatAction(roomId: string, idToken: string): Promise<{ success: boolean }> {
    const caller = await requireUser(idToken);
    if ('error' in caller || !roomId) return { success: false };
    try {
        const ref = adminDb.collection('rooms').doc(roomId);
        const d = (await ref.get()).data();
        if (!d || d.format !== 'stream' || d.status !== 'live' || d.hostId !== caller.uid) return { success: false };
        await ref.update({ hostLastSeenAt: new Date() });
        return { success: true };
    } catch (error) {
        console.error('[streamHeartbeatAction] Error:', error);
        return { success: false };
    }
}

/**
 * Viewers call this every ~30 s: if the host has been gone longer than the timeout, the
 * stream ends for everyone (the server checks the time, so a viewer can't end a live stream).
 */
export async function endStreamIfHostGoneAction(roomId: string, idToken: string): Promise<{ ended: boolean }> {
    const caller = await requireUser(idToken);
    if ('error' in caller || !roomId) return { ended: false };
    try {
        const ref = adminDb.collection('rooms').doc(roomId);
        const d = (await ref.get()).data();
        if (!d || d.format !== 'stream' || d.status !== 'live') return { ended: false };
        if (!hostGone(toDateSafe(d.hostLastSeenAt) ?? toDateSafe(d.startedAt), Date.now())) return { ended: false };
        await ref.update({ status: 'ended', endedAt: new Date(), endedReason: 'host_left' });
        revalidatePath('/rooms');
        return { ended: true };
    } catch (error) {
        console.error('[endStreamIfHostGoneAction] Error:', error);
        return { ended: false };
    }
}

/** Live Streams are rooms with format 'stream' (the host broadcasts; viewers watch and chat). */
export async function getLiveStreamsAction(): Promise<LiveStream[]> {
    try {
        // Recent rooms, filtered in code (same approach as getLiveRoomsAction: no extra index)
        const snapshot = await adminDb.collection('rooms').orderBy('createdAt', 'desc').limit(50).get();
        const now = Date.now();
        return snapshot.docs
            .map(doc => convertRoomData(doc))
            .filter(room => room.format === 'stream' && (room.status === 'live' || room.status === 'scheduled'))
            // A live stream older than 4 hours was abandoned (same rule as rooms)
            .filter(room => room.status !== 'live' || now - new Date(room.startedAt || room.createdAt || 0).getTime() < 4 * 60 * 60 * 1000)
            // Host disconnected without ending it: hide it (the next viewer check ends it)
            .filter(room => room.status !== 'live' || !hostGone(room.hostLastSeenAt ?? room.startedAt, now))
            .map(room => {
                const viewers = (room.listeners || []).length;
                return {
                    id: room.id,
                    title: room.title,
                    description: room.description || '',
                    category: (room.streamCategory || 'casual') as LiveStream['category'],
                    status: room.status === 'scheduled' ? 'scheduled' : 'live',
                    host: {
                        userId: room.hostId,
                        displayName: room.hostName,
                        photoURL: room.hostPhotoURL,
                        followers: 0,
                        isVerified: false,
                    },
                    coHosts: [],
                    scheduledAt: room.scheduledFor,
                    startedAt: room.startedAt,
                    viewerCount: viewers,
                    peakViewers: Math.max(viewers, (room.peakParticipants || 1) - 1),
                    totalViews: Math.max(viewers, (room.peakParticipants || 1) - 1),
                    likes: room.reactionsCount || 0,
                    isRecordingEnabled: !!room.isRecording,
                    isPublic: room.visibility === 'public',
                    chatEnabled: true,
                    reactionsEnabled: true,
                    quality: 'auto',
                    tags: room.tags || [],
                    createdAt: room.createdAt || new Date(),
                    updatedAt: room.startedAt || room.createdAt || new Date(),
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

// Helper to convert Firestore timestamps to plain Date objects
function toDateSafe(ts: any): Date | undefined {
    if (!ts) return undefined;
    if (ts.toDate) return ts.toDate();
    if (ts._seconds) return new Date(ts._seconds * 1000);
    if (ts instanceof Date) return ts;
    if (typeof ts === 'string') return new Date(ts);
    return undefined;
}

// Helper to convert room data with all timestamps
function convertRoomData(doc: FirebaseFirestore.DocumentSnapshot): LiveRoom {
    const data = doc.data()!;
    return {
        id: doc.id,
        ...data,
        startedAt: toDateSafe(data.startedAt),
        endedAt: toDateSafe(data.endedAt),
        scheduledFor: toDateSafe(data.scheduledFor),
        createdAt: toDateSafe(data.createdAt),
        hostLastSeenAt: toDateSafe(data.hostLastSeenAt),
        speakers: (data.speakers || []).map((s: any) => ({
            ...s,
            joinedAt: toDateSafe(s.joinedAt) || new Date(),
            handRaisedAt: toDateSafe(s.handRaisedAt),
        })),
        listeners: (data.listeners || []).map((l: any) => ({
            ...l,
            joinedAt: toDateSafe(l.joinedAt) || new Date(),
            handRaisedAt: toDateSafe(l.handRaisedAt),
        })),
        // Convert joinRequests timestamps to plain Date objects
        joinRequests: (data.joinRequests || []).map((r: any) => ({
            ...r,
            requestedAt: toDateSafe(r.requestedAt) || new Date(),
        })),
    } as LiveRoom;
}

export async function getLiveRoomsAction(): Promise<LiveRoom[]> {
    try {
        // Fetch all rooms and filter in code to avoid index requirements
        const snapshot = await adminDb
            .collection('rooms')
            .orderBy('createdAt', 'desc')
            .limit(50)
            .get();

        if (snapshot.empty) {
            console.log('[getLiveRoomsAction] No rooms found in collection');
            return [];
        }

        const now = new Date();

        const allRooms = snapshot.docs.map(doc => convertRoomData(doc));

        // Filter to only live and scheduled rooms
        const liveRooms = allRooms.filter(room =>
            room.status === 'live' || room.status === 'scheduled'
        );

        // Identify stale rooms (live for more than 4 hours, or no timestamp = assume stale)
        const staleRoomIds: string[] = [];
        const activeRooms = liveRooms.filter(room => {
            if (room.status === 'live') {
                const startedAt = room.startedAt || room.createdAt;
                if (!startedAt) {
                    // No timestamp - treat as stale
                    staleRoomIds.push(room.id);
                    console.log(`[getLiveRoomsAction] Room ${room.id} has no timestamp, marking as stale`);
                    return false;
                }
                const age = now.getTime() - new Date(startedAt).getTime();
                // 4 hours max
                if (age > 4 * 60 * 60 * 1000) {
                    staleRoomIds.push(room.id);
                    console.log(`[getLiveRoomsAction] Room ${room.id} is ${Math.round(age / 3600000)}h old, marking as stale`);
                    return false; // Filter out stale rooms
                }
            }
            return true;
        });

        // Clean up stale rooms in the background
        if (staleRoomIds.length > 0) {
            console.log(`[getLiveRoomsAction] Marking ${staleRoomIds.length} stale rooms as ended`);
            // Don't await - do this in background
            Promise.all(staleRoomIds.map(id =>
                adminDb.collection('rooms').doc(id).update({
                    status: 'ended',
                    endedAt: new Date(),
                })
            )).catch(err => console.error('[getLiveRoomsAction] Error cleaning up stale rooms:', err));
        }

        console.log(`[getLiveRoomsAction] Found ${activeRooms.length} active rooms (${liveRooms.length - activeRooms.length} stale filtered out)`);
        return activeRooms;
    } catch (error) {
        console.error('[getLiveRoomsAction] Error:', error);
        return [];
    }
}

export async function createRoomAction(idToken: string, data: CreateRoomData): Promise<{ success: boolean; roomId?: string; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!userId) return { success: false, error: 'User ID required' };
    const title = String(data?.title ?? '').trim().slice(0, 120);
    if (!title) return { success: false, error: 'Add a title first' };
    const isStream = data.format === 'stream';
    const streamCategory = isStream && /^[a-z]{2,20}$/.test(String(data.streamCategory ?? '')) ? data.streamCategory : undefined;
    const streamLayout = data.streamLayout === 'vertical' || data.streamLayout === 'horizontal' ? data.streamLayout : 'auto';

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

        // Auto-apply the host's saved studio identity (branding) if they have one
        let branding: { accentColor?: string; logoUrl?: string } | undefined;
        try {
            const identityDoc = await adminDb.collection('studio_identities').doc(userId).get();
            const identity = identityDoc.exists ? identityDoc.data() : null;
            if (identity && (identity.accentColor || identity.logoUrl)) {
                branding = {};
                if (identity.accentColor) branding.accentColor = identity.accentColor;
                if (identity.logoUrl) branding.logoUrl = identity.logoUrl;
            }
        } catch { /* branding is best-effort */ }

        const newRoom: Record<string, any> = {
            id: roomRef.id,
            title,
            description: String(data.description ?? '').trim().slice(0, 1000),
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
        if (branding) newRoom.branding = branding;
        if (isStream) {
            newRoom.format = 'stream';
            newRoom.streamLayout = streamLayout;
            if (streamCategory) newRoom.streamCategory = streamCategory;
        }
        // Firestore rejects undefined values (e.g. a room created without a category)
        for (const key of Object.keys(newRoom)) if (newRoom[key] === undefined) delete newRoom[key];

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

        return convertRoomData(doc);
    } catch (error) {
        console.error('[getRoomByIdAction] Error:', error);
        return null;
    }
}


export async function joinRoomAction(roomId: string, idToken: string): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId) return { success: false, error: 'Room ID and User ID required' };

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) {
            return { success: false, error: 'Room not found' };
        }

        const roomData = roomDoc.data()!;

        // Ended rooms are read-only (recap view) — never re-join them
        if (roomData.status === 'ended' || roomData.status === 'cancelled') {
            return { success: false, error: 'This room has ended' };
        }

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

        const joinUpdate: Record<string, unknown> = {
            listeners: FieldValue.arrayUnion(newListener),
            totalParticipants: newTotal,
            peakParticipants: Math.max(roomData.peakParticipants || 0, newTotal),
            // For the recap: everyone who came, and the most watching at once
            viewerIds: FieldValue.arrayUnion(userId),
        };
        if (roomData.format === 'stream') {
            joinUpdate.peakViewers = Math.max(roomData.peakViewers || 0, (roomData.listeners?.length || 0) + 1);
        }
        await roomRef.update(joinUpdate);

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[joinRoomAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function leaveRoomAction(roomId: string, idToken: string): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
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

        // If host leaves and room is empty, end the room. Scheduled rooms haven't started yet, so
        // people dropping in early and leaving must not end them.
        if (roomData.status !== 'scheduled' && (roomData.hostId === userId || newTotal === 0)) {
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
    idToken: string,
    content: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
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
            timestamp: FieldValue.serverTimestamp(),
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
    idToken: string,
    raise: boolean
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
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
    idToken: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const hostId = caller.uid;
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

        // Verify requester is host or moderator
        if (!isAuthorizedModerator(roomData, hostId)) {
            return { success: false, error: 'Only the host or a moderator can promote speakers' };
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
    idToken: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const hostId = caller.uid;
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

        // Verify requester is host or moderator
        if (!isAuthorizedModerator(roomData, hostId)) {
            return { success: false, error: 'Only the host or a moderator can demote speakers' };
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
    idToken: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const hostId = caller.uid;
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
    idToken: string,
    roomId: string,
    emoji: string,
    /** Several taps sent at once (stream hearts are batched), 1-50 */
    count: number = 1,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    if (!roomId || !emoji) {
        return { success: false, error: 'Room ID and emoji required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);

        const taps = Math.min(Math.max(Math.floor(Number(count) || 1), 1), 50);
        await roomRef.update({
            reactionsCount: FieldValue.increment(taps),
        });

        return { success: true };
    } catch (error: any) {
        console.error('[sendReactionAction] Error:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// Moderator Helper
// ============================================

/** Returns true if callerId is the host or an assigned moderator (coHost) */
function isAuthorizedModerator(roomData: FirebaseFirestore.DocumentData, callerId: string): boolean {
    return roomData.hostId === callerId || (roomData.coHosts ?? []).includes(callerId);
}

// ============================================
// Moderator Assignment Actions
// ============================================

export async function assignModeratorAction(
    roomId: string,
    idToken: string,
    targetUserId: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const hostId = caller.uid;
    if (!roomId || !hostId || !targetUserId) {
        return { success: false, error: 'Room ID, Host ID, and Target User ID required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;

        if (roomData.hostId !== hostId) {
            return { success: false, error: 'Only the host can assign moderators' };
        }

        if (targetUserId === hostId) {
            return { success: false, error: 'The host is already the room owner' };
        }

        const isSpeaker = (roomData.speakers ?? []).some((s: any) => s.userId === targetUserId);
        if (!isSpeaker) {
            return { success: false, error: 'User must be a speaker to become a moderator' };
        }

        const targetDoc = await adminDb.collection('users').doc(targetUserId).get();
        const targetName = targetDoc.data()?.displayName || targetDoc.data()?.name || 'Unknown';
        const hostDoc = await adminDb.collection('users').doc(hostId).get();
        const hostName = hostDoc.data()?.displayName || hostDoc.data()?.name || 'Host';

        await roomRef.update({ coHosts: FieldValue.arrayUnion(targetUserId) });

        // Log the action
        await roomRef.collection('moderationLogs').add({
            roomId,
            moderatorId: hostId,
            moderatorName: hostName,
            targetUserId,
            targetUserName: targetName,
            action: 'assigned_moderator',
            reason: 'other',
            timestamp: FieldValue.serverTimestamp(),
        });

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[assignModeratorAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function removeModeratorAction(
    roomId: string,
    idToken: string,
    targetUserId: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const hostId = caller.uid;
    if (!roomId || !hostId || !targetUserId) {
        return { success: false, error: 'Room ID, Host ID, and Target User ID required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;

        if (roomData.hostId !== hostId) {
            return { success: false, error: 'Only the host can remove moderators' };
        }

        const targetDoc = await adminDb.collection('users').doc(targetUserId).get();
        const targetName = targetDoc.data()?.displayName || targetDoc.data()?.name || 'Unknown';
        const hostDoc = await adminDb.collection('users').doc(hostId).get();
        const hostName = hostDoc.data()?.displayName || hostDoc.data()?.name || 'Host';

        await roomRef.update({ coHosts: FieldValue.arrayRemove(targetUserId) });

        await roomRef.collection('moderationLogs').add({
            roomId,
            moderatorId: hostId,
            moderatorName: hostName,
            targetUserId,
            targetUserName: targetName,
            action: 'removed_moderator',
            reason: 'other',
            timestamp: FieldValue.serverTimestamp(),
        });

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[removeModeratorAction] Error:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// Host / Moderator Actions
// ============================================

export async function muteParticipantAction(
    roomId: string,
    targetUserId: string,
    idToken: string,
    mute: boolean
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const hostId = caller.uid;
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

        // Verify requester is host or moderator
        if (!isAuthorizedModerator(roomData, hostId)) {
            return { success: false, error: 'Only the host or a moderator can mute participants' };
        }

        // Moderators cannot mute the host
        if (targetUserId === roomData.hostId && roomData.hostId !== hostId) {
            return { success: false, error: 'Moderators cannot mute the host' };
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
    idToken: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const hostId = caller.uid;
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
    idToken: string,
    reason: ModerationReason,
    customNote?: string,
    banFromRoom: boolean = false
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const hostId = caller.uid;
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

        // Verify requester is host or moderator
        if (!isAuthorizedModerator(roomData, hostId)) {
            return { success: false, error: 'Only the host or a moderator can kick participants' };
        }

        // Moderators cannot kick the host or ban anyone
        const callerIsModerator = roomData.hostId !== hostId;
        if (callerIsModerator) {
            if (targetUserId === roomData.hostId) {
                return { success: false, error: 'Moderators cannot remove the host' };
            }
            banFromRoom = false; // Moderators cannot ban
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
    idToken: string,
    inviteeId: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const hostId = caller.uid;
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

        // Fetch host display name for the notification
        const hostDoc = await adminDb.collection('users').doc(hostId).get();
        const hostName = hostDoc.data()?.displayName || hostDoc.data()?.name || 'Someone';

        // Notify the invitee in real-time
        await createNotificationAction({
            userId: inviteeId,
            type: 'room_invite',
            priority: 'high',
            title: '🎙️ Room Invite',
            message: `${hostName} invited you to join "${roomData.title}"`,
            actionUrl: `/rooms/${roomId}`,
            actorId: hostId,
            actorName: hostName,
        });

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[inviteUserToRoomAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function getRoomModerationLogsAction(
    idToken: string,
    roomId: string
): Promise<ModerationLogEntry[]> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return [];
    if (!(await isRoomManagerOrAdmin(roomId, caller.uid, caller.role))) return [];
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
    idToken: string,
    targetUserId: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const hostId = caller.uid;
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

// ============================================
// Join Request Actions (for private rooms)
// ============================================

export async function requestToJoinRoomAction(
    roomId: string,
    idToken: string
): Promise<{ success: boolean; error?: string; alreadyInvited?: boolean }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId) {
        return { success: false, error: 'Room ID and User ID required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) {
            return { success: false, error: 'Room not found' };
        }

        const roomData = roomDoc.data()!;

        // Check if room is invite-only
        if (roomData.visibility !== 'invite_only') {
            return { success: false, error: 'This room does not require join requests' };
        }

        // Check if user is already invited - they can join directly
        if ((roomData.invitedUsers || []).includes(userId)) {
            return { success: true, alreadyInvited: true };
        }

        // Check if user is banned
        if ((roomData.bannedUsers || []).includes(userId)) {
            return { success: false, error: 'You are banned from this room' };
        }

        // Check if user already has a pending request
        const existingRequests = roomData.joinRequests || [];
        if (existingRequests.some((r: any) => r.userId === userId && r.status === 'pending')) {
            return { success: false, error: 'You already have a pending request' };
        }

        // Get user info
        const userDoc = await adminDb.collection('users').doc(userId).get();
        const userData = userDoc.exists ? userDoc.data() : null;

        const newRequest: JoinRequest = {
            userId,
            displayName: userData?.displayName || userData?.name || 'Unknown User',
            photoURL: userData?.photoURL || userData?.avatarUrl,
            requestedAt: new Date(),
            status: 'pending',
        };

        await roomRef.update({
            joinRequests: FieldValue.arrayUnion(newRequest),
        });

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[requestToJoinRoomAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function respondToJoinRequestAction(
    roomId: string,
    idToken: string,
    requestUserId: string,
    approve: boolean
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const hostId = caller.uid;
    if (!roomId || !hostId || !requestUserId) {
        return { success: false, error: 'Room ID, Host ID, and Request User ID required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();

        if (!roomDoc.exists) {
            return { success: false, error: 'Room not found' };
        }

        const roomData = roomDoc.data()!;

        // Verify requester is host or moderator
        if (!isAuthorizedModerator(roomData, hostId)) {
            return { success: false, error: 'Only the host or a moderator can respond to join requests' };
        }

        // Find the pending request
        const joinRequests = roomData.joinRequests || [];
        const requestIndex = joinRequests.findIndex(
            (r: any) => r.userId === requestUserId && r.status === 'pending'
        );

        if (requestIndex === -1) {
            return { success: false, error: 'Join request not found' };
        }

        // Update request status and optionally add to invited users
        const updatedRequests = [...joinRequests];
        updatedRequests[requestIndex] = {
            ...updatedRequests[requestIndex],
            status: approve ? 'approved' : 'denied',
        };

        const updateData: any = {
            joinRequests: updatedRequests,
        };

        if (approve) {
            // Add user to invited list so they can join
            updateData.invitedUsers = FieldValue.arrayUnion(requestUserId);
        }

        await roomRef.update(updateData);

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[respondToJoinRequestAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function getJoinRequestsAction(
    idToken: string,
    roomId: string
): Promise<JoinRequest[]> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return [];
    if (!(await isRoomManagerOrAdmin(roomId, caller.uid, caller.role))) return [];
    if (!roomId) return [];

    try {
        const roomDoc = await adminDb.collection('rooms').doc(roomId).get();

        if (!roomDoc.exists) {
            return [];
        }

        const roomData = roomDoc.data()!;
        const requests = (roomData.joinRequests || []) as any[];

        // Return only pending requests and convert timestamps
        return requests
            .filter((r: any) => r.status === 'pending')
            .map((r: any) => ({
                ...r,
                requestedAt: toDateSafe(r.requestedAt) || new Date(),
            }));
    } catch (error) {
        console.error('[getJoinRequestsAction] Error:', error);
        return [];
    }
}
