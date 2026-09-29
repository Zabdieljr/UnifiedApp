'use server';

// ============================================
// Live Rooms — Studio Branding Actions
// Branding is a single field on the room doc (`branding`), streamed to every
// client via the room onSnapshot. Host/moderators only.
// ============================================

import { adminDb } from '@/firebase/admin';
import { RoomBranding } from '@/types/rooms';
import { FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/security/require-auth';

function isManager(roomData: FirebaseFirestore.DocumentData, userId: string): boolean {
    return roomData.hostId === userId || (roomData.coHosts ?? []).includes(userId);
}

// Inlined (not imported from '@/types/rooms', which is a 'use client' module —
// a server action can't call a client function).
function isHex(v: string): boolean {
    return /^#[0-9a-fA-F]{6}$/.test(v);
}

export async function setRoomBrandingAction(
    roomId: string,
    idToken: string,
    branding: RoomBranding,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId) return { success: false, error: 'Room ID and User ID required' };

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };
        if (!isManager(roomDoc.data()!, userId)) {
            return { success: false, error: 'Only the host or a moderator can brand the room' };
        }

        const clean: RoomBranding = {};
        if (branding.accentColor) {
            if (!isHex(branding.accentColor)) {
                return { success: false, error: 'Accent must be a #RRGGBB color' };
            }
            clean.accentColor = branding.accentColor;
        }
        if (branding.logoUrl) clean.logoUrl = branding.logoUrl.trim();

        await roomRef.update({ branding: clean });
        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[setRoomBrandingAction] Error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Save the caller's personal "studio identity" — branding that auto-applies to
 * every new room they create (see createRoomAction). Stored at
 * studio_identities/{uid}.
 */
export async function setStudioIdentityAction(
    idToken: string,
    branding: RoomBranding,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!userId) return { success: false, error: 'User ID required' };
    try {
        const clean: Record<string, any> = { updatedAt: new Date() };
        if (branding.accentColor) {
            if (!isHex(branding.accentColor)) return { success: false, error: 'Accent must be a #RRGGBB color' };
            clean.accentColor = branding.accentColor;
        }
        if (branding.logoUrl) clean.logoUrl = branding.logoUrl.trim();
        await adminDb.collection('studio_identities').doc(userId).set(clean, { merge: true });
        return { success: true };
    } catch (error: any) {
        console.error('[setStudioIdentityAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function clearRoomBrandingAction(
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
        if (!isManager(roomDoc.data()!, userId)) {
            return { success: false, error: 'Only the host or a moderator can change branding' };
        }

        await roomRef.update({ branding: FieldValue.delete() });
        revalidatePath(`/rooms/${roomId}`);
        return { success: true };
    } catch (error: any) {
        console.error('[clearRoomBrandingAction] Error:', error);
        return { success: false, error: error.message };
    }
}
