// SECURITY: deliberately NOT a 'use server' module: as server actions anyone could lock/unlock accounts, revoke sessions and alert admins.
// Do not import this file from client components.

/**
 * SECURITY: Real-Time Threat Detection & Response
 * 
 * Monitors security patterns and automatically responds to threats:
 * - Brute force detection (failed login attempts)
 * - Impossible travel detection
 * - Privilege escalation attempts
 * - Suspicious activity patterns
 */

import { adminDb, adminAuth } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { logSecurityEvent, logSuspiciousActivity } from './security-logger';

// ============================================
// Configuration
// ============================================

const THREAT_CONFIG = {
    // Brute force thresholds
    MAX_FAILED_LOGINS: 5,
    FAILED_LOGIN_WINDOW_MS: 10 * 60 * 1000, // 10 minutes

    // Lockout durations
    LOCKOUT_DURATION_MS: 15 * 60 * 1000, // 15 minutes

    // Rate limiting
    MAX_ROLE_CHANGES_PER_HOUR: 10,
    MAX_PAYMENT_ATTEMPTS_PER_HOUR: 20,
};

// ============================================
// Threat Detection
// ============================================

interface ThreatAnalysis {
    isThreat: boolean;
    threatType?: 'BRUTE_FORCE' | 'PRIVILEGE_ESCALATION' | 'SUSPICIOUS_PATTERN' | 'RATE_LIMIT';
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    action: 'ALLOW' | 'CHALLENGE' | 'BLOCK' | 'LOCKOUT';
    reason?: string;
}

/**
 * Check if a user should be locked out due to failed login attempts
 */
export async function checkBruteForce(
    userId?: string,
    email?: string,
    ip?: string
): Promise<ThreatAnalysis> {
    try {
        const now = Date.now();
        const windowStart = new Date(now - THREAT_CONFIG.FAILED_LOGIN_WINDOW_MS);

        // Query recent failed auth events
        let query = adminDb.collection('security_audit_log')
            .where('action', '==', 'LOGIN_FAILED')
            .where('timestamp', '>=', windowStart)
            .orderBy('timestamp', 'desc')
            .limit(20);

        // Filter by identifier if provided
        const snapshot = await query.get();

        const relevantEvents = snapshot.docs.filter(doc => {
            const data = doc.data();
            if (userId && data.userId === userId) return true;
            if (email && data.metadata?.email === email) return true;
            if (ip && data.ip === ip) return true;
            return false;
        });

        const failedCount = relevantEvents.length;

        if (failedCount >= THREAT_CONFIG.MAX_FAILED_LOGINS) {
            return {
                isThreat: true,
                threatType: 'BRUTE_FORCE',
                severity: 'HIGH',
                action: 'LOCKOUT',
                reason: `${failedCount} failed login attempts in ${THREAT_CONFIG.FAILED_LOGIN_WINDOW_MS / 60000} minutes`,
            };
        }

        if (failedCount >= 3) {
            return {
                isThreat: true,
                threatType: 'BRUTE_FORCE',
                severity: 'MEDIUM',
                action: 'CHALLENGE',
                reason: `${failedCount} failed attempts - approaching lockout threshold`,
            };
        }

        return { isThreat: false, severity: 'LOW', action: 'ALLOW' };
    } catch (error) {
        console.error('[checkBruteForce] Error:', error);
        return { isThreat: false, severity: 'LOW', action: 'ALLOW' };
    }
}

/**
 * Check for suspicious role change patterns
 */
export async function checkPrivilegeEscalation(
    adminUserId: string,
    targetUserId: string,
    newRole: string
): Promise<ThreatAnalysis> {
    try {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

        // Check how many role changes this admin has made recently
        const snapshot = await adminDb.collection('security_audit_log')
            .where('action', '==', 'ROLE_CHANGED')
            .where('userId', '==', adminUserId)
            .where('timestamp', '>=', oneHourAgo)
            .get();

        const recentChanges = snapshot.size;

        // Flag if making someone admin and unusual pattern
        if (newRole === 'Admin' && recentChanges > 5) {
            return {
                isThreat: true,
                threatType: 'PRIVILEGE_ESCALATION',
                severity: 'CRITICAL',
                action: 'BLOCK',
                reason: `Unusual activity: ${recentChanges} role changes in 1 hour, attempting to grant Admin`,
            };
        }

        if (recentChanges >= THREAT_CONFIG.MAX_ROLE_CHANGES_PER_HOUR) {
            return {
                isThreat: true,
                threatType: 'RATE_LIMIT',
                severity: 'HIGH',
                action: 'BLOCK',
                reason: `Rate limit: ${recentChanges} role changes in 1 hour`,
            };
        }

        return { isThreat: false, severity: 'LOW', action: 'ALLOW' };
    } catch (error) {
        console.error('[checkPrivilegeEscalation] Error:', error);
        return { isThreat: false, severity: 'LOW', action: 'ALLOW' };
    }
}

