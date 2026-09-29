'use server';

import { adminDb } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ContentCategory = 'community' | 'academy' | 'experts' | 'ai' | 'core';
export type ContentType     = 'video' | 'podcast' | 'tutorial' | 'image' | 'article';
export type ContentStatus   = 'draft' | 'review' | 'published';

export interface DiscoverContent {
    id: string;
    title: string;
    category: ContentCategory;
    type: ContentType;
    status: ContentStatus;
    description: string;
    mediaURL?: string;       // Video / Audio / Podcast URL
    thumbnailURL?: string;
    tags: string[];
    isAIGenerated: boolean;
    aiPayload?: string;      // Raw incoming AI payload pending review
    publishedAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const COLLECTION = 'discover_content';
const REVALIDATE_PATHS = ['/discover', '/admin/discover-studio'];

function revalidateAll() {
    REVALIDATE_PATHS.forEach(p => revalidatePath(p));
}

function toISO(val: any): string | undefined {
    if (!val) return undefined;
    if (typeof val === 'string') return val;
    return val.toDate?.()?.toISOString() ?? undefined;
}

function docToContent(doc: FirebaseFirestore.DocumentSnapshot): DiscoverContent {
    const d = doc.data()!;
    return {
        id:            doc.id,
        title:         d.title         ?? '',
        category:      d.category      ?? 'community',
        type:          d.type          ?? 'article',
        status:        d.status        ?? 'draft',
        description:   d.description   ?? '',
        mediaURL:      d.mediaURL      ?? undefined,
        thumbnailURL:  d.thumbnailURL  ?? undefined,
        tags:          d.tags          ?? [],
        isAIGenerated: d.isAIGenerated ?? false,
        aiPayload:     d.aiPayload     ?? undefined,
        publishedAt:   toISO(d.publishedAt),
        createdAt:     toISO(d.createdAt),
        updatedAt:     toISO(d.updatedAt),
    };
}

// ─── Actions ──────────────────────────────────────────────────────────────────

export async function getDiscoverContentAction(
    filters?: { status?: ContentStatus; category?: ContentCategory; isAIGenerated?: boolean },
    idToken?: string
): Promise<{ items?: DiscoverContent[]; error?: string }> {
    // SECURITY: published content is public (the /discover page). Anything else (drafts,
    // AI-generated review queue) requires Discover Studio access.
    if (filters?.status !== 'published') {
        const caller = await requirePermission(idToken, 'Billing', 'view');
        if ('error' in caller) return { error: caller.error };
    }
    try {
        let query: FirebaseFirestore.Query = adminDb.collection(COLLECTION).orderBy('updatedAt', 'desc').limit(100);

        if (filters?.status)        query = query.where('status', '==', filters.status);
        if (filters?.category)      query = query.where('category', '==', filters.category);
        if (filters?.isAIGenerated !== undefined) {
            query = query.where('isAIGenerated', '==', filters.isAIGenerated);
        }

        const snap = await query.get();
        return { items: snap.docs.map(docToContent) };
    } catch (error: any) {
        console.error('getDiscoverContentAction error:', error);
        return { error: error.message };
    }
}

export async function saveDiscoverContentAction(
    idToken: string,
    content: Omit<DiscoverContent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<{ success?: boolean; id?: string; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        const ref = content.id
            ? adminDb.collection(COLLECTION).doc(content.id)
            : adminDb.collection(COLLECTION).doc();

        const isNew = !content.id || !(await ref.get()).exists;

        const payload: Record<string, any> = {
            title:         content.title,
            category:      content.category,
            type:          content.type,
            status:        content.status,
            description:   content.description,
            mediaURL:      content.mediaURL    ?? null,
            thumbnailURL:  content.thumbnailURL ?? null,
            tags:          content.tags,
            isAIGenerated: content.isAIGenerated,
            aiPayload:     content.aiPayload   ?? null,
            updatedAt:     FieldValue.serverTimestamp(),
        };

        if (isNew) {
            payload.createdAt = FieldValue.serverTimestamp();
        }

        if (content.status === 'published' && !content.publishedAt) {
            payload.publishedAt = FieldValue.serverTimestamp();
        } else if (content.publishedAt) {
            payload.publishedAt = new Date(content.publishedAt);
        }

        await ref.set(payload, { merge: true });
        revalidateAll();
        return { success: true, id: ref.id };
    } catch (error: any) {
        console.error('saveDiscoverContentAction error:', error);
        return { error: error.message };
    }
}

export async function updateContentStatusAction(
    idToken: string,
    id: string,
    status: ContentStatus
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        const update: Record<string, any> = {
            status,
            updatedAt: FieldValue.serverTimestamp(),
        };
        if (status === 'published') {
            update.publishedAt = FieldValue.serverTimestamp();
        }
        await adminDb.collection(COLLECTION).doc(id).update(update);
        revalidateAll();
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}

export async function deleteDiscoverContentAction(
    idToken: string,
    id: string
): Promise<{ success?: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        await adminDb.collection(COLLECTION).doc(id).delete();
        revalidateAll();
        return { success: true };
    } catch (error: any) {
        return { error: error.message };
    }
}

// ─── AI Payload Ingest ────────────────────────────────────────────────────────
// Called by external AI agents to push a new asset for review.

export async function ingestAIPayloadAction(idToken: string, payload: {
    title: string;
    type: ContentType;
    category: ContentCategory;
    description: string;
    mediaURL?: string;
    thumbnailURL?: string;
    rawPayload?: string;
}): Promise<{ success?: boolean; id?: string; error?: string }> {
    const caller = await requirePermission(idToken, 'Billing', 'edit');
    if ('error' in caller) return { error: caller.error };
    return saveDiscoverContentAction(idToken, {
        ...payload,
        status: 'review',
        tags: [],
        isAIGenerated: true,
        aiPayload: payload.rawPayload,
    });
}
