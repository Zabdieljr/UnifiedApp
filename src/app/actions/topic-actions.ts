

'use server';

import admin, { isFirebaseAdminInitialized, adminStorage } from '@/lib/firebase/admin-app';
import type { Firestore } from 'firebase-admin/firestore';
import { format } from 'date-fns';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { SubTopic } from './subtopic-actions';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

export interface SubTopicWithChildren extends SubTopic {
    children: SubTopicWithChildren[];
}

export interface Topic {
    id: string;
    title: string;
    category: string;
    description: string;
    status: 'Draft' | 'Published';
    createdAt: string;
    coverImageUrl?: string;
    translationKey?: string;
    subTopics?: SubTopicWithChildren[];
    // Clone-related fields
    isClone?: boolean;
    originalTopicRef?: string;
    contentRefs?: string[];
}

export async function getTopics(): Promise<{ topics?: Topic[]; error?: string; }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    try {
        const db = admin.firestore();
        const topicsSnapshot = await db.collection('topics').orderBy('createdAt', 'desc').get();

        if (topicsSnapshot.empty) {
            return { topics: [] };
        }

        const topics: Topic[] = topicsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                title: data.title,
                category: data.category,
                description: data.description,
                status: data.status,
                createdAt: data.createdAt ? format(data.createdAt.toDate(), 'PPP') : 'N/A',
                coverImageUrl: data.coverImageUrl,
                translationKey: data.translationKey,
                isClone: data.isClone || false,
                originalTopicRef: data.originalTopicRef,
                contentRefs: data.contentRefs || [],
            };
        });
        return { topics };
    } catch (error: any) {
        console.error("Error fetching topics:", error);
        return { error: 'Failed to fetch topics from Firestore.' };
    }
}

/**
 * Get topics specifically for a content item.
 * Returns:
 * - Cloned topics that belong to this content (editable copies)
 * - Original (non-clone) topics that don't have a clone for this content yet
 * 
 * This ensures each content only sees its own clones, not clones from other contents.
 */
export async function getTopicsForContentAction(contentId?: string): Promise<{
    topics?: (Topic & { subTopics?: SubTopicWithChildren[] })[];
    clonedTopicIds?: string[];  // IDs of original topics that have been cloned for this content
    error?: string;
}> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    try {
        const db = admin.firestore();
        const topicsSnapshot = await db.collection('topics').get();

        if (topicsSnapshot.empty) {
            return { topics: [], clonedTopicIds: [] };
        }

        const allTopics: Topic[] = topicsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                title: data.title,
                category: data.category,
                description: data.description,
                status: data.status,
                createdAt: data.createdAt ? format(data.createdAt.toDate(), 'PPP') : 'N/A',
                coverImageUrl: data.coverImageUrl,
                translationKey: data.translationKey,
                isClone: data.isClone || false,
                originalTopicRef: data.originalTopicRef,
                contentRefs: data.contentRefs || [],
            };
        });

        // Separate clones that belong to this content
        const clonesForThisContent = contentId
            ? allTopics.filter(t => t.isClone && t.contentRefs?.includes(contentId))
            : [];

        // Get the original topic IDs that have been cloned for this content
        const clonedOriginalIds = new Set(
            clonesForThisContent.map(t => t.originalTopicRef).filter(Boolean) as string[]
        );

        // Get original (non-clone) topics that are published and NOT yet cloned for this content
        const originalTopicsNotCloned = allTopics.filter(t =>
            !t.isClone &&
            t.status === 'Published' &&
            !clonedOriginalIds.has(t.id)
        );

        // Combine: original topics (available to clone) + clones for this content (editable)
        const filteredTopics = [...originalTopicsNotCloned, ...clonesForThisContent];

        // Fetch subtopics for each topic
        const { getSubTopics } = await import('./subtopic-actions');
        const topicsWithSubtopics = await Promise.all(
            filteredTopics.map(async (topic) => {
                const subTopicsResult = await getSubTopics(topic.id);
                let subtopicTree: SubTopicWithChildren[] = [];

                if (subTopicsResult.subTopics) {
                    subtopicTree = buildSubtopicTree(subTopicsResult.subTopics, null);
                }

                return { ...topic, subTopics: subtopicTree };
            })
        );

        return {
            topics: topicsWithSubtopics,
            clonedTopicIds: Array.from(clonedOriginalIds)
        };
    } catch (error: any) {
        console.error("Error fetching topics for content:", error);
        return { error: `Failed to fetch topics: ${error.message}` };
    }
}

