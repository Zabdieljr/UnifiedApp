'use server';

// ============================================
// Live Rooms — Shared Stage Actions
// The stage is a single field on the room doc (`stage`), so it streams to every
// client through the existing room onSnapshot. These actions gate the writes.
//   kind 'pdf'    → a page-synced PDF everyone views
//   kind 'screen' → announces the presenter's screen (video flows over WebRTC)
// ============================================

import { adminDb } from '@/firebase/admin';
import { RoomStage } from '@/types/rooms';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/security/require-auth';

/** Only current speakers (the host is a speaker) may take the stage. */
function isSpeaker(roomData: FirebaseFirestore.DocumentData, userId: string): boolean {
    return (roomData.speakers ?? []).some((s: any) => s.userId === userId);
}

/** The current presenter, the host, or a moderator may control/clear the stage. */
function canControlStage(roomData: FirebaseFirestore.DocumentData, userId: string): boolean {
    const stage = roomData.stage as RoomStage | undefined;
    const isOwner = stage?.ownerId === userId;
    const isHost = roomData.hostId === userId;
    const isModerator = (roomData.coHosts ?? []).includes(userId);
    return Boolean(isOwner || isHost || isModerator);
}

function presenterName(roomData: FirebaseFirestore.DocumentData, userId: string): string {
    return (
        roomData.speakers?.find((s: any) => s.userId === userId)?.displayName ||
        roomData.hostName ||
        'Presenter'
    );
}

