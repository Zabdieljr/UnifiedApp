// SECURITY: deliberately NOT a 'use server' module: as server actions anyone could write fake audit-log entries.
// Do not import this file from client components.

/**
 * SECURITY: Immutable Audit Logger
 * 
 * Logs security-relevant events to Firestore for forensic analysis.
 * Events are append-only and timestamped server-side, making them tamper-proof.
 * 
 * Categories:
 * - AUTH: Login attempts, session creation/destruction
 * - ACCESS: Permission denials, admin route access
 * - DATA: Sensitive data modifications
 * - SECURITY: Rate limit hits, suspicious activity
 */

import { adminDb } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';

// ============================================
// Types
// ============================================

export type SecurityEventCategory = 'AUTH' | 'ACCESS' | 'DATA' | 'SECURITY';
export type SecurityEventSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface SecurityEvent {
    category: SecurityEventCategory;
    severity: SecurityEventSeverity;
    action: string;  // e.g., 'LOGIN_FAILED', 'ADMIN_ACCESS', 'ROLE_CHANGED'
    userId?: string;
    targetUserId?: string;  // For actions affecting another user
    ip?: string;
    userAgent?: string;
    metadata?: Record<string, any>;
    success: boolean;
}

interface StoredSecurityEvent extends SecurityEvent {
    timestamp: FieldValue;
    id: string;
}

// ============================================
// Constants
// ============================================

const COLLECTION_NAME = 'security_audit_log';
const MAX_METADATA_SIZE = 5000; // Limit metadata to prevent abuse

// ============================================
// Core logging function
// ============================================

export async function logSecurityEvent(event: SecurityEvent): Promise<void> {
    try {
        // Sanitize metadata to prevent injection or oversized payloads
        let sanitizedMetadata = event.metadata;
        if (sanitizedMetadata) {
            const metadataStr = JSON.stringify(sanitizedMetadata);
            if (metadataStr.length > MAX_METADATA_SIZE) {
                sanitizedMetadata = { truncated: true, originalSize: metadataStr.length };
            }
        }

        const docRef = adminDb.collection(COLLECTION_NAME).doc();

        const storedEvent: StoredSecurityEvent = {
            ...event,
            metadata: sanitizedMetadata,
            timestamp: FieldValue.serverTimestamp(),
            id: docRef.id,
        };

        await docRef.set(storedEvent);
    } catch (error) {
        // Security logging should never throw - fail silently but log to console
        console.error('[SecurityLogger] Failed to log event:', error, event);
    }
}

// ============================================
// Convenience functions for common events
// ============================================

/** Log a failed login attempt */
export async function logLoginFailure(
    email: string,
    ip?: string,
    reason?: string
): Promise<void> {
    await logSecurityEvent({
        category: 'AUTH',
        severity: 'WARNING',
        action: 'LOGIN_FAILED',
        metadata: { email, reason },
        ip,
        success: false,
    });
}

/** Log successful login */
export async function logLoginSuccess(
    userId: string,
    email: string,
    ip?: string
): Promise<void> {
    await logSecurityEvent({
        category: 'AUTH',
        severity: 'INFO',
        action: 'LOGIN_SUCCESS',
        userId,
        metadata: { email },
        ip,
        success: true,
    });
}

/** Log permission denied (403) */
export async function logAccessDenied(
    userId: string,
    resource: string,
    requiredRole?: string
): Promise<void> {
    await logSecurityEvent({
        category: 'ACCESS',
        severity: 'WARNING',
        action: 'ACCESS_DENIED',
        userId,
        metadata: { resource, requiredRole },
        success: false,
    });
}

/** Log admin action */
export async function logAdminAction(
    adminUserId: string,
    action: string,
    targetUserId?: string,
    details?: Record<string, any>
): Promise<void> {
    await logSecurityEvent({
        category: 'ACCESS',
        severity: 'INFO',
        action: `ADMIN_${action}`,
        userId: adminUserId,
        targetUserId,
        metadata: details,
        success: true,
    });
}

/** Log role change (critical security event) */
export async function logRoleChange(
    adminUserId: string,
    targetUserId: string,
    oldRole: string,
    newRole: string
): Promise<void> {
    await logSecurityEvent({
        category: 'DATA',
        severity: 'CRITICAL',
        action: 'ROLE_CHANGED',
        userId: adminUserId,
        targetUserId,
        metadata: { oldRole, newRole },
        success: true,
    });
}

/** Log rate limit hit */
export async function logRateLimitHit(
    userId: string,
    action: string,
    ip?: string
): Promise<void> {
    await logSecurityEvent({
        category: 'SECURITY',
        severity: 'WARNING',
        action: 'RATE_LIMIT_HIT',
        userId,
        metadata: { blockedAction: action },
        ip,
        success: false,
    });
}

/** Log suspicious activity (potential attack) */
export async function logSuspiciousActivity(
    description: string,
    userId?: string,
    ip?: string,
    metadata?: Record<string, any>
): Promise<void> {
    await logSecurityEvent({
        category: 'SECURITY',
        severity: 'CRITICAL',
        action: 'SUSPICIOUS_ACTIVITY',
        userId,
        ip,
        metadata: { description, ...metadata },
        success: false,
    });
}