// Helper to build subtopic tree
function buildSubtopicTree(items: any[], parentId: string | null): SubTopicWithChildren[] {
    return items
        .filter(item => item.parentId === parentId)
        .sort((a, b) => a.order - b.order)
        .map(item => ({
            ...item,
            children: buildSubtopicTree(items, item.id)
        }));
}

const topicFormSchema = z.object({
    title: z.string().min(1, "Title is required."),
    category: z.string().min(1, "Category is required."),
    description: z.string().optional(),
    status: z.enum(['Draft', 'Published']),
    isContent: z.boolean().default(false),
    coverImage: z.any().optional(),
    translationKey: z.string().optional(),
});

async function uploadImageAndGetUrl(coverImage: File | undefined): Promise<string | null> {
    if (!coverImage || coverImage.size === 0 || !adminStorage) {
        return null;
    }

    try {
        const bucket = adminStorage;
        const filePath = `topics/${Date.now()}_${coverImage.name}`;
        const fileBuffer = Buffer.from(await coverImage.arrayBuffer());

        const file = bucket.file(filePath);
        await file.save(fileBuffer, {
            metadata: { contentType: coverImage.type },
        });

        const signedUrls = await file.getSignedUrl({
            action: 'read',
            expires: '03-09-2491',
        });
        return signedUrls[0];
    } catch (error) {
        console.error("Error uploading topic image:", error);
        return null;
    }
}