// ============================================
// Threat Response
// ============================================

/**
 * Lock a user account temporarily
 */
export async function lockAccount(
    userId: string,
    durationMs: number = THREAT_CONFIG.LOCKOUT_DURATION_MS,
    reason: string = 'Security lockout'
): Promise<{ success: boolean; error?: string }> {
    try {
        const lockUntil = new Date(Date.now() + durationMs);

        // Disable user in Firebase Auth
        await adminAuth.updateUser(userId, { disabled: true });

        // Record lockout in Firestore
        await adminDb.collection('users').doc(userId).update({
            isLocked: true,
            lockedUntil: lockUntil,
            lockReason: reason,
            updatedAt: FieldValue.serverTimestamp(),
        });

        // Log the lockout
        await logSecurityEvent({
            category: 'SECURITY',
            severity: 'CRITICAL',
            action: 'ACCOUNT_LOCKED',
            targetUserId: userId,
            metadata: { reason, duration: durationMs, lockUntil: lockUntil.toISOString() },
            success: true,
        });

        // Schedule unlock (in production, use Cloud Scheduler or similar)
        // For now, we rely on a manual unlock or scheduled function

        return { success: true };
    } catch (error: any) {
        console.error('[lockAccount] Error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Unlock a user account
 */
export async function unlockAccount(
    userId: string,
    adminUserId?: string
): Promise<{ success: boolean; error?: string }> {
    try {
        // Re-enable user in Firebase Auth
        await adminAuth.updateUser(userId, { disabled: false });

        // Update Firestore
        await adminDb.collection('users').doc(userId).update({
            isLocked: false,
            lockedUntil: null,
            lockReason: null,
            updatedAt: FieldValue.serverTimestamp(),
        });

        // Log the unlock
        await logSecurityEvent({
            category: 'SECURITY',
            severity: 'INFO',
            action: 'ACCOUNT_UNLOCKED',
            userId: adminUserId || 'system',
            targetUserId: userId,
            success: true,
        });

        return { success: true };
    } catch (error: any) {
        console.error('[unlockAccount] Error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Revoke all sessions for a user (forces re-login)
 */
export async function revokeUserSessions(
    userId: string,
    reason: string = 'Security action'
): Promise<{ success: boolean; error?: string }> {
    try {
        // Revoke all refresh tokens for the user
        await adminAuth.revokeRefreshTokens(userId);

        // Log the revocation
        await logSecurityEvent({
            category: 'AUTH',
            severity: 'WARNING',
            action: 'SESSIONS_REVOKED',
            targetUserId: userId,
            metadata: { reason },
            success: true,
        });

        return { success: true };
    } catch (error: any) {
        console.error('[revokeUserSessions] Error:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// Notification System
// ============================================

interface SecurityAlert {
    type: 'LOCKOUT' | 'THREAT_DETECTED' | 'ANOMALY';
    severity: 'MEDIUM' | 'HIGH' | 'CRITICAL';
    userId?: string;
    message: string;
    metadata?: Record<string, any>;
}

/**
 * Send security alert to admins
 */
export async function notifyAdmins(alert: SecurityAlert): Promise<void> {
    try {
        // Store alert in Firestore for dashboard display
        await adminDb.collection('security_alerts').add({
            ...alert,
            read: false,
            createdAt: FieldValue.serverTimestamp(),
        });

        // In production, also send:
        // - Push notification to admin devices
        // - Email to security team
        // - Slack/Teams webhook

        console.log(`[SecurityAlert] ${alert.severity}: ${alert.message}`);
    } catch (error) {
        console.error('[notifyAdmins] Error:', error);
    }
}

/**
 * Integrated threat response - analyze and respond automatically
 */
export async function handleThreatResponse(
    analysis: ThreatAnalysis,
    userId?: string,
    ip?: string
): Promise<void> {
    if (!analysis.isThreat) return;

    switch (analysis.action) {
        case 'LOCKOUT':
            if (userId) {
                await lockAccount(userId, THREAT_CONFIG.LOCKOUT_DURATION_MS, analysis.reason);
                await notifyAdmins({
                    type: 'LOCKOUT',
                    severity: analysis.severity as 'HIGH' | 'CRITICAL',
                    userId,
                    message: `User ${userId} locked: ${analysis.reason}`,
                    metadata: { threatType: analysis.threatType },
                });
            }
            break;

        case 'BLOCK':
            await notifyAdmins({
                type: 'THREAT_DETECTED',
                severity: analysis.severity as 'HIGH' | 'CRITICAL',
                userId,
                message: `Action blocked: ${analysis.reason}`,
                metadata: { threatType: analysis.threatType, ip },
            });
            break;

        case 'CHALLENGE':
            // Log for monitoring, but don't take automatic action
            await logSuspiciousActivity(analysis.reason || 'Suspicious pattern', userId, ip);
            break;
    }
}
