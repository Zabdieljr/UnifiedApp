// SECURITY: deliberately NOT a 'use server' module. These functions are only called from other
// server code (consultation-actions) and a future cron job; as server actions they were public
// endpoints that let anyone create/cancel reminders and read clients' and experts' emails.
// Do not import this file from client components.

import { adminDb } from '@/firebase/admin';
import { addMinutes, subMinutes, subHours, format, parseISO } from 'date-fns';
import { revalidatePath } from 'next/cache';

/**
 * Consultation Reminder System
 * 
 * Stores scheduled reminders in Firestore that can be processed by a cron job or Cloud Function.
 * Reminder structure:
 * - consultationId: Reference to the consultation
 * - clientId: User to notify
 * - consultantId: Expert to notify
 * - scheduledFor: When the reminder should be sent
 * - type: '24h' | '1h' | '15min'
 * - status: 'pending' | 'sent' | 'cancelled'
 * - createdAt: Timestamp
 */

export interface ConsultationReminder {
    id?: string;
    consultationId: string;
    consultationTopic: string;
    clientId: string;
    clientName: string;
    clientEmail?: string;
    consultantId: string;
    consultantName: string;
    consultantEmail?: string;
    scheduledFor: Date;
    consultationTime: Date;
    type: '24h' | '1h' | '15min';
    status: 'pending' | 'sent' | 'cancelled';
    createdAt?: Date;
}

/**
 * Schedule reminders for a consultation
 * Creates 24h, 1h, and 15min reminders for both client and consultant
 */
export async function scheduleConsultationRemindersAction(
    consultationId: string,
    consultationTime: Date,
    consultationTopic: string,
    client: { id: string; name: string; email?: string },
    consultant: { id: string; name: string; email?: string }
): Promise<{ success: boolean; reminderIds?: string[]; error?: string }> {
    try {
        const reminderIds: string[] = [];
        const now = new Date();

        // Define reminder intervals
        const reminderTypes: { type: '24h' | '1h' | '15min'; subtractFn: (date: Date) => Date }[] = [
            { type: '24h', subtractFn: (d) => subHours(d, 24) },
            { type: '1h', subtractFn: (d) => subHours(d, 1) },
            { type: '15min', subtractFn: (d) => subMinutes(d, 15) },
        ];

        for (const { type, subtractFn } of reminderTypes) {
            const scheduledFor = subtractFn(consultationTime);

            // Only create reminder if it's in the future
            if (scheduledFor > now) {
                const reminder: Omit<ConsultationReminder, 'id'> = {
                    consultationId,
                    consultationTopic,
                    clientId: client.id,
                    clientName: client.name,
                    clientEmail: client.email,
                    consultantId: consultant.id,
                    consultantName: consultant.name,
                    consultantEmail: consultant.email,
                    scheduledFor,
                    consultationTime,
                    type,
                    status: 'pending',
                    createdAt: new Date(),
                };

                const docRef = await adminDb.collection('consultation_reminders').add(reminder);
                reminderIds.push(docRef.id);
                console.log(`[scheduleReminders] Created ${type} reminder: ${docRef.id}`);
            }
        }

        return { success: true, reminderIds };
    } catch (error) {
        console.error('[scheduleReminders] Error:', error);
        return { success: false, error: 'Failed to schedule reminders' };
    }
}

/**
 * Cancel all pending reminders for a consultation
 * Called when a consultation is cancelled or rescheduled
 */
export async function cancelConsultationRemindersAction(
    consultationId: string
): Promise<{ success: boolean; cancelledCount?: number; error?: string }> {
    try {
        const remindersSnapshot = await adminDb
            .collection('consultation_reminders')
            .where('consultationId', '==', consultationId)
            .where('status', '==', 'pending')
            .get();

        const batch = adminDb.batch();
        let count = 0;

        remindersSnapshot.docs.forEach(doc => {
            batch.update(doc.ref, { status: 'cancelled' });
            count++;
        });

        await batch.commit();
        console.log(`[cancelReminders] Cancelled ${count} reminders for consultation: ${consultationId}`);

        return { success: true, cancelledCount: count };
    } catch (error) {
        console.error('[cancelReminders] Error:', error);
        return { success: false, error: 'Failed to cancel reminders' };
    }
}

/**
 * Get pending reminders that are due to be sent
 * This function can be called by a cron job or Cloud Function
 */
export async function getPendingRemindersAction(
    maxReminders: number = 100
): Promise<{ reminders: ConsultationReminder[]; error?: string }> {
    try {
        const now = new Date();

        const snapshot = await adminDb
            .collection('consultation_reminders')
            .where('status', '==', 'pending')
            .where('scheduledFor', '<=', now)
            .limit(maxReminders)
            .get();

        const reminders: ConsultationReminder[] = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                consultationId: data.consultationId,
                consultationTopic: data.consultationTopic,
                clientId: data.clientId,
                clientName: data.clientName,
                clientEmail: data.clientEmail,
                consultantId: data.consultantId,
                consultantName: data.consultantName,
                consultantEmail: data.consultantEmail,
                scheduledFor: data.scheduledFor.toDate(),
                consultationTime: data.consultationTime.toDate(),
                type: data.type,
                status: data.status,
                createdAt: data.createdAt?.toDate(),
            };
        });

        return { reminders };
    } catch (error) {
        console.error('[getPendingReminders] Error:', error);
        return { reminders: [], error: 'Failed to get pending reminders' };
    }
}