export async function startPdfShareAction(
    roomId: string,
    idToken: string,
    pdfUrl: string,
    pdfName: string,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId || !pdfUrl) {
        return { success: false, error: 'Room ID, User ID, and PDF URL required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;
        if (!isSpeaker(roomData, userId)) {
            return { success: false, error: 'Only speakers can present to the room' };
        }

        // Block hijacking a stage another presenter already owns
        const current = roomData.stage as RoomStage | undefined;
        if (current && current.kind !== 'none' && current.ownerId !== userId && !canControlStage(roomData, userId)) {
            return { success: false, error: 'Someone else is already presenting' };
        }

        const stage: RoomStage = {
            kind: 'pdf',
            ownerId: userId,
            ownerName: presenterName(roomData, userId),
            pdfUrl,
            pdfName: pdfName || 'Document',
            pdfPage: 1,
            updatedAt: new Date(),
        };

        await roomRef.update({ stage });

        // Log to the room's shared-files history (fire-and-forget; never fail the share)
        roomRef.collection('files').add({
            name: pdfName || 'Document',
            url: pdfUrl,
            uploadedBy: userId,
            uploadedByName: presenterName(roomData, userId),
            uploadedAt: new Date(),
        }).catch(() => {});

        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[startPdfShareAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function setStagePdfPageAction(
    roomId: string,
    idToken: string,
    page: number,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId || !Number.isFinite(page)) {
        return { success: false, error: 'Room ID, User ID, and page required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;
        const current = roomData.stage as RoomStage | undefined;
        if (!current || current.kind !== 'pdf') {
            return { success: false, error: 'No PDF is being shared' };
        }
        if (!canControlStage(roomData, userId)) {
            return { success: false, error: 'Only the presenter can change the page' };
        }

        const safePage = Math.max(1, Math.round(page));
        await roomRef.update({
            'stage.pdfPage': safePage,
            'stage.updatedAt': new Date(),
        });
        return { success: true };
    } catch (error: any) {
        console.error('[setStagePdfPageAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function startScreenShareAction(
    roomId: string,
    idToken: string,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId) return { success: false, error: 'Room ID and User ID required' };

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;
        if (!isSpeaker(roomData, userId)) {
            return { success: false, error: 'Only speakers can present to the room' };
        }

        const current = roomData.stage as RoomStage | undefined;
        if (current && current.kind !== 'none' && current.ownerId !== userId && !canControlStage(roomData, userId)) {
            return { success: false, error: 'Someone else is already presenting' };
        }

        const stage: RoomStage = {
            kind: 'screen',
            ownerId: userId,
            ownerName: presenterName(roomData, userId),
            updatedAt: new Date(),
        };

        await roomRef.update({ stage });
        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[startScreenShareAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function startWhiteboardAction(
    roomId: string,
    idToken: string,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId) return { success: false, error: 'Room ID and User ID required' };

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;
        if (!isSpeaker(roomData, userId)) {
            return { success: false, error: 'Only speakers can present to the room' };
        }

        const current = roomData.stage as RoomStage | undefined;
        if (current && current.kind !== 'none' && current.ownerId !== userId && !canControlStage(roomData, userId)) {
            return { success: false, error: 'Someone else is already presenting' };
        }

        const stage: RoomStage = {
            kind: 'whiteboard',
            ownerId: userId,
            ownerName: presenterName(roomData, userId),
            updatedAt: new Date(),
        };

        await roomRef.update({ stage });
        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[startWhiteboardAction] Error:', error);
        return { success: false, error: error.message };
    }
}

/** Present an already-uploaded file to the whole room (no new files-history entry). */
export async function presentFileAction(
    roomId: string,
    idToken: string,
    fileId: string,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId || !fileId) return { success: false, error: 'Room ID, User ID, and file required' };

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;
        if (!isSpeaker(roomData, userId)) {
            return { success: false, error: 'Only speakers can present to the room' };
        }

        const fileDoc = await roomRef.collection('files').doc(fileId).get();
        if (!fileDoc.exists) return { success: false, error: 'File not found' };
        const f = fileDoc.data()!;

        const stage: RoomStage = {
            kind: 'pdf',
            ownerId: userId,
            ownerName: presenterName(roomData, userId),
            pdfUrl: f.url,
            pdfName: f.name || 'Document',
            pdfPage: 1,
            updatedAt: new Date(),
        };
        await roomRef.update({ stage });
        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[presentFileAction] Error:', error);
        return { success: false, error: error.message };
    }
}

/** Delete a file from the room's shared-files history. Host/moderators only. */
export async function deleteFileAction(
    roomId: string,
    idToken: string,
    fileId: string,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId || !fileId) return { success: false, error: 'Room ID, User ID, and file required' };

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;
        const isManager = roomData.hostId === userId || (roomData.coHosts ?? []).includes(userId);
        if (!isManager) return { success: false, error: 'Only the host or a moderator can delete files' };

        await roomRef.collection('files').doc(fileId).delete();
        return { success: true };
    } catch (error: any) {
        console.error('[deleteFileAction] Error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Toggle the caller's own camera flag (podcast video tile). Speakers only;
 * a user may only change their OWN camera state. The video pixels flow over
 * WebRTC (use-room-media) — this just flips the UI flag everyone reads.
 */
export async function setCameraStateAction(
    roomId: string,
    idToken: string,
    on: boolean,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId) return { success: false, error: 'Room ID and User ID required' };

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;
        if (!isSpeaker(roomData, userId)) {
            return { success: false, error: 'Only speakers can turn on their camera' };
        }

        const updatedSpeakers = (roomData.speakers || []).map((s: any) =>
            s.userId === userId ? { ...s, isCameraOn: on } : s,
        );
        await roomRef.update({ speakers: updatedSpeakers });
        return { success: true };
    } catch (error: any) {
        console.error('[setCameraStateAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function clearStageAction(
    roomId: string,
    idToken: string,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId) return { success: false, error: 'Room ID and User ID required' };

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;
        const current = roomData.stage as RoomStage | undefined;
        if (!current || current.kind === 'none') return { success: true }; // already clear

        if (!canControlStage(roomData, userId)) {
            return { success: false, error: 'Only the presenter or host can stop the share' };
        }

        const stage: RoomStage = { kind: 'none', ownerId: '', ownerName: '', updatedAt: new Date() };
        await roomRef.update({ stage });
        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[clearStageAction] Error:', error);
        return { success: false, error: error.message };
    }
}
