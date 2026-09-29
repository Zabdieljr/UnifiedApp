'use server';

import { z } from 'zod';
import { adminDb } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import { createNotificationAction } from '@/lib/notifications/create-notification';
import {
    sendSupportNotificationToAdminAction,
    sendSupportConfirmationToUserAction,
} from './email-actions';
import { requirePermission } from '@/lib/security/require-auth';
import { checkActionLimit, getClientIp } from '@/lib/security/action-limits';

// ============================================
// Zod Schemas
// ============================================

const contactFormSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters.'),
    email: z.string().email('Please enter a valid email address.'),
    subject: z.string().min(5, 'Subject must be at least 5 characters.'),
    message: z.string().min(10, 'Message must be at least 10 characters.'),
});

export type ContactFormInput = z.infer<typeof contactFormSchema>;

// ============================================
// Server Actions
// ============================================

/**
 * Submits a contact form request.
 * Saves to Firestore `support_requests` collection.
 * Sends email notifications to admin and user.
 */
export async function submitContactFormAction(data: ContactFormInput) {
    try {
        const validatedFields = contactFormSchema.safeParse(data);

        if (!validatedFields.success) {
            const errors = validatedFields.error.flatten().fieldErrors;
            return {
                error: Object.values(errors).flat().join(', ') || 'Invalid form data.',
            };
        }

        // Public form that sends email: limit per IP, plus a global cap (IPs can be spoofed)
        const limited =
            (await checkActionLimit('contactFormIp', await getClientIp())) ||
            (await checkActionLimit('contactFormGlobal', 'global'));
        if (limited) return { error: limited };

        const { name, email, subject, message } = validatedFields.data;

        const docRef = await adminDb.collection('support_requests').add({
            name,
            email,
            subject,
            message,
            status: 'pending', // pending, in_progress, resolved, closed
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
        });

        console.log(`[Support Request] New request from ${name} (${email}): ${subject}`);

        // Send email notifications (fire and forget - don't block on email delivery)
        Promise.all([
            sendSupportNotificationToAdminAction({
                name,
                email,
                subject,
                message,
                requestId: docRef.id,
            }),
            sendSupportConfirmationToUserAction({
                name,
                email,
                subject,
                requestId: docRef.id,
            }),
        ]).catch(err => console.error('[Email] Failed to send notifications:', err));

        revalidatePath('/admin/support');

        return { success: true, id: docRef.id };
    } catch (error: any) {
        console.error('[submitContactFormAction] Error:', error);
        return { error: error.message || 'Failed to submit contact form.' };
    }
}


/**
 * Get all support requests (for admin panel).
 */
export async function getSupportRequestsAction(idToken: string, limitCount: number = 50) {
    // SECURITY: support requests contain private messages and emails (support staff only)
    const caller = await requirePermission(idToken, 'Users', 'view');
    if ('error' in caller) return { error: caller.error };
    try {
        const snapshot = await adminDb
            .collection('support_requests')
            .orderBy('createdAt', 'desc')
            .limit(limitCount)
            .get();

        const requests = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date(),
            updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        }));

        return { requests };
    } catch (error: any) {
        console.error('[getSupportRequestsAction] Error:', error);
        return { error: error.message || 'Failed to fetch support requests.' };
    }
}

/**
 * Update support request status.
 */
export async function updateSupportRequestStatusAction(
    idToken: string,
    requestId: string,
    status: 'pending' | 'in_progress' | 'resolved' | 'closed'
) {
    const caller = await requirePermission(idToken, 'Users', 'edit');
    if ('error' in caller) return { error: caller.error };
    try {
        if (!requestId) {
            return { error: 'Request ID is required.' };
        }

        await adminDb.collection('support_requests').doc(requestId).update({
            status,
            updatedAt: FieldValue.serverTimestamp(),
        });

        revalidatePath('/admin/support');
        return { success: true };
    } catch (error: any) {
        console.error('[updateSupportRequestStatusAction] Error:', error);
        return { error: error.message || 'Failed to update request status.' };
    }
}

/**
 * Add a reply to a support request (admin only).
 */
export async function addSupportReplyAction(
    requestId: string,
    idToken: string,
    adminName: string,
    content: string
) {
    // SECURITY: replies are signed by the verified support staff member
    const caller = await requirePermission(idToken, 'Users', 'edit');
    if ('error' in caller) return { error: caller.error };
    const adminId = caller.uid;
    try {
        if (!requestId || !content.trim()) {
            return { error: 'Request ID and content are required.' };
        }

        const replyRef = adminDb
            .collection('support_requests')
            .doc(requestId)
            .collection('replies')
            .doc();

        await replyRef.set({
            id: replyRef.id,
            adminId,
            adminName,
            content: content.trim(),
            timestamp: FieldValue.serverTimestamp(),
        });

        await adminDb.collection('support_requests').doc(requestId).update({
            updatedAt: FieldValue.serverTimestamp(),
            lastReplyAt: FieldValue.serverTimestamp(),
            lastReplyBy: adminName,
            status: 'in_progress',
        });

        return { success: true };
    } catch (error: any) {
        console.error('[addSupportReplyAction] Error:', error);
        return { error: error.message || 'Failed to add reply.' };
    }
}

/**
 * Record a guided tour start event for analytics.
 */
export async function recordGuidedTourStartAction(userId?: string) {
    try {
        await adminDb.collection('analytics_events').add({
            eventType: 'guided_tour_started',
            userId: userId || 'anonymous',
            timestamp: FieldValue.serverTimestamp(),
        });

        return { success: true };
    } catch (error: any) {
        console.error('[recordGuidedTourStartAction] Error:', error);
        return { error: error.message || 'Failed to record tour event.' };
    }
}
