'use server';

import admin, { adminDb, isFirebaseAdminInitialized, adminStorage } from '@/lib/firebase/admin-app';
import { format } from 'date-fns';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

// ============================================================================
// Pest Interface
// ============================================================================

export interface Pest {
    id: string;
    scientificName: string;
    description: string;
    category: string;
    type: string;
    commonNames?: string[];
    affectedCrops?: string[];
    severity?: 'Low' | 'Medium' | 'High' | 'Critical';
    images?: string[];
    createdAt?: any;
    updatedAt?: any;
    // Clone-related fields
    isClone?: boolean;
    originalPestRef?: string;
    contentRefs?: string[];
}

// ============================================================================
// Get All Pests
// ============================================================================

export async function getAllPestsAction(): Promise<{ pests?: Pest[]; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    try {
        const snapshot = await adminDb.collection('pests').orderBy('scientificName').get();
        if (snapshot.empty) {
            return { pests: [] };
        }

        const pests: Pest[] = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                scientificName: data.scientificName,
                description: data.description,
                category: data.category,
                type: data.type,
                commonNames: data.commonNames || [],
                affectedCrops: data.affectedCrops || [],
                severity: data.severity,
                images: data.images || [],
                createdAt: data.createdAt ? format(data.createdAt.toDate(), 'PPP') : 'N/A',
                updatedAt: data.updatedAt ? format(data.updatedAt.toDate(), 'PPP') : undefined,
                isClone: data.isClone || false,
                originalPestRef: data.originalPestRef,
                contentRefs: data.contentRefs || [],
            };
        });

        return { pests };
    } catch (error: any) {
        console.error('Error fetching pests:', error);
        return { error: 'Failed to fetch pests from Firestore.' };
    }
}

// ============================================================================
// Get Pests For Content
// Returns: Cloned pests for this content + Global pests not yet cloned
// ============================================================================

export async function getPestsForContentAction(contentId?: string): Promise<{
    pests?: Pest[];
    clonedPestIds?: string[]; // IDs of original pests that have been cloned for this content
    error?: string;
}> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    try {
        const snapshot = await adminDb.collection('pests').get();
        if (snapshot.empty) {
            return { pests: [], clonedPestIds: [] };
        }

        const allPests: Pest[] = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                scientificName: data.scientificName,
                description: data.description,
                category: data.category,
                type: data.type,
                commonNames: data.commonNames || [],
                affectedCrops: data.affectedCrops || [],
                severity: data.severity,
                images: data.images || [],
                createdAt: data.createdAt ? format(data.createdAt.toDate(), 'PPP') : 'N/A',
                isClone: data.isClone || false,
                originalPestRef: data.originalPestRef,
                contentRefs: data.contentRefs || [],
            };
        });

        // Separate clones that belong to this content
        const clonesForThisContent = contentId
            ? allPests.filter(p => p.isClone && p.contentRefs?.includes(contentId))
            : [];

        // Get original pest IDs that have a clone for this content
        const clonedOriginalIds = new Set(
            clonesForThisContent.map(p => p.originalPestRef).filter(Boolean) as string[]
        );

        // Get global (non-clone) pests that are NOT yet cloned for this content
        const globalPestsNotCloned = allPests.filter(p =>
            !p.isClone && !clonedOriginalIds.has(p.id)
        );

        // Combine: global pests (available to clone) + clones for this content (editable)
        const filteredPests = [...globalPestsNotCloned, ...clonesForThisContent];

        return {
            pests: filteredPests,
            clonedPestIds: Array.from(clonedOriginalIds),
        };
    } catch (error: any) {
        console.error('Error fetching pests for content:', error);
        return { error: `Failed to fetch pests: ${error.message}` };
    }
}

// ============================================================================
// Clone Pest Action
// ============================================================================

export async function clonePestAction(
    idToken: string,
    originalPestId: string,
    contentId?: string
): Promise<{ success?: boolean; newPestId?: string; error?: string }> {
    const caller = await requirePermission(idToken, 'Pests', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    try {
        const originalDoc = await adminDb.collection('pests').doc(originalPestId).get();
        if (!originalDoc.exists) {
            return { error: 'Pest not found.' };
        }

        const data = originalDoc.data();
        if (!data) {
            return { error: 'No data found for pest.' };
        }

        // Create cloned pest
        const newPestRef = adminDb.collection('pests').doc();
        await newPestRef.set({
            ...data,
            scientificName: `${data.scientificName} (Clone)`,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            isClone: true,
            originalPestRef: originalPestId,
            contentRefs: contentId ? [contentId] : [],
        });

        revalidatePath('/pests');
        revalidatePath('/contents');

        return { success: true, newPestId: newPestRef.id };
    } catch (error: any) {
        console.error('Clone pest error:', error);
        return { error: error.message };
    }
}

// ============================================================================
// Link Cloned Pest To Content
// ============================================================================

export async function linkPestToContentAction(
    idToken: string,
    pestId: string,
    contentId: string
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Pests', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    try {
        const pestRef = adminDb.collection('pests').doc(pestId);
        const pestDoc = await pestRef.get();

        if (!pestDoc.exists) {
            return { error: 'Pest not found.' };
        }

        const data = pestDoc.data();
        const currentContentRefs = data?.contentRefs || [];

        // Add contentId if not already present
        if (!currentContentRefs.includes(contentId)) {
            await pestRef.update({
                contentRefs: [...currentContentRefs, contentId],
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
        }

        revalidatePath('/pests');
        return { success: true };
    } catch (error: any) {
        console.error('Link pest error:', error);
        return { error: error.message };
    }
}

// ============================================================================
// Resolve Pest IDs or Names to Pest Objects
// Handles backward compatibility: if item is a name, find by name
// ============================================================================

export async function resolvePestsAction(
    pestIdentifiers: string[]
): Promise<{ pests?: Pest[]; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    if (!pestIdentifiers || pestIdentifiers.length === 0) {
        return { pests: [] };
    }

    try {
        const snapshot = await adminDb.collection('pests').get();
        const allPests: Pest[] = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                scientificName: data.scientificName,
                description: data.description,
                category: data.category,
                type: data.type,
                commonNames: data.commonNames || [],
                affectedCrops: data.affectedCrops || [],
                severity: data.severity,
                images: data.images || [],
                isClone: data.isClone || false,
                originalPestRef: data.originalPestRef,
                contentRefs: data.contentRefs || [],
            };
        });

        const resolved: Pest[] = [];

        for (const identifier of pestIdentifiers) {
            // Try to find by ID first
            let pest = allPests.find(p => p.id === identifier);
            // If not found by ID, try by scientificName (backward compat)
            if (!pest) {
                pest = allPests.find(p => p.scientificName === identifier);
            }
            if (pest) {
                resolved.push(pest);
            }
        }

        return { pests: resolved };
    } catch (error: any) {
        console.error('Resolve pests error:', error);
        return { error: error.message };
    }
}
