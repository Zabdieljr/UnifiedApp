// Server-side only utility (no 'use server' - this is imported by server actions)

/**
 * SECURITY: API Rate Limiter
 * 
 * Token bucket algorithm for rate limiting API routes and sensitive operations.
 * Uses Firestore for distributed rate limiting across instances.
 */

import { adminDb } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';

// ============================================
// Configuration
// ============================================

export interface RateLimitConfig {
    maxRequests: number;
    windowMs: number;
    keyPrefix?: string;
}

export interface RateLimitResult {
    allowed: boolean;
    remaining: number;
    resetAt: Date;
    retryAfterMs?: number;
}

// Default configs for different use cases
export const RATE_LIMITS = {
    // Sensitive operations
    payment: { maxRequests: 10, windowMs: 60 * 1000 }, // 10 per minute
    auth: { maxRequests: 5, windowMs: 60 * 1000 },    // 5 per minute
    roleChange: { maxRequests: 10, windowMs: 60 * 60 * 1000 }, // 10 per hour

    // Standard operations
    apiRequest: { maxRequests: 100, windowMs: 60 * 1000 }, // 100 per minute
    search: { maxRequests: 30, windowMs: 60 * 1000 },      // 30 per minute
};

// ============================================
// In-Memory Rate Limiter (for single instance)
// ============================================

const memoryStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimitMemory(
    key: string,
    config: RateLimitConfig
): RateLimitResult {
    const now = Date.now();
    const record = memoryStore.get(key);

    if (!record || now >= record.resetAt) {
        // Start new window
        const resetAt = now + config.windowMs;
        memoryStore.set(key, { count: 1, resetAt });
        return {
            allowed: true,
            remaining: config.maxRequests - 1,
            resetAt: new Date(resetAt),
        };
    }

    if (record.count >= config.maxRequests) {
        return {
            allowed: false,
            remaining: 0,
            resetAt: new Date(record.resetAt),
            retryAfterMs: record.resetAt - now,
        };
    }

    record.count++;
    return {
        allowed: true,
        remaining: config.maxRequests - record.count,
        resetAt: new Date(record.resetAt),
    };
}

// ============================================
// Distributed Rate Limiter (Firestore-backed)
// ============================================

export async function checkRateLimitDistributed(
    key: string,
    config: RateLimitConfig
): Promise<RateLimitResult> {
    const now = Date.now();
    const docRef = adminDb.collection('rate_limits').doc(key);

    try {
        const result = await adminDb.runTransaction(async (transaction) => {
            const doc = await transaction.get(docRef);
            const data = doc.data();

            if (!data || now >= data.resetAt) {
                // Start new window
                const resetAt = now + config.windowMs;
                transaction.set(docRef, {
                    count: 1,
                    resetAt,
                    updatedAt: FieldValue.serverTimestamp(),
                });
                return {
                    allowed: true,
                    remaining: config.maxRequests - 1,
                    resetAt: new Date(resetAt),
                };
            }

            if (data.count >= config.maxRequests) {
                return {
                    allowed: false,
                    remaining: 0,
                    resetAt: new Date(data.resetAt),
                    retryAfterMs: data.resetAt - now,
                };
            }

            // Increment counter
            transaction.update(docRef, {
                count: data.count + 1,
                updatedAt: FieldValue.serverTimestamp(),
            });

            return {
                allowed: true,
                remaining: config.maxRequests - data.count - 1,
                resetAt: new Date(data.resetAt),
            };
        });

        return result as RateLimitResult;
    } catch (error) {
        console.error('[checkRateLimitDistributed] Error:', error);
        // Fail open - allow request if rate limiter fails
        return {
            allowed: true,
            remaining: config.maxRequests,
            resetAt: new Date(now + config.windowMs),
        };
    }
}

// ============================================
// Convenience Functions
// ============================================

/**
 * Check rate limit for a user + action combination
 */
export async function checkUserRateLimit(
    userId: string,
    action: keyof typeof RATE_LIMITS
): Promise<RateLimitResult> {
    const config = RATE_LIMITS[action];
    const key = `${action}:${userId}`;
    return checkRateLimitMemory(key, config);
}

/**
 * Check rate limit for IP + action combination
 */
export async function checkIpRateLimit(
    ip: string,
    action: keyof typeof RATE_LIMITS
): Promise<RateLimitResult> {
    const config = RATE_LIMITS[action];
    const key = `${action}:ip:${ip}`;
    return checkRateLimitMemory(key, config);
}

/**
 * Middleware helper - throws error if rate limited
 */
export async function enforceRateLimit(
    userId: string,
    action: keyof typeof RATE_LIMITS
): Promise<void> {
    const result = await checkUserRateLimit(userId, action);

    if (!result.allowed) {
        const retrySeconds = Math.ceil((result.retryAfterMs || 0) / 1000);
        throw new Error(`Rate limit exceeded. Try again in ${retrySeconds} seconds.`);
    }
}
