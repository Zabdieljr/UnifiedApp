'use server';

/**
 * Disclaimer CRUD Server Actions
 *
 * Admin-only operations for managing legal disclaimers.
 * All writes require Admin role verification via the Admin SDK.
 */

import { adminDb, adminAuth } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import type { Disclaimer, DisclaimerDisplayType, DisclaimerPlacement } from '@/types/disclaimer';

// ============================================
// Types
// ============================================

export interface CreateDisclaimerInput {
    slug: string;
    title: string;
    publicTitle: string;
    content: string;
    displayType: DisclaimerDisplayType;
    placement: DisclaimerPlacement;
    isRequired: boolean;
}

export interface UpdateDisclaimerInput {
    title?: string;
    publicTitle?: string;
    content?: string;
    displayType?: DisclaimerDisplayType;
    placement?: DisclaimerPlacement;
    isRequired?: boolean;
    isActive?: boolean;
}

// ============================================
// Helpers
// ============================================

const DISCLAIMERS_COLLECTION = 'disclaimers';

async function verifyAdmin(idToken: string): Promise<{ uid: string } | null> {
    try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        const claims = decoded as any;
        if (claims.isAdmin === true || claims.role === 'Admin') {
            return { uid: decoded.uid };
        }
        // Fallback: check Firestore user doc
        const userDoc = await adminDb.doc(`users/${decoded.uid}`).get();
        if (userDoc.exists && userDoc.data()?.role === 'Admin') {
            return { uid: decoded.uid };
        }
        return null;
    } catch {
        return null;
    }
}

function serializeDisclaimer(doc: FirebaseFirestore.DocumentSnapshot): Disclaimer {
    const data = doc.data()!;
    return {
        id: doc.id,
        slug: data.slug,
        title: data.title,
        publicTitle: data.publicTitle,
        content: data.content,
        version: data.version || 1,
        displayType: data.displayType,
        placement: data.placement,
        isRequired: data.isRequired ?? true,
        isActive: data.isActive ?? false,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
        createdBy: data.createdBy,
        updatedBy: data.updatedBy,
    };
}

// ============================================
// Server Actions
// ============================================

/**
 * Creates a new disclaimer (Admin only).
 */
export async function createDisclaimerAction(
    idToken: string,
    input: CreateDisclaimerInput,
) {
    try {
        const admin = await verifyAdmin(idToken);
        if (!admin) {
            return { error: 'Unauthorized. Admin role required.' };
        }

        // Check slug uniqueness
        const existing = await adminDb
            .collection(DISCLAIMERS_COLLECTION)
            .where('slug', '==', input.slug)
            .limit(1)
            .get();

        if (!existing.empty) {
            return { error: `A disclaimer with slug "${input.slug}" already exists.` };
        }

        const docRef = await adminDb.collection(DISCLAIMERS_COLLECTION).add({
            slug: input.slug,
            title: input.title,
            publicTitle: input.publicTitle,
            content: input.content,
            version: 1,
            displayType: input.displayType,
            placement: input.placement,
            isRequired: input.isRequired,
            isActive: false, // Starts inactive — admin must publish
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
            createdBy: admin.uid,
            updatedBy: admin.uid,
        });

        revalidatePath('/admin/legal');
        return { success: true, disclaimerId: docRef.id };
    } catch (error: any) {
        console.error('[createDisclaimerAction] Error:', error);
        return { error: error.message || 'Failed to create disclaimer' };
    }
}

/**
 * Updates an existing disclaimer (Admin only).
 * Does NOT bump the version. See `publishDisclaimerVersionAction` for that.
 */
export async function updateDisclaimerAction(
    idToken: string,
    disclaimerId: string,
    input: UpdateDisclaimerInput,
) {
    try {
        const admin = await verifyAdmin(idToken);
        if (!admin) {
            return { error: 'Unauthorized. Admin role required.' };
        }

        const docRef = adminDb.doc(`${DISCLAIMERS_COLLECTION}/${disclaimerId}`);
        const doc = await docRef.get();
        if (!doc.exists) {
            return { error: 'Disclaimer not found.' };
        }

        const updateData: Record<string, any> = {
            updatedAt: FieldValue.serverTimestamp(),
            updatedBy: admin.uid,
        };

        if (input.title !== undefined) updateData.title = input.title;
        if (input.publicTitle !== undefined) updateData.publicTitle = input.publicTitle;
        if (input.content !== undefined) updateData.content = input.content;
        if (input.displayType !== undefined) updateData.displayType = input.displayType;
        if (input.placement !== undefined) updateData.placement = input.placement;
        if (input.isRequired !== undefined) updateData.isRequired = input.isRequired;
        if (input.isActive !== undefined) updateData.isActive = input.isActive;

        await docRef.update(updateData);

        revalidatePath('/admin/legal');
        return { success: true };
    } catch (error: any) {
        console.error('[updateDisclaimerAction] Error:', error);
        return { error: error.message || 'Failed to update disclaimer' };
    }
}

