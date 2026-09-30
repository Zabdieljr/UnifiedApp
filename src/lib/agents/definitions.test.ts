import { describe, expect, it } from 'vitest';
import { AGENTS, agentUid, isAgentId, nextRoomSlot } from './definitions';

describe('agent definitions', () => {
    it('has five agents with unique ids and names', () => {
        expect(AGENTS).toHaveLength(5);
        expect(new Set(AGENTS.map(a => a.id)).size).toBe(5);
        expect(new Set(AGENTS.map(a => a.name)).size).toBe(5);
    });

    it('maps ids to member uids and validates ids', () => {
        expect(agentUid('community')).toBe('agent-community');
        expect(isAgentId('tester')).toBe(true);
        expect(isAgentId('admin')).toBe(false);
    });

    it('schedules rooms for the next day at 12:00 UTC', () => {
        expect(nextRoomSlot(new Date('2026-09-30T23:30:00Z')).toISOString()).toBe('2026-10-01T12:00:00.000Z');
        expect(nextRoomSlot(new Date('2026-12-31T08:00:00Z')).toISOString()).toBe('2027-01-01T12:00:00.000Z');
    });
});
