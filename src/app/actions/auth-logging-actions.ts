'use server';

/**
 * SECURITY: Authentication Logging Actions
 * 
 * Server actions for logging authentication events from client-side Firebase Auth.
 * These should be called from the login page to track attempts.
 */

import { logLoginSuccess, logLoginFailure, logSecurityEvent } from '@/lib/security/security-logger';
import { checkBruteForce, handleThreatResponse } from '@/lib/security/threat-response';
import { checkActionLimit, getClientIp } from '@/lib/security/action-limits';

/**
 * Log a successful login attempt
 */
export async function logLoginSuccessAction(
    userId: string,
    email: string
): Promise<void> {
    try {
        await logLoginSuccess(userId, email);
    } catch (error) {
        console.error('[logLoginSuccessAction] Error:', error);
    }
}

/**
 * Log a failed login attempt and check for brute force
 * Returns true if the user should be challenged (captcha, etc)
 */
export async function logLoginFailureAction(
    email: string,
    errorCode?: string
): Promise<{ shouldChallenge: boolean; isBlocked: boolean }> {
    try {
        // Public endpoint: stop log/alert flooding. Over the limit, skip logging and ask for a challenge.
        if (await checkActionLimit('loginFailureIp', await getClientIp())) {
            return { shouldChallenge: true, isBlocked: false };
        }

        // Log the failure
        await logLoginFailure(email, undefined, errorCode);

        // Check for brute force pattern
        const analysis = await checkBruteForce(undefined, email);

        // Handle threat response (log, notify admins)
        await handleThreatResponse(analysis, undefined);

        return {
            shouldChallenge: analysis.action === 'CHALLENGE',
            isBlocked: analysis.action === 'LOCKOUT' || analysis.action === 'BLOCK',
        };
    } catch (error) {
        console.error('[logLoginFailureAction] Error:', error);
        return { shouldChallenge: false, isBlocked: false };
    }
}

/**
 * Log a logout event
 */
export async function logLogoutAction(userId: string): Promise<void> {
    try {
        await logSecurityEvent({
            category: 'AUTH',
            severity: 'INFO',
            action: 'LOGOUT',
            userId,
            success: true,
        });
    } catch (error) {
        console.error('[logLogoutAction] Error:', error);
    }
}

/**
 * Log account creation
 */
export async function logAccountCreatedAction(
    userId: string,
    email: string
): Promise<void> {
    try {
        await logSecurityEvent({
            category: 'AUTH',
            severity: 'INFO',
            action: 'ACCOUNT_CREATED',
            userId,
            metadata: { email },
            success: true,
        });
    } catch (error) {
        console.error('[logAccountCreatedAction] Error:', error);
    }
}

/**
 * Log password reset request
 */
export async function logPasswordResetAction(email: string): Promise<void> {
    try {
        await logSecurityEvent({
            category: 'AUTH',
            severity: 'INFO',
            action: 'PASSWORD_RESET_REQUESTED',
            metadata: { email },
            success: true,
        });
    } catch (error) {
        console.error('[logPasswordResetAction] Error:', error);
    }
}
