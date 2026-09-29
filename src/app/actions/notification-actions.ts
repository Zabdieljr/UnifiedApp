'use server';

import { adminDb } from '@/firebase/admin';
import { revalidatePath } from 'next/cache';
import { FieldValue } from 'firebase-admin/firestore';
import type { NotificationType, NotificationPriority } from '@/types/notifications';

// ============================================
// Types for Server Actions
// ============================================

// createNotificationAction moved to '@/lib/notifications/create-notification' (server-only).
export type { CreateNotificationInput } from '@/lib/notifications/create-notification';
import { requireUser, requireRole } from '@/lib/security/require-auth';
import { createNotificationAction } from '@/lib/notifications/create-notification';

export interface NotificationDoc {
    id: string;
    type: NotificationType;
    priority: NotificationPriority;
    title: string;
    message: string;
    timestamp: Date;
    isRead: boolean;
    isArchived: boolean;
    actorId?: string;
    actorName?: string;
    actorPhotoURL?: string;
    actionUrl?: string;
    metadata?: Record<string, any>;
}

// ============================================
// Server Actions
// ============================================


/**
 * Fetches notifications for a user.
 */
export async function getNotificationsAction(idToken: string, limitCount: number = 50) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const userId = caller.uid;
    try {
        if (!userId) {
            return { error: 'User ID is required' };
        }

        const notificationsRef = adminDb
            .collection(`users/${userId}/notifications`)
            .where('isArchived', '==', false)
            .orderBy('timestamp', 'desc')
            .limit(limitCount);

        const snapshot = await notificationsRef.get();

        const notifications: NotificationDoc[] = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                type: data.type,
                priority: data.priority || 'medium',
                title: data.title,
                message: data.message,
                timestamp: data.timestamp?.toDate() || new Date(),
                isRead: data.isRead || false,
                isArchived: data.isArchived || false,
                actorId: data.actorId,
                actorName: data.actorName,
                actorPhotoURL: data.actorPhotoURL,
                actionUrl: data.actionUrl,
                metadata: data.metadata,
            };
        });

        return { notifications };
    } catch (error: any) {
        console.error('[getNotificationsAction] Error:', error);
        return { error: error.message || 'Failed to fetch notifications' };
    }
}

/**
 * Marks a single notification as read.
 */
export async function markNotificationReadAction(idToken: string, notificationId: string) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const userId = caller.uid;
    try {
        if (!userId || !notificationId) {
            return { error: 'User ID and Notification ID are required' };
        }

        const notificationRef = adminDb.doc(`users/${userId}/notifications/${notificationId}`);
        await notificationRef.update({ isRead: true });

        revalidatePath('/notifications');
        return { success: true };
    } catch (error: any) {
        console.error('[markNotificationReadAction] Error:', error);
        return { error: error.message || 'Failed to mark notification as read' };
    }
}

/**
 * Marks all unread notifications as read.
 */
export async function markAllNotificationsReadAction(idToken: string) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const userId = caller.uid;
    try {
        if (!userId) {
            return { error: 'User ID is required' };
        }

        const notificationsRef = adminDb
            .collection(`users/${userId}/notifications`)
            .where('isRead', '==', false);

        const snapshot = await notificationsRef.get();

        if (snapshot.empty) {
            return { success: true, count: 0 };
        }

        const batch = adminDb.batch();
        snapshot.docs.forEach(doc => {
            batch.update(doc.ref, { isRead: true });
        });
        await batch.commit();

        revalidatePath('/notifications');
        return { success: true, count: snapshot.size };
    } catch (error: any) {
        console.error('[markAllNotificationsReadAction] Error:', error);
        return { error: error.message || 'Failed to mark all as read' };
    }
}

/**
 * Archives (soft deletes) a notification.
 */
export async function archiveNotificationAction(idToken: string, notificationId: string) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const userId = caller.uid;
    try {
        if (!userId || !notificationId) {
            return { error: 'User ID and Notification ID are required' };
        }

        const notificationRef = adminDb.doc(`users/${userId}/notifications/${notificationId}`);
        await notificationRef.update({ isArchived: true });

        revalidatePath('/notifications');
        return { success: true };
    } catch (error: any) {
        console.error('[archiveNotificationAction] Error:', error);
        return { error: error.message || 'Failed to archive notification' };
    }
}

/**
 * Clears (archives) all notifications.
 */
export async function clearAllNotificationsAction(idToken: string) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const userId = caller.uid;
    try {
        if (!userId) {
            return { error: 'User ID is required' };
        }

        const notificationsRef = adminDb
            .collection(`users/${userId}/notifications`)
            .where('isArchived', '==', false);

        const snapshot = await notificationsRef.get();

        if (snapshot.empty) {
            return { success: true, count: 0 };
        }

        const batch = adminDb.batch();
        snapshot.docs.forEach(doc => {
            batch.update(doc.ref, { isArchived: true });
        });
        await batch.commit();

        revalidatePath('/notifications');
        return { success: true, count: snapshot.size };
    } catch (error: any) {
        console.error('[clearAllNotificationsAction] Error:', error);
        return { error: error.message || 'Failed to clear notifications' };
    }
}

/**
 * Gets the unread notification count for a user.
 */
export async function getUnreadNotificationCountAction(idToken: string) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { count: 0 };
    const userId = caller.uid;
    try {
        if (!userId) {
            return { count: 0 };
        }

        const notificationsRef = adminDb
            .collection(`users/${userId}/notifications`)
            .where('isRead', '==', false)
            .where('isArchived', '==', false);

        const snapshot = await notificationsRef.count().get();

        return { count: snapshot.data().count };
    } catch (error: any) {
        console.error('[getUnreadNotificationCountAction] Error:', error);
        return { count: 0 };
    }
}

/**
 * Creates a test notification for development/demo purposes.
 */
export async function createTestNotificationAction(idToken: string, userId: string, type: NotificationType = 'system') {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    try {
        if (!userId) {
            return { error: 'User ID is required' };
        }

        const result = await createNotificationAction({
            userId,
            type,
            priority: 'medium',
            title: `Test ${type.replace(/_/g, ' ')} notification`,
            message: `This is a test notification of type "${type}" created at ${new Date().toLocaleTimeString()}.`,
            actionUrl: '/notifications',
        });

        revalidatePath('/notifications');
        return result;
    } catch (error: any) {
        console.error('[createTestNotificationAction] Error:', error);
        return { error: error.message || 'Failed to create test notification' };
    }
}
