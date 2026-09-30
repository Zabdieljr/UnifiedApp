import { describe, expect, it, vi } from 'vitest';

// action-limits imports the Admin SDK and next/headers; the pure helpers under test need neither.
vi.mock('@/firebase/admin', () => ({ adminDb: {} }));
vi.mock('next/headers', () => ({ headers: vi.fn() }));

import { applyWindow, limitDocId } from './action-limits';

const config = { maxRequests: 3, windowMs: 1000 };

describe('applyWindow', () => {
    it('starts a new window when there is no state', () => {
        expect(applyWindow(undefined, 100, config)).toEqual({
            allowed: true, retryAfterMs: 0, next: { count: 1, resetAt: 1100 },
        });
    });

    it('counts up to the limit, then blocks until the window resets', () => {
        let state = applyWindow(undefined, 0, config).next!;
        state = applyWindow(state, 10, config).next!;
        state = applyWindow(state, 20, config).next!;
        expect(state).toEqual({ count: 3, resetAt: 1000 });

        const blocked = applyWindow(state, 400, config);
        expect(blocked).toEqual({ allowed: false, retryAfterMs: 600, next: null });
    });

    it('starts over once the window has passed', () => {
        const step = applyWindow({ count: 3, resetAt: 1000 }, 1000, config);
        expect(step.allowed).toBe(true);
        expect(step.next).toEqual({ count: 1, resetAt: 2000 });
    });
});

describe('limitDocId', () => {
    it('keeps ids and IPs readable and strips path characters', () => {
        expect(limitDocId('ai', 'uid123')).toBe('ai:uid123');
        expect(limitDocId('loginFailureIp', '2001:db8::1')).toBe('loginFailureIp:2001:db8::1');
        expect(limitDocId('x', '../a/b c')).toBe('x:.._a_b_c');
    });

    it('caps the length', () => {
        expect(limitDocId('x', 'a'.repeat(500)).length).toBe(200);
    });
});
