'use server';

/**
 * SECURITY: Safe Action Middleware
 * 
 * This module provides a secure wrapper for Server Actions that handles:
 * 1. Authentication verification
 * 2. Role-based authorization (RBAC)
 * 3. Input validation via Zod schemas
 * 4. Rate limiting (token bucket algorithm)
 * 
 * Usage:
 * ```typescript
 * import { createSafeAction } from '@/lib/security/safe-action';
 * import { z } from 'zod';
 * 
 * const myActionSchema = z.object({ name: z.string().min(1) });
 * 
 * export const myAction = createSafeAction({
 *   schema: myActionSchema,
 *   requiredRole: 'Admin', // Optional
 *   rateLimit: { maxRequests: 10, windowMs: 60000 }, // Optional
 *   handler: async ({ userId, input }) => {
 *     // Your logic here
 *     return { success: true };
 *   },
 * });
 * ```
 */

import { z, ZodSchema } from 'zod';
import { cookies } from 'next/headers';
import { adminAuth, adminDb } from '@/firebase/admin';

// ============================================
// Types
// ============================================

export interface RateLimitConfig {
    maxRequests: number;  // Max requests per window
    windowMs: number;     // Window size in milliseconds
}

export interface SafeActionContext<T> {
    userId: string;
    userEmail: string | null;
    userRole: string;
    input: T;
}

export interface SafeActionConfig<TSchema extends ZodSchema, TOutput> {
    schema?: TSchema;
    requiredRole?: string | string[];  // e.g., 'Admin' or ['Admin', 'Moderator']
    requiredPermission?: {
        feature: string;
        action: 'view' | 'edit' | 'delete';
    };
    rateLimit?: RateLimitConfig;
    handler: (context: SafeActionContext<z.infer<TSchema>>) => Promise<TOutput>;
}

export interface SafeActionResult<T> {
    success: boolean;
    data?: T;
    error?: string;
    code?: 'UNAUTHORIZED' | 'FORBIDDEN' | 'VALIDATION_ERROR' | 'RATE_LIMITED' | 'INTERNAL_ERROR';
}

// ============================================
// In-memory rate limit store (use Redis in production for multi-instance)
// ============================================

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(
    userId: string,
    actionName: string,
    config: RateLimitConfig
): { allowed: boolean; retryAfterMs?: number } {
    const key = `${actionName}:${userId}`;
    const now = Date.now();
    const record = rateLimitStore.get(key);

    if (!record || now >= record.resetAt) {
        // Start new window
        rateLimitStore.set(key, { count: 1, resetAt: now + config.windowMs });
        return { allowed: true };
    }

    if (record.count >= config.maxRequests) {
        return { allowed: false, retryAfterMs: record.resetAt - now };
    }

    record.count++;
    return { allowed: true };
}

// ============================================
// Session verification
// ============================================

async function verifySession(): Promise<{
    userId: string;
    email: string | null;
    role: string;
} | null> {
    try {
        const cookieStore = await cookies();
        const sessionCookie = cookieStore.get('session');

        if (!sessionCookie?.value) {
            return null;
        }

        // Verify the session cookie with Firebase Admin
        const decodedToken = await adminAuth.verifySessionCookie(sessionCookie.value, true);

        // Get user's role from custom claims or Firestore
        let role = decodedToken.role || 'pending';

        // Fallback to Firestore if no claim
        if (!decodedToken.role) {
            const userDoc = await adminDb.collection('users').doc(decodedToken.uid).get();
            if (userDoc.exists) {
                role = userDoc.data()?.role || 'pending';
            }
        }

        return {
            userId: decodedToken.uid,
            email: decodedToken.email || null,
            role,
        };
    } catch (error) {
        console.error('[SafeAction] Session verification failed:', error);
        return null;
    }
}

// ============================================
// Role checking
// ============================================

function hasRequiredRole(userRole: string, requiredRole: string | string[]): boolean {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];

    // Admin always has access
    if (userRole === 'Admin') return true;

    return roles.includes(userRole);
}

// ============================================
// Main factory function
// ============================================

export function createSafeAction<TSchema extends ZodSchema, TOutput>(
    config: SafeActionConfig<TSchema, TOutput>
): (input: z.infer<TSchema>) => Promise<SafeActionResult<TOutput>> {

    // Generate action name for rate limiting
    const actionName = config.handler.name || 'anonymous_action';

    return async (rawInput: z.infer<TSchema>): Promise<SafeActionResult<TOutput>> => {
        try {
            // 1. Authentication
            const session = await verifySession();
            if (!session) {
                return {
                    success: false,
                    error: 'Authentication required. Please log in.',
                    code: 'UNAUTHORIZED',
                };
            }

            // 2. Authorization (role check)
            if (config.requiredRole) {
                if (!hasRequiredRole(session.role, config.requiredRole)) {
                    console.warn(`[SafeAction] Access denied for user ${session.userId} (role: ${session.role})`);
                    return {
                        success: false,
                        error: 'You do not have permission to perform this action.',
                        code: 'FORBIDDEN',
                    };
                }
            }

            // 3. Rate limiting
            if (config.rateLimit) {
                const { allowed, retryAfterMs } = checkRateLimit(
                    session.userId,
                    actionName,
                    config.rateLimit
                );

                if (!allowed) {
                    const retrySeconds = Math.ceil((retryAfterMs || 0) / 1000);
                    return {
                        success: false,
                        error: `Too many requests. Please try again in ${retrySeconds} seconds.`,
                        code: 'RATE_LIMITED',
                    };
                }
            }

            // 4. Input validation
            let validatedInput = rawInput;
            if (config.schema) {
                const parseResult = config.schema.safeParse(rawInput);
                if (!parseResult.success) {
                    const errors = parseResult.error.errors.map(e => e.message).join(', ');
                    return {
                        success: false,
                        error: `Validation failed: ${errors}`,
                        code: 'VALIDATION_ERROR',
                    };
                }
                validatedInput = parseResult.data;
            }

            // 5. Execute handler
            const result = await config.handler({
                userId: session.userId,
                userEmail: session.email,
                userRole: session.role,
                input: validatedInput,
            });

            return {
                success: true,
                data: result,
            };

        } catch (error: any) {
            console.error('[SafeAction] Handler error:', error);
            return {
                success: false,
                error: error.message || 'An unexpected error occurred.',
                code: 'INTERNAL_ERROR',
            };
        }
    };
}

// ============================================
// Convenience wrappers
// ============================================

/** Creates an action that requires Admin role */
export function createAdminAction<TSchema extends ZodSchema, TOutput>(
    config: Omit<SafeActionConfig<TSchema, TOutput>, 'requiredRole'>
) {
    return createSafeAction({ ...config, requiredRole: 'Admin' });
}

/** Creates an action with standard rate limiting (10 req/min) */
export function createRateLimitedAction<TSchema extends ZodSchema, TOutput>(
    config: Omit<SafeActionConfig<TSchema, TOutput>, 'rateLimit'>
) {
    return createSafeAction({
        ...config,
        rateLimit: { maxRequests: 10, windowMs: 60000 }
    });
}

/** Creates an action with strict rate limiting (3 req/min) for sensitive operations */
export function createSensitiveAction<TSchema extends ZodSchema, TOutput>(
    config: Omit<SafeActionConfig<TSchema, TOutput>, 'rateLimit'>
) {
    return createSafeAction({
        ...config,
        rateLimit: { maxRequests: 3, windowMs: 60000 }
    });
}