export async function createTopicAction(idToken: string, formData: FormData) {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    const rawData: any = Object.fromEntries(formData.entries());
    rawData.isContent = rawData.isContent === 'true';
    rawData.coverImage = formData.get('coverImage') instanceof global.File ? formData.get('coverImage') : undefined;

    const validatedFields = topicFormSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return { error: 'Invalid data provided: ' + JSON.stringify(validatedFields.error.flatten()) };
    }

    const { coverImage, isContent, ...topicData } = validatedFields.data;

    try {
        const db = admin.firestore();
        const batch = db.batch();

        let coverImageUrl = await uploadImageAndGetUrl(coverImage);

        const newTopicRef = db.collection('topics').doc();
        batch.set(newTopicRef, {
            ...topicData,
            description: topicData.description || topicData.title,
            coverImageUrl: coverImageUrl || '',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        if (isContent) {
            const newContentRef = db.collection('contents').doc();
            batch.set(newContentRef, {
                title: topicData.title,
                description: topicData.description || topicData.title,
                category: topicData.category,
                contentType: 'Topic', // Or derive from category
                status: topicData.status.toLowerCase(),
                scientificName: topicData.title, // Use title as scientific name for stub
                family: topicData.category, // Use category as family for stub
                mainCommonName: topicData.title,
                coverImageUrl: coverImageUrl || '',
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                // Link back to the topic
                topicRef: newTopicRef.id,
            });
        }

        await batch.commit();

        revalidatePath('/topics');
        if (isContent) revalidatePath('/contents');

        return { success: true };
    } catch (error: any) {
        console.error("Error creating topic:", error);
        return { error: 'Failed to create topic in Firestore.' };
    }
}


export async function updateTopicAction(idToken: string, id: string, formData: FormData) {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    const rawData: any = Object.fromEntries(formData.entries());
    rawData.isContent = rawData.isContent === 'true';
    rawData.coverImage = formData.get('coverImage') instanceof global.File ? formData.get('coverImage') : undefined;

    const validatedFields = topicFormSchema.safeParse(rawData);
    if (!validatedFields.success) {
        return { error: 'Invalid data provided: ' + JSON.stringify(validatedFields.error.flatten()) };
    }

    const { coverImage, ...topicData } = validatedFields.data;

    try {
        const db = admin.firestore();

        let coverImageUrl = formData.get('coverImageUrl_existing') as string || null;
        if (coverImage && coverImage.size > 0) {
            coverImageUrl = await uploadImageAndGetUrl(coverImage);
        }

        await db.collection('topics').doc(id).update({
            ...topicData,
            description: topicData.description || topicData.title,
            coverImageUrl: coverImageUrl,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // Sync changes to associated Content stub
        const contentSnapshot = await db.collection('contents').where('topicRef', '==', id).get();
        if (!contentSnapshot.empty) {
            const batch = db.batch();
            contentSnapshot.docs.forEach(doc => {
                batch.update(doc.ref, {
                    title: topicData.title,
                    scientificName: topicData.title,
                    description: topicData.description || topicData.title,
                    category: topicData.category,
                    mainCommonName: topicData.title,
                    family: topicData.category,
                    coverImageUrl: coverImageUrl,
                    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                });
            });
            await batch.commit();
        }

        revalidatePath('/topics');
        revalidatePath('/contents'); // Revalidate contents in case a linked stub needs updating

        return { success: true };
    } catch (error: any) {
        console.error(`Error updating topic ${id}:`, error);
        return { error: 'Failed to update topic in Firestore.' };
    }
}

export async function deleteTopicAction(idToken: string, id: string) {
    const caller = await requirePermission(idToken, 'Topics', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    try {
        const db = admin.firestore();
        await db.collection('topics').doc(id).delete();
        revalidatePath('/topics');
        return { success: true };
    } catch (error: any) {
        console.error(`Error deleting topic ${id}:`, error);
        return { error: 'Failed to delete topic from Firestore.' };
    }
}

export async function updateTopicStatusAction(
    idToken: string,
    id: string,
    status: 'Published' | 'Draft'
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    if (!id || !status) {
        return { error: 'Topic ID and status are required.' };
    }

    try {
        const db = admin.firestore();
        await db.collection('topics').doc(id).update({
            status: status,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        revalidatePath('/topics');
        return { success: true };
    } catch (error: any) {
        console.error(`Error updating topic status for ${id}:`, error);
        return { error: 'Failed to update topic status.' };
    }
}


export async function cloneTopicAction(
    idToken: string,
    originalTopicId: string,
    contentId?: string,
    includeSubtopics: boolean = true
): Promise<{ success?: boolean; newTopicId?: string; error?: string }> {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) return { error: 'Firebase not initialized.' };

    try {
        const db = admin.firestore();
        const originalDoc = await db.collection('topics').doc(originalTopicId).get();
        if (!originalDoc.exists) return { error: 'Topic not found' };

        const data = originalDoc.data();
        if (!data) return { error: 'No data found' };

        // Create new cloned topic
        const newTopicRef = db.collection('topics').doc();
        await newTopicRef.set({
            ...data,
            title: `${data.title} (Clone)`,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            isClone: true,
            originalTopicRef: originalTopicId,
            contentRefs: contentId ? [contentId] : [],
            status: 'Draft', // Set to draft so user can edit before publishing
        });

        // Clone all subtopics if requested
        if (includeSubtopics) {
            await cloneAllSubtopics(db, originalTopicId, newTopicRef.id);
        }

        revalidatePath('/topics');
        revalidatePath(`/topics/${newTopicRef.id}`);
        return { success: true, newTopicId: newTopicRef.id };
    } catch (error: any) {
        console.error("Clone error:", error);
        return { error: error.message };
    }
}

/**
 * Clone all subtopics from one topic to another, preserving the hierarchy.
 * Creates a mapping of old IDs to new IDs and updates parentId references.
 */
async function cloneAllSubtopics(
    db: Firestore,
    originalTopicId: string,
    newTopicId: string
): Promise<void> {
    const originalSubtopicsRef = db.collection('topics').doc(originalTopicId).collection('subtopics');
    const newSubtopicsRef = db.collection('topics').doc(newTopicId).collection('subtopics');

    // Fetch all subtopics from original topic
    const subtopicsSnapshot = await originalSubtopicsRef.get();

    if (subtopicsSnapshot.empty) {
        return; // No subtopics to clone
    }

    // Create mapping of old ID -> new ID
    const idMapping: Map<string, string> = new Map();

    // First pass: Generate new IDs for all subtopics
    subtopicsSnapshot.docs.forEach(doc => {
        const newId = newSubtopicsRef.doc().id;
        idMapping.set(doc.id, newId);
    });

    // Second pass: Clone subtopics with remapped parentIds
    // Use batched writes for efficiency (max 500 per batch)
    const batchSize = 500;
    let batch = db.batch();
    let operationCount = 0;

    for (const doc of subtopicsSnapshot.docs) {
        const originalData = doc.data();
        const newSubtopicId = idMapping.get(doc.id)!;
        const newDocRef = newSubtopicsRef.doc(newSubtopicId);

        // Remap parentId if it exists
        let newParentId: string | null = originalData.parentId || null;
        if (newParentId && idMapping.has(newParentId)) {
            newParentId = idMapping.get(newParentId)!;
        }

        // Clone the subtopic with updated references
        // Keep original status (don't force to Draft) so cloned hierarchy is immediately usable
        batch.set(newDocRef, {
            ...originalData,
            parentId: newParentId,
            isClone: true,
            originalSubtopicRef: doc.id,
            originalTopicRef: originalTopicId,  // Track which original topic this came from
            clonedToTopicRef: newTopicId,  // Track which cloned topic this belongs to
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            // Keep the original status - user can change it later if needed
        });

        operationCount++;

        // Commit batch if we've reached the limit
        if (operationCount >= batchSize) {
            await batch.commit();
            batch = db.batch();
            operationCount = 0;
        }
    }

    // Commit any remaining operations
    if (operationCount > 0) {
        await batch.commit();
    }
}

// Link a cloned topic to a content item (called after content is saved)
export async function linkClonedTopicToContentAction(idToken: string, topicId: string, contentId: string) {
    const caller = await requirePermission(idToken, 'Topics', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) return { error: 'Firebase not initialized.' };

    try {
        const db = admin.firestore();
        const topicRef = db.collection('topics').doc(topicId);
        const topicDoc = await topicRef.get();

        if (!topicDoc.exists) return { error: 'Topic not found' };

        const data = topicDoc.data();
        const currentContentRefs = data?.contentRefs || [];

        // Add contentId if not already present
        if (!currentContentRefs.includes(contentId)) {
            await topicRef.update({
                contentRefs: [...currentContentRefs, contentId],
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
        }

        revalidatePath('/topics');
        return { success: true };
    } catch (error: any) {
        console.error("Link error:", error);
        return { error: error.message };
    }
}

export async function syncAllTopicsToContentAction(idToken: string) {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) return { error: 'Firebase not initialized.' };
    try {
        const db = admin.firestore();
        const topicsSnapshot = await db.collection('topics').get();
        const batch = db.batch();
        let count = 0;

        for (const topicDoc of topicsSnapshot.docs) {
            const topicData = topicDoc.data();
            const contentSnapshot = await db.collection('contents').where('topicRef', '==', topicDoc.id).get();

            if (!contentSnapshot.empty) {
                contentSnapshot.docs.forEach(contentDoc => {
                    batch.update(contentDoc.ref, {
                        title: topicData.title,
                        scientificName: topicData.title,
                        description: topicData.description || topicData.title,
                        category: topicData.category,
                        mainCommonName: topicData.title,
                        family: topicData.category,
                        coverImageUrl: topicData.coverImageUrl || '',
                        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                    });
                    count++;
                });
            }
        }
        await batch.commit();
        revalidatePath('/contents');
        return { success: true, count };
    } catch (error: any) {
        console.error("Sync error:", error);
        return { error: error.message };
    }
}

