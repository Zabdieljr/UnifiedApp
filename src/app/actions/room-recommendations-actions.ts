'use server';

// ============================================
// Live Rooms — Recommendations Board (internal codename: "prescriptions")
// Items live at: rooms/{roomId}/recommendations/{recId}
// Clients read them in real time via onSnapshot; these actions gate the writes.
// ============================================

import { adminDb } from '@/firebase/admin';
import {
    RoomRecommendation,
    PinRecommendationPayload,
    ROOM_MAX_RECOMMENDATIONS,
    RECOMMENDATION_MAX_TITLE_LENGTH,
    RECOMMENDATION_MAX_NOTE_LENGTH,
} from '@/types/rooms';
import { FieldValue } from 'firebase-admin/firestore';

/** Host or assigned moderator (coHost) may manage the board. */
function isAuthorizedModerator(roomData: FirebaseFirestore.DocumentData, callerId: string): boolean {
    return roomData.hostId === callerId || (roomData.coHosts ?? []).includes(callerId);
}

function pinnerName(roomData: FirebaseFirestore.DocumentData, userId: string): string {
    return (
        roomData.speakers?.find((s: any) => s.userId === userId)?.displayName ||
        roomData.hostName ||
        'Presenter'
    );
}

/** Accepts external http(s) URLs and internal app paths (e.g. /shop/products/x). */
function isValidUrl(url: string): boolean {
    if (!url) return false;
    if (url.startsWith('/')) return true;
    try {
        const u = new URL(url);
        return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
        return false;
    }
}

export async function pinRecommendationAction(
    roomId: string,
    userId: string,
    payload: PinRecommendationPayload,
): Promise<{ success: boolean; recId?: string; error?: string }> {
    if (!roomId || !userId || !payload) {
        return { success: false, error: 'Room ID, User ID, and item required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;
        if (!isAuthorizedModerator(roomData, userId)) {
            return { success: false, error: 'Only the host or a moderator can add recommendations' };
        }

        const recCol = roomRef.collection('recommendations');
        const countSnap = await recCol.count().get();
        if (countSnap.data().count >= ROOM_MAX_RECOMMENDATIONS) {
            return { success: false, error: `Board is full (max ${ROOM_MAX_RECOMMENDATIONS} items)` };
        }

        const base = {
            roomId,
            roomTitle: roomData.title || 'Room',
            pinnedBy: userId,
            pinnedByName: pinnerName(roomData, userId),
            pinnedByRole: (roomData.hostId === userId ? 'host' : 'moderator') as 'host' | 'moderator',
            pinnedAt: new Date(),
            clickCount: 0,
        };

        let rec: Omit<RoomRecommendation, 'id'>;

        if (payload.kind === 'product') {
            if (!payload.productId) return { success: false, error: 'Product required' };
            const productDoc = await adminDb.collection('products').doc(payload.productId).get();
            if (!productDoc.exists) return { success: false, error: 'Product not found' };
            const p = productDoc.data()!;
            rec = {
                ...base,
                kind: 'product',
                title: (p.name || 'Product').slice(0, RECOMMENDATION_MAX_TITLE_LENGTH),
                thumbnailUrl: p.image || undefined,
                note: (payload.note || '').trim().slice(0, RECOMMENDATION_MAX_NOTE_LENGTH) || undefined,
                productId: payload.productId,
                price: typeof p.discountPrice === 'number' ? p.discountPrice : p.price,
                url: `/shop/products/${payload.productId}`,
            };
        } else {
            const url = (payload.url || '').trim();
            const title = (payload.title || '').trim();
            if (!isValidUrl(url)) return { success: false, error: 'Enter a valid link (http/https)' };
            if (!title) return { success: false, error: 'Give the link a title' };
            rec = {
                ...base,
                kind: 'link',
                title: title.slice(0, RECOMMENDATION_MAX_TITLE_LENGTH),
                thumbnailUrl: (payload.thumbnailUrl || '').trim() || undefined,
                note: (payload.note || '').trim().slice(0, RECOMMENDATION_MAX_NOTE_LENGTH) || undefined,
                url,
            };
        }

        // Firestore rejects `undefined` — strip optional empties
        const clean = Object.fromEntries(Object.entries(rec).filter(([, v]) => v !== undefined));

        const recRef = recCol.doc();
        await recRef.set({ id: recRef.id, ...clean });
        return { success: true, recId: recRef.id };
    } catch (error: any) {
        console.error('[pinRecommendationAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function editRecommendationAction(
    roomId: string,
    recId: string,
    userId: string,
    patch: { url?: string; title?: string; thumbnailUrl?: string; note?: string },
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !recId || !userId || !patch) {
        return { success: false, error: 'Room ID, item ID, and changes required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };
        if (!isAuthorizedModerator(roomDoc.data()!, userId)) {
            return { success: false, error: 'Only the host or a moderator can edit recommendations' };
        }

        const update: Record<string, any> = {};
        if (patch.url !== undefined) {
            const url = patch.url.trim();
            if (!isValidUrl(url)) return { success: false, error: 'Enter a valid link (http/https)' };
            update.url = url;
        }
        if (patch.title !== undefined) {
            const title = patch.title.trim();
            if (!title) return { success: false, error: 'Title cannot be empty' };
            update.title = title.slice(0, RECOMMENDATION_MAX_TITLE_LENGTH);
        }
        if (patch.thumbnailUrl !== undefined) {
            update.thumbnailUrl = patch.thumbnailUrl.trim() || FieldValue.delete();
        }
        if (patch.note !== undefined) {
            update.note = patch.note.trim().slice(0, RECOMMENDATION_MAX_NOTE_LENGTH) || FieldValue.delete();
        }

        if (Object.keys(update).length === 0) return { success: true };

        await roomRef.collection('recommendations').doc(recId).update(update);
        return { success: true };
    } catch (error: any) {
        console.error('[editRecommendationAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function unpinRecommendationAction(
    roomId: string,
    recId: string,
    userId: string,
): Promise<{ success: boolean; error?: string }> {
    if (!roomId || !recId || !userId) {
        return { success: false, error: 'Room ID, item ID, and User ID required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };
        if (!isAuthorizedModerator(roomDoc.data()!, userId)) {
            return { success: false, error: 'Only the host or a moderator can remove recommendations' };
        }

        await roomRef.collection('recommendations').doc(recId).delete();
        return { success: true };
    } catch (error: any) {
        console.error('[unpinRecommendationAction] Error:', error);
        return { success: false, error: error.message };
    }
}

/** Best-effort click analytics; safe to ignore failures. */
export async function trackRecommendationClickAction(
    roomId: string,
    recId: string,
): Promise<{ success: boolean }> {
    if (!roomId || !recId) return { success: false };
    try {
        await adminDb
            .collection('rooms').doc(roomId)
            .collection('recommendations').doc(recId)
            .update({ clickCount: FieldValue.increment(1) });
        return { success: true };
    } catch {
        return { success: false };
    }
}
