// SECURITY: Caller verification for Server Actions.
//
// Server Actions are public HTTP endpoints — any argument (a userId, a role name) can be
// forged by the caller. Actions that need to know WHO is calling must take the caller's
// Firebase ID token and resolve identity + role here, never from a client-supplied uid.
//
// Deliberately NOT a 'use server' module: these helpers must not be callable from the client.

import { adminAuth, adminDb } from '@/firebase/admin';
import { DEFAULT_ROLES, RolePermissions } from '@/app/actions/role-constants';

export type AuthResult = { uid: string; role: string } | { error: string };

type Feature = keyof Omit<RolePermissions, 'communityActions'>;
type Action = 'view' | 'edit' | 'delete';

/**
 * Verify the ID token and resolve the caller's CURRENT role.
 * Role comes from fresh custom claims (not the token, which can be up to 1h stale after a
 * demotion), falling back to users/{uid}.role — clients cannot write that field (firestore.rules).
 */
export async function requireUser(idToken: string | undefined | null): Promise<AuthResult> {
    if (!idToken) return { error: 'Not signed in.' };
    try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        const record = await adminAuth.getUser(decoded.uid);
        let role = record.customClaims?.role as string | undefined;
        if (!role) {
            const userDoc = await adminDb.collection('users').doc(decoded.uid).get();
            role = userDoc.data()?.role;
        }
        return { uid: decoded.uid, role: role || 'pending' };
    } catch {
        return { error: 'Your session has expired. Please sign in again.' };
    }
}

/** Caller must hold one of the given roles. */
export async function requireRole(
    idToken: string | undefined | null,
    roles: string[],
): Promise<AuthResult> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return caller;
    if (!roles.includes(caller.role)) return { error: 'Permission denied.' };
    return caller;
}

/**
 * Caller's role must grant `feature.action` (roles/{name} in Firestore, falling back to
 * DEFAULT_ROLES). Admin is always allowed.
 */
export async function requirePermission(
    idToken: string | undefined | null,
    feature: Feature,
    action: Action,
): Promise<AuthResult> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return caller;
    if (caller.role === 'Admin') return caller;

    const roleDoc = await adminDb.collection('roles').doc(caller.role).get();
    const permissions = (roleDoc.data()?.permissions
        ?? DEFAULT_ROLES.find(r => r.name === caller.role)?.permissions) as RolePermissions | undefined;

    if (!permissions?.[feature]?.[action]) return { error: 'Permission denied.' };
    return caller;
}
