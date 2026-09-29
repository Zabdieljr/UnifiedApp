'use server';

/**
 * Security Dashboard Actions
 * Admin-only actions to view and manage the security audit log
 */

import { adminDb } from '@/firebase/admin';
import { SecurityEventCategory, SecurityEventSeverity } from '@/lib/security/security-logger';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

export interface SecurityLogEntry {
    id: string;
    category: SecurityEventCategory;
    severity: SecurityEventSeverity;
    action: string;
    userId?: string;
    targetUserId?: string;
    ip?: string;
    userAgent?: string;
    metadata?: Record<string, any>;
    success: boolean;
    timestamp: Date;
}

export interface SecurityLogFilters {
    category?: SecurityEventCategory;
    severity?: SecurityEventSeverity;
    userId?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
}

/**
 * Get security audit log entries (Admin only)
 */
export async function getSecurityLogsAction(
    idToken: string,
    filters?: SecurityLogFilters,
    limit: number = 50
): Promise<{ logs: SecurityLogEntry[]; error?: string }> {
    const caller = await requirePermission(idToken, 'SecurityCenter', 'view');
    if ('error' in caller) return { logs: [], error: caller.error };
    try {
        let query = adminDb.collection('security_audit_log')
            .orderBy('timestamp', 'desc')
            .limit(limit);

        // Apply filters if provided
        if (filters?.category) {
            query = query.where('category', '==', filters.category);
        }
        if (filters?.severity) {
            query = query.where('severity', '==', filters.severity);
        }
        if (filters?.userId) {
            query = query.where('userId', '==', filters.userId);
        }

        const snapshot = await query.get();

        const logs: SecurityLogEntry[] = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                category: data.category,
                severity: data.severity,
                action: data.action,
                userId: data.userId,
                targetUserId: data.targetUserId,
                ip: data.ip,
                userAgent: data.userAgent,
                metadata: data.metadata,
                success: data.success,
                timestamp: data.timestamp?.toDate() || new Date(),
            };
        });

        return { logs };
    } catch (error: any) {
        console.error('[getSecurityLogsAction] Error:', error);
        return { logs: [], error: error.message };
    }
}

/**
 * Get security statistics (Admin only)
 */
export async function getSecurityStatsAction(idToken: string): Promise<{
    totalEvents: number;
    criticalCount: number;
    warningCount: number;
    byCategory: Record<string, number>;
    recentActivity: SecurityLogEntry[];
    error?: string;
}> {
    const caller = await requirePermission(idToken, 'SecurityCenter', 'view');
    if ('error' in caller) throw new Error(caller.error);
    try {
        // Get last 100 events for stats
        const snapshot = await adminDb.collection('security_audit_log')
            .orderBy('timestamp', 'desc')
            .limit(100)
            .get();

        let criticalCount = 0;
        let warningCount = 0;
        const byCategory: Record<string, number> = {};

        snapshot.docs.forEach(doc => {
            const data = doc.data();

            if (data.severity === 'CRITICAL') criticalCount++;
            if (data.severity === 'WARNING') warningCount++;

            byCategory[data.category] = (byCategory[data.category] || 0) + 1;
        });

        // Get recent 5 critical/warning events
        const recentActivity = snapshot.docs
            .filter(doc => doc.data().severity !== 'INFO')
            .slice(0, 5)
            .map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    category: data.category,
                    severity: data.severity,
                    action: data.action,
                    userId: data.userId,
                    success: data.success,
                    timestamp: data.timestamp?.toDate() || new Date(),
                } as SecurityLogEntry;
            });

        return {
            totalEvents: snapshot.size,
            criticalCount,
            warningCount,
            byCategory,
            recentActivity,
        };
    } catch (error: any) {
        console.error('[getSecurityStatsAction] Error:', error);
        return {
            totalEvents: 0,
            criticalCount: 0,
            warningCount: 0,
            byCategory: {},
            recentActivity: [],
            error: error.message,
        };
    }
}
