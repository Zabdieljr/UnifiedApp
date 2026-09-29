// SECURITY: deliberately NOT a 'use server' module. As server actions these were an open email
// relay (anyone could send any email through the app's Resend account). Only server code
// (support-actions) imports them. Do not import this file from client components.

import { Resend } from 'resend';

// Lazy initialization - only create Resend instance when needed
let resendInstance: Resend | null = null;

function getResend(): Resend | null {
    if (!process.env.RESEND_API_KEY) {
        return null;
    }
    if (!resendInstance) {
        resendInstance = new Resend(process.env.RESEND_API_KEY);
    }
    return resendInstance;
}

// Default sender - should be a verified domain in Resend
const DEFAULT_FROM = process.env.RESEND_FROM_EMAIL || 'Support <support@yourdomain.com>';

interface SendEmailParams {
    to: string | string[];
    subject: string;
    html: string;
    text?: string;
    from?: string;
    replyTo?: string;
}

/**
 * Send an email using Resend
 */
export async function sendEmailAction(params: SendEmailParams) {
    const resend = getResend();

    if (!resend) {
        console.warn('[Email] RESEND_API_KEY not configured - email not sent');
        return { success: false, error: 'Email service not configured' };
    }

    try {
        const { data, error } = await resend.emails.send({
            from: params.from || DEFAULT_FROM,
            to: params.to,
            subject: params.subject,
            html: params.html,
            text: params.text,
            replyTo: params.replyTo,
        });

        if (error) {
            console.error('[Email] Failed to send:', error);
            return { success: false, error: error.message };
        }

        console.log('[Email] Sent successfully:', data?.id);
        return { success: true, messageId: data?.id };
    } catch (error: any) {
        console.error('[Email] Error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Send support request notification to admin
 */
export async function sendSupportNotificationToAdminAction(request: {
    name: string;
    email: string;
    subject: string;
    message: string;
    requestId: string;
}) {
    const adminEmail = process.env.SUPPORT_ADMIN_EMAIL || 'admin@yourdomain.com';

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .card { background: white; border-radius: 12px; padding: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
            .header { color: #10b981; font-size: 24px; font-weight: 600; margin-bottom: 16px; }
            .label { color: #6b7280; font-size: 12px; text-transform: uppercase; font-weight: 600; margin-top: 16px; }
            .value { color: #111827; font-size: 16px; margin-top: 4px; }
            .message-box { background: #f9fafb; border-radius: 8px; padding: 16px; margin-top: 16px; white-space: pre-wrap; }
            .footer { text-align: center; color: #9ca3af; font-size: 12px; margin-top: 24px; }
            .button { display: inline-block; background: #10b981; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500; margin-top: 16px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="card">
                <div class="header">📩 New Support Request</div>
                
                <div class="label">From</div>
                <div class="value">${request.name} &lt;${request.email}&gt;</div>
                
                <div class="label">Subject</div>
                <div class="value">${request.subject}</div>
                
                <div class="label">Message</div>
                <div class="message-box">${request.message}</div>
                
                <div class="label">Request ID</div>
                <div class="value" style="font-family: monospace; font-size: 14px;">${request.requestId}</div>
                
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/admin/support" class="button">
                    View in Dashboard
                </a>
            </div>
            <div class="footer">
                This is an automated notification from your support system.
            </div>
        </div>
    </body>
    </html>
    `;

    return sendEmailAction({
        to: adminEmail,
        subject: `[Support] ${request.subject}`,
        html,
        replyTo: request.email,
    });
}

/**
 * Send confirmation email to user who submitted support request
 */
export async function sendSupportConfirmationToUserAction(request: {
    name: string;
    email: string;
    subject: string;
    requestId: string;
}) {
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .card { background: white; border-radius: 12px; padding: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
            .header { color: #10b981; font-size: 24px; font-weight: 600; margin-bottom: 16px; }
            .text { color: #374151; font-size: 16px; line-height: 1.6; }
            .highlight { background: #f0fdf4; border-left: 4px solid #10b981; padding: 16px; border-radius: 8px; margin: 16px 0; }
            .footer { text-align: center; color: #9ca3af; font-size: 12px; margin-top: 24px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="card">
                <div class="header">✅ We've Received Your Message</div>
                
                <p class="text">Hi ${request.name},</p>
                
                <p class="text">
                    Thank you for reaching out! We've received your support request and our team will get back to you as soon as possible.
                </p>
                
                <div class="highlight">
                    <strong>Subject:</strong> ${request.subject}<br>
                    <strong>Reference ID:</strong> ${request.requestId}
                </div>
                
                <p class="text">
                    Please keep this reference ID for your records. Typical response time is within 24-48 hours during business days.
                </p>
                
                <p class="text">
                    Best regards,<br>
                    The Support Team
                </p>
            </div>
            <div class="footer">
                This email was sent because you submitted a support request. If you didn't do this, please ignore this email.
            </div>
        </div>
    </body>
    </html>
    `;

    return sendEmailAction({
        to: request.email,
        subject: `Re: ${request.subject} - We've received your message`,
        html,
    });
}
