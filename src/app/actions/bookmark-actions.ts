'use server';

import { adminDb } from '@/firebase/admin';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/security/require-auth';

// ============================================
// Bookmark Types
// ============================================

export type BookmarkType = 'post' | 'course' | 'stream' | 'product' | 'user' | 'consultation';

export interface BookmarkItem {
    id: string;
    type: BookmarkType;
    title: string;
    subtitle?: string;
    imageUrl?: string;
    url: string;
    savedAt: Date;
    folderId?: string;
}

export interface BookmarkFolder {
    id: string;
    name: string;
    color: string;
    count: number;
    userId: string;
}

// ============================================
// Bookmark CRUD Actions
// ============================================

/**
 * Get all bookmarks for a user
 */
export async function getBookmarksAction(idToken: string): Promise<BookmarkItem[]> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return [];
    const userId = caller.uid;
    try {
        const db = adminDb;
        const snapshot = await db
            .collection('users')
            .doc(userId)
            .collection('bookmarks')
            .orderBy('savedAt', 'desc')
            .get();

        if (snapshot.empty) {
            return [];
        }

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                type: data.type || 'post',
                title: data.title || '',
                subtitle: data.subtitle,
                imageUrl: data.imageUrl,
                url: data.url || '',
                savedAt: data.savedAt?.toDate() || new Date(),
                folderId: data.folderId,
            };
        });
    } catch (error) {
        console.error('Get bookmarks error:', error);
        return [];
    }
}

/**
 * Add a bookmark
 */
export async function addBookmarkAction(
    idToken: string,
    bookmark: Omit<BookmarkItem, 'id' | 'savedAt'>
): Promise<{ success: boolean; bookmarkId?: string; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const db = adminDb;
        const now = new Date();

        // Check if already bookmarked (by URL)
        const existing = await db
            .collection('users')
            .doc(userId)
            .collection('bookmarks')
            .where('url', '==', bookmark.url)
            .limit(1)
            .get();

        if (!existing.empty) {
            return { success: false, error: 'Already bookmarked' };
        }

        const docRef = await db
            .collection('users')
            .doc(userId)
            .collection('bookmarks')
            .add({
                ...bookmark,
                savedAt: now,
            });

        revalidatePath('/bookmarks');
        return { success: true, bookmarkId: docRef.id };
    } catch (error: any) {
        console.error('Add bookmark error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Remove a bookmark
 */
export async function removeBookmarkAction(
    idToken: string,
    bookmarkId: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const db = adminDb;
        await db
            .collection('users')
            .doc(userId)
            .collection('bookmarks')
            .doc(bookmarkId)
            .delete();

        revalidatePath('/bookmarks');
        return { success: true };
    } catch (error: any) {
        console.error('Remove bookmark error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Check if an item is bookmarked
 */
export async function isBookmarkedAction(
    idToken: string,
    url: string
): Promise<boolean> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return false;
    const userId = caller.uid;
    try {
        const db = adminDb;
        const snapshot = await db
            .collection('users')
            .doc(userId)
            .collection('bookmarks')
            .where('url', '==', url)
            .limit(1)
            .get();

        return !snapshot.empty;
    } catch (error) {
        console.error('Check bookmark error:', error);
        return false;
    }
}

// ============================================
// Bookmark Folder Actions
// ============================================

/**
 * Get user's bookmark folders
 */
export async function getBookmarkFoldersAction(idToken: string): Promise<BookmarkFolder[]> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return [];
    const userId = caller.uid;
    try {
        const db = adminDb;
        const snapshot = await db
            .collection('users')
            .doc(userId)
            .collection('bookmarkFolders')
            .orderBy('name', 'asc')
            .get();

        if (snapshot.empty) {
            return [];
        }

        // Get bookmark counts per folder
        const bookmarksSnapshot = await db
            .collection('users')
            .doc(userId)
            .collection('bookmarks')
            .get();

        const folderCounts: Record<string, number> = {};
        bookmarksSnapshot.docs.forEach(doc => {
            const folderId = doc.data().folderId;
            if (folderId) {
                folderCounts[folderId] = (folderCounts[folderId] || 0) + 1;
            }
        });

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name || '',
                color: data.color || '#8B5CF6',
                count: folderCounts[doc.id] || 0,
                userId,
            };
        });
    } catch (error) {
        console.error('Get folders error:', error);
        return [];
    }
}

/**
 * Create a bookmark folder
 */
export async function createBookmarkFolderAction(
    idToken: string,
    folder: { name: string; color: string }
): Promise<{ success: boolean; folderId?: string; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const db = adminDb;
        const docRef = await db
            .collection('users')
            .doc(userId)
            .collection('bookmarkFolders')
            .add({
                name: folder.name,
                color: folder.color,
                createdAt: new Date(),
            });

        revalidatePath('/bookmarks');
        return { success: true, folderId: docRef.id };
    } catch (error: any) {
        console.error('Create folder error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Delete a bookmark folder (moves bookmarks to unfiled)
 */
export async function deleteBookmarkFolderAction(
    idToken: string,
    folderId: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const db = adminDb;
        const batch = db.batch();

        // Remove folderId from all bookmarks in this folder
        const bookmarksInFolder = await db
            .collection('users')
            .doc(userId)
            .collection('bookmarks')
            .where('folderId', '==', folderId)
            .get();

        bookmarksInFolder.docs.forEach(doc => {
            batch.update(doc.ref, { folderId: null });
        });

        // Delete the folder
        batch.delete(
            db.collection('users').doc(userId).collection('bookmarkFolders').doc(folderId)
        );

        await batch.commit();

        revalidatePath('/bookmarks');
        return { success: true };
    } catch (error: any) {
        console.error('Delete folder error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Move bookmark to folder
 */
export async function moveBookmarkToFolderAction(
    idToken: string,
    bookmarkId: string,
    folderId: string | null
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const db = adminDb;
        await db
            .collection('users')
            .doc(userId)
            .collection('bookmarks')
            .doc(bookmarkId)
            .update({ folderId });

        revalidatePath('/bookmarks');
        return { success: true };
    } catch (error: any) {
        console.error('Move bookmark error:', error);
        return { success: false, error: error.message };
    }
}
