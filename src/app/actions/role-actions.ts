'use server';

import admin, { adminDb, isFirebaseAdminInitialized } from '@/lib/firebase/admin-app';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { Role, RolePermissions, Permission, DEFAULT_ROLES } from './role-constants';
import { requireRole } from '@/lib/security/require-auth';

// Re-export types for convenience (types are stripped at runtime, so this is allowed)
export type { Role, RolePermissions, Permission };
// NOTE: DEFAULT_ROLES cannot be re-exported from 'use server' files - import directly from './role-constants'

// Helper to serialize Firebase Timestamps to plain objects
function serializeRole(role: any): Role {
    return {
        ...role,
        createdAt: role.createdAt?.toDate?.() ? role.createdAt.toDate().toISOString() : role.createdAt,
        updatedAt: role.updatedAt?.toDate?.() ? role.updatedAt.toDate().toISOString() : role.updatedAt,
    };
}

// Get all roles from Firestore
export async function getRolesAction(): Promise<{ roles?: Role[]; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    try {
        // Fetch ALL documents without orderBy — avoids Firestore silently excluding
        // documents that are missing the 'name' field (orderBy drops them entirely)
        const rolesSnapshot = await adminDb.collection('roles').get();

        if (rolesSnapshot.empty) {
            // Seed with default roles if none exist
            await writeDefaultRoles();
            return { roles: DEFAULT_ROLES };
        }

        // Get baseline permissions from 'pending' role
        const pendingRole = DEFAULT_ROLES.find(r => r.name === 'pending');
        const baselinePermissions = pendingRole?.permissions || {};

        const roles: Role[] = rolesSnapshot.docs.map(doc => {
            const data = doc.data();
            // Merge with baseline to ensure all permission keys exist
            const mergedPermissions = {
                ...baselinePermissions,
                ...(data.permissions || {})
            } as RolePermissions;

            return serializeRole({
                id: doc.id,
                // If the document is missing the 'name' field, fall back to the doc ID
                name: data.name ?? doc.id,
                ...data,
                permissions: mergedPermissions,
            });
        });

        // Repair any docs that are missing the 'name' field (the doc.id fallback above
        // recovered the display, but the Firestore document itself still needs fixing)
        const docsNeedingNameRepair = rolesSnapshot.docs.filter(doc => !doc.data().name);
        // Upsert any system roles from DEFAULT_ROLES that are missing from Firestore
        // (handles roles added to DEFAULT_ROLES after the initial seed)
        const existingNames = new Set(rolesSnapshot.docs.map(doc => doc.data().name ?? doc.id));
        const missingSystemRoles = DEFAULT_ROLES.filter(r => r.isSystem && !existingNames.has(r.name));

        if (docsNeedingNameRepair.length > 0 || missingSystemRoles.length > 0) {
            const batch = adminDb.batch();

            // Repair missing name fields
            for (const doc of docsNeedingNameRepair) {
                batch.update(doc.ref, { name: doc.id });
            }

            // Write missing system roles
            for (const role of missingSystemRoles) {
                const ref = adminDb.collection('roles').doc(role.name);
                batch.set(ref, {
                    name: role.name,
                    description: role.description,
                    permissions: role.permissions,
                    isSystem: true,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                });
            }

            await batch.commit();
            roles.push(...missingSystemRoles.map(r => ({ ...r, id: r.name })));
        }

        // Sort alphabetically so the dropdown is consistent
        roles.sort((a, b) => a.name.localeCompare(b.name));

        return { roles };
    } catch (error: any) {
        console.error('Error fetching roles:', error);
        return { error: error.message };
    }
}

// Get a single role by name
export async function getRoleByNameAction(roleName: string): Promise<{ role?: Role; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    try {
        const rolesSnapshot = await adminDb.collection('roles').where('name', '==', roleName).limit(1).get();

        if (rolesSnapshot.empty) {
            // Return default role if not found in DB
            const defaultRole = DEFAULT_ROLES.find(r => r.name === roleName);
            return defaultRole ? { role: defaultRole } : { error: 'Role not found.' };
        }

        const doc = rolesSnapshot.docs[0];
        return { role: { id: doc.id, ...doc.data() } as Role };
    } catch (error: any) {
        console.error('Error fetching role:', error);
        return { error: error.message };
    }
}

// Save all roles to Firestore
export async function saveRolesAction(idToken: string, roles: Role[]): Promise<{ success?: boolean; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };

    try {
        const batch = adminDb.batch();

        for (const role of roles) {
            // Use role name as document ID for easy lookups
            const roleRef = adminDb.collection('roles').doc(role.name);
            batch.set(roleRef, {
                name: role.name,
                description: role.description,
                permissions: role.permissions,
                isSystem: role.isSystem || false,
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            }, { merge: true });
        }

        await batch.commit();
        revalidatePath('/users/roles');
        return { success: true };
    } catch (error: any) {
        console.error('Error saving roles:', error);
        return { error: error.message };
    }
}

