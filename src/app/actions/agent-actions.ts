'use server';

import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/firebase/admin';
import { requireRole } from '@/lib/security/require-auth';
import { checkActionLimit } from '@/lib/security/action-limits';
import { AGENTS, AgentId, agentUid, isAgentId } from '@/lib/agents/definitions';
import { ensureAgentProfile, friendlyError, runAgent, setAgentPresence } from '@/lib/agents/run-agent';

export interface AgentStatus {
    id: AgentId;
    enabled: boolean;
    uid: string;
    lastRunAt: string | null;
    lastSummary: string | null;
    lastOk: boolean | null;
    runCount: number;
}

export interface AgentActivity {
    id: string;
    agentId: AgentId;
    ok: boolean;
    summary: string;
    link: string | null;
    checks: { name: string; ok: boolean; detail: string }[] | null;
    createdAt: string | null;
}

const iso = (v: any): string | null => (v?.toDate ? v.toDate().toISOString() : null);

/** Status of every agent (Admin only). */
export async function listAgentsAction(idToken: string): Promise<{ agents?: AgentStatus[]; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    try {
        const snaps = await Promise.all(AGENTS.map(a => adminDb.doc(`agents/${a.id}`).get()));
        return {
            agents: AGENTS.map((a, i) => {
                const d = snaps[i].data() || {};
                return {
                    id: a.id,
                    enabled: d.enabled === true,
                    uid: agentUid(a.id),
                    lastRunAt: iso(d.lastRunAt),
                    lastSummary: d.lastSummary ?? null,
                    lastOk: typeof d.lastOk === 'boolean' ? d.lastOk : null,
                    runCount: d.runCount || 0,
                };
            }),
        };
    } catch (error) {
        console.error('[listAgentsAction] Error:', error);
        return { error: 'Failed to load agents' };
    }
}

/** Recent activity across all agents (Admin only). */
export async function listAgentActivityAction(idToken: string, max = 30): Promise<{ activity?: AgentActivity[]; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    try {
        const snap = await adminDb.collection('agent_activity').orderBy('createdAt', 'desc').limit(Math.min(Math.max(max, 1), 100)).get();
        return {
            activity: snap.docs.filter(d => isAgentId(String(d.get('agentId')))).map(d => ({
                id: d.id,
                agentId: d.get('agentId'),
                ok: d.get('ok') === true,
                summary: d.get('summary') || '',
                link: d.get('link') || null,
                checks: d.get('checks') || null,
                createdAt: iso(d.get('createdAt')),
            })),
        };
    } catch (error) {
        console.error('[listAgentActivityAction] Error:', error);
        return { error: 'Failed to load activity' };
    }
}

/** Counts of demo content (marked demo: true) and agent-written posts, for the dashboard (Admin only). */
export async function getDemoContentSummaryAction(idToken: string): Promise<{ items?: { label: string; count: number; href: string }[]; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    try {
        const count = async (col: string, field = 'demo') =>
            (await adminDb.collection(col).where(field, '==', true).count().get()).data().count;
        const [posts, courses, topics, products, library, rooms, agentPosts] = await Promise.all([
            count('posts'), count('courses'), count('topics'), count('products'), count('library_documents'),
            count('rooms', 'createdByAgent'), count('posts', 'authorIsAgent'),
        ]);
        return {
            items: [
                { label: 'Demo posts', count: posts, href: '/community' },
                { label: 'Agent posts', count: agentPosts, href: '/community' },
                { label: 'Courses', count: courses, href: '/academy' },
                { label: 'Topics', count: topics, href: '/community' },
                { label: 'Library documents', count: library, href: '/academy/library' },
                { label: 'Products', count: products, href: '/shop' },
                { label: 'Agent live rooms', count: rooms, href: '/rooms' },
            ],
        };
    } catch (error) {
        console.error('[getDemoContentSummaryAction] Error:', error);
        return { error: 'Failed to load demo content' };
    }
}

/** Turn an agent on (creates its member profile, shows it online) or off (Admin only). */
export async function setAgentEnabledAction(idToken: string, agentId: string, enabled: boolean): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    if (!isAgentId(agentId)) return { success: false, error: 'Unknown agent' };
    try {
        if (enabled) await ensureAgentProfile(agentId);
        await adminDb.doc(`agents/${agentId}`).set({ enabled, updatedAt: FieldValue.serverTimestamp(), updatedBy: caller.uid }, { merge: true });
        await setAgentPresence(agentId, enabled);
        return { success: true };
    } catch (error) {
        console.error('[setAgentEnabledAction] Error:', error);
        return { success: false, error: 'Failed to update the agent' };
    }
}

/** Run an enabled agent once (Admin only, max 20 runs per agent per day). */
export async function runAgentAction(idToken: string, agentId: string): Promise<{ success: boolean; summary?: string; link?: string; checks?: AgentActivity['checks']; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    if (!isAgentId(agentId)) return { success: false, error: 'Unknown agent' };
    const state = (await adminDb.doc(`agents/${agentId}`).get()).data();
    if (state?.enabled !== true) return { success: false, error: 'Turn the agent on first' };
    const limited = await checkActionLimit('agentRun', agentId);
    if (limited) return { success: false, error: limited };

    let result: { ok: boolean; summary: string; link?: string; checks?: AgentActivity['checks'] };
    try {
        result = await runAgent(agentId);
    } catch (error: any) {
        console.error(`[runAgentAction] ${agentId} failed:`, error);
        result = { ok: false, summary: `Run failed: ${friendlyError(error)}` };
    }
    await adminDb.collection('agent_activity').add({
        agentId,
        ok: result.ok,
        summary: result.summary,
        link: result.link || null,
        checks: result.checks || null,
        runBy: caller.uid,
        createdAt: FieldValue.serverTimestamp(),
    });
    await adminDb.doc(`agents/${agentId}`).set({
        lastRunAt: FieldValue.serverTimestamp(),
        lastSummary: result.summary,
        lastOk: result.ok,
        runCount: FieldValue.increment(1),
    }, { merge: true });
    return result.ok
        ? { success: true, summary: result.summary, link: result.link, checks: result.checks }
        : { success: false, error: result.summary, checks: result.checks };
}
