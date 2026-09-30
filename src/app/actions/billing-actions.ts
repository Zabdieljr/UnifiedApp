'use server';

/**
 * Billing Server Actions
 *
 * Provides user count data for the billing dashboard.
 * Admin-only actions.
 */

import { adminDb, adminAuth } from '@/firebase/admin';

// ============================================
// Helpers
// ============================================

async function verifyAdmin(idToken: string): Promise<boolean> {
    try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        const claims = decoded as any;
        if (claims.isAdmin === true || claims.role === 'Admin') return true;
        const userDoc = await adminDb.doc(`users/${decoded.uid}`).get();
        return userDoc.exists && userDoc.data()?.role === 'Admin';
    } catch {
        return false;
    }
}

// ============================================
// Server Actions
// ============================================

/**
 * Gets the count of active (non-pending, non-archived) users
 * and the total count of all user documents.
 */
export async function getActiveUserCountAction(idToken: string) {
    try {
        if (!(await verifyAdmin(idToken))) {
            return { error: 'Unauthorized. Admin role required.' };
        }

        // Total count. AI agents (users/agent-*, isAgent: true) are not people and are never billed.
        const [totalSnapshot, agentSnapshot] = await Promise.all([
            adminDb.collection('users').count().get(),
            adminDb.collection('users').where('isAgent', '==', true).count().get(),
        ]);
        const totalCount = totalSnapshot.data().count - agentSnapshot.data().count;

        // Active: exclude 'pending' and any archived users
        // We count all users whose role is NOT 'pending'
        // Since Firestore doesn't support "not equal" in count, we count pending and subtract
        const pendingSnapshot = await adminDb
            .collection('users')
            .where('role', '==', 'pending')
            .count()
            .get();
        const pendingCount = pendingSnapshot.data().count;

        // Check for archived users
        let archivedCount = 0;
        try {
            const archivedSnapshot = await adminDb
                .collection('users')
                .where('status', '==', 'archived')
                .count()
                .get();
            archivedCount = archivedSnapshot.data().count;
        } catch {
            // 'status' field may not exist — that's fine
        }

        const activeCount = totalCount - pendingCount - archivedCount;

        return { activeCount, totalCount, pendingCount, archivedCount };
    } catch (error: any) {
        console.error('[getActiveUserCountAction] Error:', error);
        return { error: error.message || 'Failed to get user counts' };
    }
}

/**
 * Gets a breakdown of user counts grouped by role.
 */
export async function getUserCountsByRoleAction(idToken: string) {
    try {
        if (!(await verifyAdmin(idToken))) {
            return { error: 'Unauthorized. Admin role required.' };
        }

        // Fetch all users — just the role field
        const snapshot = await adminDb.collection('users').select('role', 'isAgent').get();

        const roleCounts: Record<string, number> = {};
        snapshot.docs.forEach(doc => {
            if (doc.get('isAgent') === true) return; // AI agents aren't billable members
            const role = doc.data().role || 'unknown';
            roleCounts[role] = (roleCounts[role] || 0) + 1;
        });

        return { roleCounts };
    } catch (error: any) {
        console.error('[getUserCountsByRoleAction] Error:', error);
        return { error: error.message || 'Failed to get role counts' };
    }
}
