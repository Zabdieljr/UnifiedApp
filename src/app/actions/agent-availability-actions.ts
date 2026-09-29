'use server';

import { adminDb } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { requireUser, requirePermission } from '@/lib/security/require-auth';

// ============================================
// Support Agent Availability
// ============================================

export interface SupportAgentStatus {
    isOnline: boolean;
    lastSeen: Date;
    message?: string; // Optional custom message like "Back in 30 minutes"
    agentName?: string;
    agentId?: string;
}

/**
 * Get the current support availability status.
 * Returns the status of any online support agent, or offline if none are available.
 */
export async function getSupportAvailabilityAction(): Promise<{
    status: SupportAgentStatus;
    error?: string;
}> {
    try {
        // First, check if there's a global support status document
        const globalStatusDoc = await adminDb.collection('support_config').doc('availability').get();

        if (globalStatusDoc.exists) {
            const data = globalStatusDoc.data();
            return {
                status: {
                    isOnline: data?.isOnline ?? false,
                    lastSeen: data?.lastSeen?.toDate() || new Date(),
                    message: data?.message,
                    agentName: data?.agentName,
                    agentId: data?.agentId,
                },
            };
        }

        // If no global status, check for any online support agents
        const onlineAgentsSnapshot = await adminDb
            .collection('users')
            .where('role', 'in', ['Admin', 'Advisor', 'Moderator'])
            .where('supportAvailable', '==', true)
            .limit(1)
            .get();

        if (!onlineAgentsSnapshot.empty) {
            const agent = onlineAgentsSnapshot.docs[0].data();
            return {
                status: {
                    isOnline: true,
                    lastSeen: new Date(),
                    agentName: agent.displayName || 'Support Agent',
                    agentId: onlineAgentsSnapshot.docs[0].id,
                },
            };
        }

        // No agents available
        return {
            status: {
                isOnline: false,
                lastSeen: new Date(),
                message: 'Support is currently offline. Leave a message!',
            },
        };
    } catch (error: any) {
        console.error('[getSupportAvailabilityAction] Error:', error);
        return {
            status: { isOnline: false, lastSeen: new Date() },
            error: error.message,
        };
    }
}

/**
 * Set the global support availability status.
 * Used by admins to toggle support on/off.
 */
export async function setSupportAvailabilityAction(idToken: string, params: {
    isOnline: boolean;
    message?: string;
    agentName: string;
}): Promise<{ success: boolean; error?: string }> {
    // SECURITY: support staff only (same permission as the support admin page); agent = caller
    const caller = await requirePermission(idToken, 'Users', 'edit');
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        await adminDb.collection('support_config').doc('availability').set({
            isOnline: params.isOnline,
            lastSeen: FieldValue.serverTimestamp(),
            message: params.message || null,
            agentId: caller.uid,
            agentName: params.agentName,
            updatedAt: FieldValue.serverTimestamp(),
        }, { merge: true });

        console.log(`[Support] Availability set to ${params.isOnline ? 'online' : 'offline'} by ${params.agentName}`);

        return { success: true };
    } catch (error: any) {
        console.error('[setSupportAvailabilityAction] Error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Toggle individual agent's support availability.
 * Used by agents to indicate they're available to help.
 */
export async function toggleAgentAvailabilityAction(
    idToken: string,
    isAvailable: boolean
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        await adminDb.collection('users').doc(userId).update({
            supportAvailable: isAvailable,
            supportLastSeen: FieldValue.serverTimestamp(),
        });

        return { success: true };
    } catch (error: any) {
        console.error('[toggleAgentAvailabilityAction] Error:', error);
        return { success: false, error: error.message };
    }
}
