// Server-side only utility (no 'use server' - this is imported by server actions)

/**
 * SECURITY: Shared per-action rate limits for server actions.
 *
 * Counters live in Firestore (`rate_limits`, server-only in the rules), so a limit holds across
 * every App Hosting instance. Limits are generous: they stop floods (AI cost, spam, email
 * bombing), not normal use. If the limiter itself fails, the request is allowed (fail open) so a
 * limiter problem can never take a feature down.
 */

import { headers } from 'next/headers';
import { Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '@/firebase/admin';

export interface WindowConfig {
    maxRequests: number;
    windowMs: number;
}

const MINUTE = 60 * 1000;

export const ACTION_LIMITS = {
    ai: { maxRequests: 10, windowMs: MINUTE },               // paid Gemini calls, per user
    post: { maxRequests: 10, windowMs: MINUTE },             // community posts, per user
    comment: { maxRequests: 30, windowMs: MINUTE },          // comments, per user
    report: { maxRequests: 10, windowMs: 10 * MINUTE },      // content reports, per user
    contactFormIp: { maxRequests: 3, windowMs: 10 * MINUTE },     // public form (sends email), per IP
    contactFormGlobal: { maxRequests: 30, windowMs: 10 * MINUTE }, // public form, everyone combined
    loginFailureIp: { maxRequests: 30, windowMs: MINUTE },   // public login-failure logging, per IP
    agentRun: { maxRequests: 20, windowMs: 24 * 60 * MINUTE }, // AI agent runs, per agent per day
    agentChatDay: { maxRequests: 3, windowMs: 24 * 60 * MINUTE },     // advisor chat questions, per member per day
    agentChatWeek: { maxRequests: 10, windowMs: 7 * 24 * 60 * MINUTE }, // advisor chat questions, per member per week
} satisfies Record<string, WindowConfig>;

export type ActionLimit = keyof typeof ACTION_LIMITS;

export interface WindowState {
    count: number;
    resetAt: number;
}

/**
 * Pure fixed-window step: given the stored state (or none), decide whether this request is
 * allowed and what to store next. `next` is null when nothing should be written.
 */
export function applyWindow(
    state: WindowState | undefined,
    now: number,
    config: WindowConfig
): { allowed: boolean; retryAfterMs: number; next: WindowState | null } {
    if (!state || now >= state.resetAt) {
        return { allowed: true, retryAfterMs: 0, next: { count: 1, resetAt: now + config.windowMs } };
    }
    if (state.count >= config.maxRequests) {
        return { allowed: false, retryAfterMs: state.resetAt - now, next: null };
    }
    return { allowed: true, retryAfterMs: 0, next: { count: state.count + 1, resetAt: state.resetAt } };
}

/** Firestore-safe document id for a limit key (ids, IPs, "global"). */
export function limitDocId(limit: string, subject: string): string {
    return `${limit}:${subject}`.replace(/[^A-Za-z0-9:._-]/g, '_').slice(0, 200);
}

/**
 * Counts one request against `limit` for `subject` (a uid, an IP, or 'global').
 * Returns a user-facing error message when the limit is exceeded, otherwise null.
 */
export async function checkActionLimit(limit: ActionLimit, subject: string): Promise<string | null> {
    const config = ACTION_LIMITS[limit];
    const docRef = adminDb.collection('rate_limits').doc(limitDocId(limit, subject));
    try {
        const { allowed, retryAfterMs } = await adminDb.runTransaction(async (tx) => {
            const snap = await tx.get(docRef);
            const step = applyWindow(snap.data() as WindowState | undefined, Date.now(), config);
            if (step.next) {
                // expiresAt lets a Firestore TTL policy clean up old counters
                tx.set(docRef, { ...step.next, expiresAt: Timestamp.fromMillis(step.next.resetAt + config.windowMs) });
            }
            return step;
        });
        if (allowed) return null;
        const seconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
        return `Too many requests. Please try again in ${seconds} seconds.`;
    } catch (error) {
        console.error('[checkActionLimit] limiter unavailable, allowing request:', error);
        return null;
    }
}

/** Read-only view of a limit (nothing is counted), e.g. to show "2 of 3 left today". */
export async function getActionLimitStatus(limit: ActionLimit, subject: string): Promise<{ remaining: number; max: number; resetAt: number | null }> {
    const config = ACTION_LIMITS[limit];
    try {
        const snap = await adminDb.collection('rate_limits').doc(limitDocId(limit, subject)).get();
        const state = snap.data() as WindowState | undefined;
        if (!state || Date.now() >= state.resetAt) return { remaining: config.maxRequests, max: config.maxRequests, resetAt: null };
        return { remaining: Math.max(0, config.maxRequests - state.count), max: config.maxRequests, resetAt: state.resetAt };
    } catch {
        return { remaining: config.maxRequests, max: config.maxRequests, resetAt: null };
    }
}

/** Best-effort client IP for limiting public actions (first X-Forwarded-For hop). */
export async function getClientIp(): Promise<string> {
    try {
        const h = await headers();
        return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
    } catch {
        return 'unknown';
    }
}
