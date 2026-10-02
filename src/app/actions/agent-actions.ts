'use server';

import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/firebase/admin';
import { requireRole, requireUser } from '@/lib/security/require-auth';
import { checkActionLimit, getActionLimitStatus } from '@/lib/security/action-limits';
import { AGENTS, AgentId, agentUid, CHAT_AGENTS, CHAT_LIMITS, isAgentId } from '@/lib/agents/definitions';
import { answerAsAgent, ensureAgentProfile, friendlyError, runAgent, setAgentPresence } from '@/lib/agents/run-agent';
import { getLocale } from 'next-intl/server';

export interface AgentStatus {
    id: AgentId;
    enabled: boolean;
    /** Members can chat with it (chat agents only). Separate from `enabled`, which allows "Run now". */
    chatEnabled: boolean;
    uid: string;
    lastRunAt: string | null;
    lastSummary: string | null;
    lastOk: boolean | null;
    runCount: number;
    chatCount: number;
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
                    chatEnabled: d.chatEnabled === true,
                    uid: agentUid(a.id),
                    lastRunAt: iso(d.lastRunAt),
                    lastSummary: d.lastSummary ?? null,
                    lastOk: typeof d.lastOk === 'boolean' ? d.lastOk : null,
                    runCount: d.runCount || 0,
                    chatCount: d.chatCount || 0,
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

/**
 * Turn one of an agent's switches on or off (Admin only):
 * - `enabled`: allows "Run now"
 * - `chatEnabled`: members can chat with it (chat agents only)
 * Turning either on creates its member profile. It shows online while either is on.
 */
async function setAgentSwitch(idToken: string, agentId: string, field: 'enabled' | 'chatEnabled', value: boolean): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    if (!isAgentId(agentId)) return { success: false, error: 'Unknown agent' };
    if (field === 'chatEnabled' && !CHAT_AGENTS.includes(agentId)) return { success: false, error: 'This agent does not chat' };
    try {
        if (value) await ensureAgentProfile(agentId);
        const ref = adminDb.doc(`agents/${agentId}`);
        await ref.set({ [field]: value, updatedAt: FieldValue.serverTimestamp(), updatedBy: caller.uid }, { merge: true });
        const d = (await ref.get()).data() || {};
        await setAgentPresence(agentId, d.enabled === true || d.chatEnabled === true);
        return { success: true };
    } catch (error) {
        console.error(`[setAgentSwitch] ${field} Error:`, error);
        return { success: false, error: 'Failed to update the agent' };
    }
}

/** Allow or stop "Run now" for an agent (Admin only). */
export async function setAgentEnabledAction(idToken: string, agentId: string, enabled: boolean): Promise<{ success: boolean; error?: string }> {
    return setAgentSwitch(idToken, agentId, 'enabled', enabled);
}

/** Open or close member chat with an advisor agent (Admin only). */
export async function setAgentChatEnabledAction(idToken: string, agentId: string, chatEnabled: boolean): Promise<{ success: boolean; error?: string }> {
    return setAgentSwitch(idToken, agentId, 'chatEnabled', chatEnabled);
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

// ============================================
// Advisor chat (members): short answers, limited per member per day and week
// ============================================

export interface AgentChatStatus {
    available: boolean;
    remainingToday: number;
    maxToday: number;
    remainingWeek: number;
    maxWeek: number;
    resetAt: number | null;
}

async function chatStatus(agentId: AgentId, uid: string): Promise<AgentChatStatus> {
    const chatOn = (await adminDb.doc(`agents/${agentId}`).get()).get('chatEnabled') === true;
    const [day, week] = await Promise.all([
        getActionLimitStatus('agentChatDay', uid),
        getActionLimitStatus('agentChatWeek', uid),
    ]);
    const blocking = [day, week].filter(l => l.remaining === 0 && l.resetAt).map(l => l.resetAt as number);
    return {
        available: chatOn,
        remainingToday: day.remaining,
        maxToday: day.max,
        remainingWeek: week.remaining,
        maxWeek: week.max,
        resetAt: blocking.length ? Math.max(...blocking) : null,
    };
}

/** Whether a member can chat with the agent now, and how many questions they have left. */
export async function getAgentChatStatusAction(idToken: string, agentId: string): Promise<{ status?: AgentChatStatus; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    if (!isAgentId(agentId) || !CHAT_AGENTS.includes(agentId)) return { error: 'This agent does not chat' };
    try {
        return { status: await chatStatus(agentId, caller.uid) };
    } catch (error) {
        console.error('[getAgentChatStatusAction] Error:', error);
        return { error: 'Failed to load chat status' };
    }
}

/** Ask the advisor agent one question (counts against the member's daily and weekly limits). */
export async function askAgentAction(
    idToken: string,
    agentId: string,
    question: string,
    history: { role: 'user' | 'agent'; text: string }[] = [],
): Promise<{ answer?: string; status?: AgentChatStatus; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    if (!isAgentId(agentId) || !CHAT_AGENTS.includes(agentId)) return { error: 'This agent does not chat' };
    const text = String(question || '').trim();
    if (!text) return { error: 'Type a question first' };
    if (text.length > CHAT_LIMITS.questionMaxChars) return { error: `Keep questions under ${CHAT_LIMITS.questionMaxChars} characters` };
    const cleanHistory = (Array.isArray(history) ? history : [])
        .slice(-CHAT_LIMITS.historyTurns * 2)
        .filter(h => (h?.role === 'user' || h?.role === 'agent') && typeof h?.text === 'string')
        .map(h => ({ role: h.role, text: h.text.slice(0, 800) }));

    try {
        const status = await chatStatus(agentId, caller.uid);
        if (!status.available) return { error: 'The advisor is offline right now', status };
        if (status.remainingToday === 0 || status.remainingWeek === 0) {
            return { error: status.remainingWeek === 0 ? "You've used this week's questions" : "You've used today's questions", status };
        }
        // Count the question on both windows before calling the AI
        const limited = (await checkActionLimit('agentChatDay', caller.uid)) || (await checkActionLimit('agentChatWeek', caller.uid));
        if (limited) return { error: limited, status: await chatStatus(agentId, caller.uid) };

        const answer = await answerAsAgent(agentId, text, cleanHistory, (await getLocale()) === 'es' ? 'es' : 'en');
        await adminDb.doc(`agents/${agentId}`).set({ chatCount: FieldValue.increment(1), lastChatAt: FieldValue.serverTimestamp() }, { merge: true });
        return { answer, status: await chatStatus(agentId, caller.uid) };
    } catch (error) {
        console.error('[askAgentAction] Error:', error);
        return { error: friendlyError(error) };
    }
}