/**
 * Publishes a new major version of a disclaimer (Admin only).
 * This bumps the version number, which will trigger re-consent
 * for all users the next time they encounter this disclaimer.
 */
export async function publishDisclaimerVersionAction(
    idToken: string,
    disclaimerId: string,
) {
    try {
        const admin = await verifyAdmin(idToken);
        if (!admin) {
            return { error: 'Unauthorized. Admin role required.' };
        }

        const docRef = adminDb.doc(`${DISCLAIMERS_COLLECTION}/${disclaimerId}`);
        const doc = await docRef.get();
        if (!doc.exists) {
            return { error: 'Disclaimer not found.' };
        }

        const currentVersion = doc.data()!.version || 1;
        const newVersion = currentVersion + 1;

        await docRef.update({
            version: newVersion,
            isActive: true,
            updatedAt: FieldValue.serverTimestamp(),
            updatedBy: admin.uid,
        });

        revalidatePath('/admin/legal');
        return { success: true, newVersion };
    } catch (error: any) {
        console.error('[publishDisclaimerVersionAction] Error:', error);
        return { error: error.message || 'Failed to publish new version' };
    }
}

/**
 * Fetches all disclaimers (Admin view — includes inactive).
 */
export async function getAllDisclaimersAction(idToken: string) {
    try {
        const admin = await verifyAdmin(idToken);
        if (!admin) {
            return { error: 'Unauthorized. Admin role required.' };
        }

        const snapshot = await adminDb
            .collection(DISCLAIMERS_COLLECTION)
            .orderBy('updatedAt', 'desc')
            .get();

        const disclaimers: Disclaimer[] = snapshot.docs.map(serializeDisclaimer);
        return { disclaimers };
    } catch (error: any) {
        console.error('[getAllDisclaimersAction] Error:', error);
        return { error: error.message || 'Failed to fetch disclaimers' };
    }
}

/**
 * Fetches all ACTIVE disclaimers (Public — no auth required for reading).
 * Used by the client-side `useDisclaimer` hook and footer.
 */
export async function getActiveDisclaimersAction() {
    try {
        const snapshot = await adminDb
            .collection(DISCLAIMERS_COLLECTION)
            .where('isActive', '==', true)
            .get();

        const disclaimers: Disclaimer[] = snapshot.docs.map(serializeDisclaimer);
        return { disclaimers };
    } catch (error: any) {
        console.error('[getActiveDisclaimersAction] Error:', error);
        return { error: error.message || 'Failed to fetch active disclaimers' };
    }
}

/**
 * Fetches a single active disclaimer by slug (Public).
 * Used by the `useDisclaimer(slug)` hook.
 */
export async function getDisclaimerBySlugAction(slug: string) {
    try {
        const snapshot = await adminDb
            .collection(DISCLAIMERS_COLLECTION)
            .where('slug', '==', slug)
            .where('isActive', '==', true)
            .limit(1)
            .get();

        if (snapshot.empty) {
            return { disclaimer: null };
        }

        return { disclaimer: serializeDisclaimer(snapshot.docs[0]) };
    } catch (error: any) {
        console.error('[getDisclaimerBySlugAction] Error:', error);
        return { error: error.message || 'Failed to fetch disclaimer' };
    }
}

/**
 * Deletes a disclaimer (Admin only). Soft-delete by deactivating is preferred.
 */
export async function deleteDisclaimerAction(
    idToken: string,
    disclaimerId: string,
) {
    try {
        const admin = await verifyAdmin(idToken);
        if (!admin) {
            return { error: 'Unauthorized. Admin role required.' };
        }

        await adminDb.doc(`${DISCLAIMERS_COLLECTION}/${disclaimerId}`).delete();

        revalidatePath('/admin/legal');
        return { success: true };
    } catch (error: any) {
        console.error('[deleteDisclaimerAction] Error:', error);
        return { error: error.message || 'Failed to delete disclaimer' };
    }
}