/**
 * Mark a reminder as sent
 */
export async function markReminderSentAction(
    reminderId: string
): Promise<{ success: boolean; error?: string }> {
    try {
        await adminDb.collection('consultation_reminders').doc(reminderId).update({
            status: 'sent',
            sentAt: new Date(),
        });

        console.log(`[markReminderSent] Marked reminder as sent: ${reminderId}`);
        return { success: true };
    } catch (error) {
        console.error('[markReminderSent] Error:', error);
        return { success: false, error: 'Failed to mark reminder as sent' };
    }
}

/**
 * Generate email content for a reminder
 * Returns HTML email body
 */
function generateReminderEmailContent(
    reminder: ConsultationReminder,
    recipientType: 'client' | 'consultant'
): { subject: string; html: string } {
    const { type, consultationTopic, consultationTime, clientName, consultantName } = reminder;
    const formattedTime = format(consultationTime, 'EEEE, MMMM do, yyyy \'at\' h:mm a');

    const timeLabel = type === '24h' ? 'tomorrow' : type === '1h' ? 'in 1 hour' : 'in 15 minutes';
    const recipientName = recipientType === 'client' ? clientName : consultantName;
    const counterpartName = recipientType === 'client' ? consultantName : clientName;
    const counterpartLabel = recipientType === 'client' ? 'Expert' : 'Client';

    const subject = `⏰ Reminder: Your consultation is ${timeLabel}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center; }
        .header h1 { color: white; margin: 0; font-size: 24px; }
        .content { background: #f9fafb; padding: 30px; border-radius: 0 0 12px 12px; }
        .card { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .label { color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
        .value { font-size: 16px; font-weight: 600; margin-top: 4px; }
        .cta { display: inline-block; background: #8b5cf6; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; margin-top: 20px; }
        .footer { text-align: center; padding: 20px; color: #9ca3af; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📅 Consultation Reminder</h1>
        </div>
        <div class="content">
            <p>Hi ${recipientName},</p>
            <p>This is a friendly reminder that your consultation is coming up <strong>${timeLabel}</strong>.</p>
            
            <div class="card">
                <div style="margin-bottom: 16px;">
                    <div class="label">Topic</div>
                    <div class="value">${consultationTopic}</div>
                </div>
                <div style="margin-bottom: 16px;">
                    <div class="label">Date & Time</div>
                    <div class="value">${formattedTime}</div>
                </div>
                <div>
                    <div class="label">${counterpartLabel}</div>
                    <div class="value">${counterpartName}</div>
                </div>
            </div>

            <p>Make sure you:</p>
            <ul>
                <li>Have a stable internet connection</li>
                <li>Test your camera and microphone</li>
                <li>Find a quiet space for the call</li>
            </ul>

            <center>
                <a href="#" class="cta">Join Your Consultation</a>
            </center>
        </div>
        <div class="footer">
            <p>You received this email because you have a scheduled consultation.</p>
        </div>
    </div>
</body>
</html>
    `.trim();

    return { subject, html };
}

/**
 * Send a reminder email (placeholder - integrate with your email service)
 * In production, this would integrate with SendGrid, Resend, AWS SES, etc.
 */
export async function sendReminderEmailAction(
    reminder: ConsultationReminder
): Promise<{ success: boolean; error?: string }> {
    try {
        // Generate email content for client
        if (reminder.clientEmail) {
            const { subject, html } = generateReminderEmailContent(reminder, 'client');
            console.log(`[sendReminderEmail] Would send to client: ${reminder.clientEmail}`);
            console.log(`[sendReminderEmail] Subject: ${subject}`);
            // TODO: Integrate with email service
            // await sendEmail({ to: reminder.clientEmail, subject, html });
        }

        // Generate email content for consultant
        if (reminder.consultantEmail) {
            const { subject, html } = generateReminderEmailContent(reminder, 'consultant');
            console.log(`[sendReminderEmail] Would send to consultant: ${reminder.consultantEmail}`);
            console.log(`[sendReminderEmail] Subject: ${subject}`);
            // TODO: Integrate with email service
            // await sendEmail({ to: reminder.consultantEmail, subject, html });
        }

        // Mark reminder as sent
        if (reminder.id) {
            await markReminderSentAction(reminder.id);
        }

        return { success: true };
    } catch (error) {
        console.error('[sendReminderEmail] Error:', error);
        return { success: false, error: 'Failed to send reminder email' };
    }
}

/**
 * Process all pending reminders (for cron job/Cloud Function)
 */
export async function processAllPendingRemindersAction(): Promise<{
    success: boolean;
    sentCount: number;
    errors: string[];
}> {
    const errors: string[] = [];
    let sentCount = 0;

    try {
        const { reminders, error } = await getPendingRemindersAction();

        if (error) {
            return { success: false, sentCount: 0, errors: [error] };
        }

        for (const reminder of reminders) {
            const result = await sendReminderEmailAction(reminder);
            if (result.success) {
                sentCount++;
            } else if (result.error) {
                errors.push(`${reminder.id}: ${result.error}`);
            }
        }

        console.log(`[processReminders] Processed ${sentCount} reminders, ${errors.length} errors`);
        return { success: true, sentCount, errors };
    } catch (error) {
        console.error('[processReminders] Error:', error);
        return { success: false, sentCount, errors: ['Unexpected error processing reminders'] };
    }
}