// Write DEFAULT_ROLES to Firestore (overwrites existing system role docs)
async function writeDefaultRoles(): Promise<void> {
    const batch = adminDb.batch();

    for (const role of DEFAULT_ROLES) {
        const roleRef = adminDb.collection('roles').doc(role.name);
        batch.set(roleRef, {
            ...role,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
    }

    await batch.commit();
}

// Seed (reset) default roles
export async function seedRolesAction(idToken: string): Promise<{ success?: boolean; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };

    try {
        await writeDefaultRoles();
        revalidatePath('/users/roles');
        return { success: true };
    } catch (error: any) {
        console.error('Error seeding roles:', error);
        return { error: error.message };
    }
}

// Create a new custom role
export async function createRoleAction(idToken: string, role: Omit<Role, 'id'>): Promise<{ success?: boolean; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };

    try {
        // Check if role name already exists
        const existing = await adminDb.collection('roles').doc(role.name).get();
        if (existing.exists) {
            return { error: 'A role with this name already exists.' };
        }

        await adminDb.collection('roles').doc(role.name).set({
            ...role,
            isSystem: false,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        revalidatePath('/users/roles');
        return { success: true };
    } catch (error: any) {
        console.error('Error creating role:', error);
        return { error: error.message };
    }
}

// Delete a custom role (cannot delete system roles)
export async function deleteRoleAction(idToken: string, roleName: string): Promise<{ success?: boolean; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };

    try {
        const roleDoc = await adminDb.collection('roles').doc(roleName).get();
        if (!roleDoc.exists) {
            return { error: 'Role not found.' };
        }

        const roleData = roleDoc.data();
        if (roleData?.isSystem) {
            return { error: 'Cannot delete system roles.' };
        }

        await adminDb.collection('roles').doc(roleName).delete();
        revalidatePath('/users/roles');
        return { success: true };
    } catch (error: any) {
        console.error('Error deleting role:', error);
        return { error: error.message };
    }
}

// Check if user has permission for a feature/action
export async function checkPermissionAction(
    roleName: string,
    feature: keyof RolePermissions,
    action: 'view' | 'edit' | 'delete'
): Promise<{ hasPermission: boolean; error?: string }> {
    const { role, error } = await getRoleByNameAction(roleName);

    if (error || !role) {
        return { hasPermission: false, error: error || 'Role not found.' };
    }

    // communityActions has a different structure, skip it for view/edit/delete checks
    if (feature === 'communityActions') {
        return { hasPermission: false };
    }

    const permission = role.permissions[feature] as { view: boolean; edit: boolean; delete: boolean } | undefined;
    if (!permission) {
        return { hasPermission: false };
    }

    return { hasPermission: permission[action] ?? false };
}

// Assign a role to a user (updates both Firestore AND Firebase Auth custom claims)
export async function assignRoleAction(
    idToken: string,
    userId: string,
    roleName: string,
): Promise<{ success?: boolean; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    // Audit the VERIFIED caller, never a client-supplied id
    const adminUserId = caller.uid;

    try {
        // Validate that the role exists
        const roleDoc = await adminDb.collection('roles').doc(roleName).get();
        if (!roleDoc.exists) {
            // Check if it's a default role
            const defaultRole = DEFAULT_ROLES.find(r => r.name === roleName);
            if (!defaultRole) {
                return { error: `Role "${roleName}" does not exist.` };
            }
        }

        // Get old role for audit logging
        const userRef = adminDb.collection('users').doc(userId);
        const userDoc = await userRef.get();
        const oldRole = userDoc.data()?.role || 'unknown';

        // Update the user's role field in Firestore
        await userRef.update({
            role: roleName,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // SECURITY: Also set custom claims on Firebase Auth token
        // This enables tamper-proof role checks in Firestore rules via request.auth.token.role
        const auth = admin.auth();
        await auth.setCustomUserClaims(userId, {
            role: roleName,
            isAdmin: roleName === 'Admin',
            isAdvisor: roleName === 'Advisor' || roleName === 'Admin',
        });

        // SECURITY: Log role change to immutable audit trail
        const { logRoleChange } = await import('@/lib/security/security-logger');
        await logRoleChange(adminUserId, userId, oldRole, roleName);

        // SECURITY: Check for suspicious privilege escalation patterns
        const { checkPrivilegeEscalation, handleThreatResponse } = await import('@/lib/security/threat-response');
        const analysis = await checkPrivilegeEscalation(adminUserId, userId, roleName);
        if (analysis.action === 'BLOCK') {
            return { error: `Security: ${analysis.reason}` };
        }
        await handleThreatResponse(analysis, adminUserId);

        // SECURITY: Revoke user's existing sessions to force re-login with new claims
        const { revokeUserSessions } = await import('@/lib/security/threat-response');
        await revokeUserSessions(userId, `Role changed from ${oldRole} to ${roleName}`);

        revalidatePath('/users');
        revalidatePath(`/users/${userId}`);
        return { success: true };
    } catch (error: any) {
        console.error('Error assigning role:', error);
        return { error: error.message };
    }
}

// SECURITY: Migrate all existing users' roles to Firebase Auth custom claims
// Run this once to sync all existing user roles to their Auth tokens
export async function migrateRolesToCustomClaimsAction(idToken: string): Promise<{
    success?: boolean;
    migratedCount?: number;
    errors?: string[];
    error?: string;
}> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };

    try {
        const usersSnapshot = await adminDb.collection('users').get();
        const auth = admin.auth();
        const errors: string[] = [];
        let migratedCount = 0;

        for (const userDoc of usersSnapshot.docs) {
            const userData = userDoc.data();
            const roleName = userData.role || 'pending';

            try {
                await auth.setCustomUserClaims(userDoc.id, {
                    role: roleName,
                    isAdmin: roleName === 'Admin',
                    isAdvisor: roleName === 'Advisor' || roleName === 'Admin',
                });
                migratedCount++;
            } catch (err: any) {
                errors.push(`Failed to migrate ${userDoc.id}: ${err.message}`);
            }
        }

        return {
            success: true,
            migratedCount,
            errors: errors.length > 0 ? errors : undefined,
        };
    } catch (error: any) {
        console.error('Error migrating roles to custom claims:', error);
        return { error: error.message };
    }
}
