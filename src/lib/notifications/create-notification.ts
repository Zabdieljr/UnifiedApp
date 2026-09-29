// SECURITY: server-only helper, deliberately NOT a 'use server' module. As a server action,
// createNotificationAction let anyone send any notification to any user (phishing). Server code
// (other actions) imports it from here; the browser can't call it.

import { adminDb } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import type { NotificationType, NotificationPriority } from '@/types/notifications';

export interface CreateNotificationInput {
    userId: string;  // Target user who receives the notification
    type: NotificationType;
    priority?: NotificationPriority;
    title: string;
    message: string;
    actorId?: string;
    actorName?: string;
    actorPhotoURL?: string;
    actionUrl?: string;
    metadata?: Record<string, any>;
}

export async function createNotificationAction(input: CreateNotificationInput) {
    try {
        if (!input.userId) {
            return { error: 'User ID is required' };
        }

        const notificationsRef = adminDb.collection(`users/${input.userId}/notifications`);

        const notificationData = {
            type: input.type,
            priority: input.priority || 'medium',
            title: input.title,
            message: input.message,
            timestamp: FieldValue.serverTimestamp(),
            isRead: false,
            isArchived: false,
            ...(input.actorId && { actorId: input.actorId }),
            ...(input.actorName && { actorName: input.actorName }),
            ...(input.actorPhotoURL && { actorPhotoURL: input.actorPhotoURL }),
            ...(input.actionUrl && { actionUrl: input.actionUrl }),
            ...(input.metadata && { metadata: input.metadata }),
        };

        const docRef = await notificationsRef.add(notificationData);

        return { success: true, notificationId: docRef.id };
    } catch (error: any) {
        console.error('[createNotificationAction] Error:', error);
        return { error: error.message || 'Failed to create notification' };
    }
}
