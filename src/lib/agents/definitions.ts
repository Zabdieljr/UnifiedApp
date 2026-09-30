// AI agents: who they are and what they do. Pure data, safe to import in client and server code.
// Agents are community members backed by AI. They act only when an admin presses "Run now"
// in /admin/agents, and they always carry an "AI Agent" badge.

export type AgentId = 'community' | 'liveroom' | 'recruiting' | 'academy' | 'tester';

export interface AgentDefinition {
    id: AgentId;
    /** Display name shown on posts and in the member directory */
    name: string;
    /** Short role label, e.g. "Community Agent" */
    role: string;
    description: string;
    /** What one "Run now" does */
    action: string;
    emoji: string;
    color: string;
}

export const AGENTS: AgentDefinition[] = [
    {
        id: 'community',
        name: 'Sparky',
        role: 'Community Agent',
        description: 'Keeps the feed alive with tips and questions, and replies to members.',
        action: 'Writes a tip or question post and replies to a recent member post.',
        emoji: '💬',
        color: '#8B5CF6',
    },
    {
        id: 'liveroom',
        name: 'Relay',
        role: 'Live Room Agent',
        description: 'Schedules live rooms such as weekly toolbox talks and announces them.',
        action: 'Schedules a live room for the next day and posts a reminder.',
        emoji: '🎙️',
        color: '#10B981',
    },
    {
        id: 'recruiting',
        name: 'Journey',
        role: 'Recruiting Agent',
        description: 'Helps members grow their careers: apprenticeships, licensing and hiring threads.',
        action: 'Posts career guidance or a "who\'s hiring?" thread.',
        emoji: '🧭',
        color: '#F59E0B',
    },
    {
        id: 'academy',
        name: 'Coach Ohm',
        role: 'Academy Coach',
        description: 'Recommends courses and shares a lesson of the day.',
        action: 'Picks a published course and posts a lesson of the day with a link.',
        emoji: '🎓',
        color: '#3B82F6',
    },
    {
        id: 'tester',
        name: 'Tess',
        role: 'QA Tester',
        description: 'Checks that the main features respond, like a member using the app.',
        action: 'Runs a health check (database, storage, live chat, AI) and reports pass or fail.',
        emoji: '🧪',
        color: '#EF4444',
    },
];

export const AGENT_IDS = AGENTS.map(a => a.id);

/** Agents members can chat with (1:1 advisor chat, limited per member per day and week). */
export const CHAT_AGENTS: AgentId[] = ['recruiting'];

export const CHAT_LIMITS = { questionMaxChars: 500, historyTurns: 4, answerMaxWords: 120 };

/** Firestore uid of the agent's member profile (users/{uid}); agents have no login. */
export function agentUid(id: AgentId): string {
    return `agent-${id}`;
}

export function isAgentId(value: string): value is AgentId {
    return (AGENT_IDS as string[]).includes(value);
}

/** Default audience the agents write for (editable per brand later). */
export const DEFAULT_AGENT_AUDIENCE =
    'electricians, electrical contractors, apprentices and electrical employees in the United States';

/** Next day at 12:00 UTC (7-8am US Central), used for scheduled live rooms. */
export function nextRoomSlot(from: Date): Date {
    const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() + 1, 12, 0, 0));
    return d;
}
