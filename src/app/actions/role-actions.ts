'use server';

import admin, { adminDb, isFirebaseAdminInitialized } from '@/lib/firebase/admin-app';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

// Permission types
export interface Permission {
    view: boolean;
    edit: boolean;
    delete: boolean;
}

export interface RolePermissions {
    Dashboard: Permission;
    CRM: Permission;
    Contents: Permission;
    Topics: Permission;
    'Moon Phase': Permission;
    Pests: Permission;
    'Pest ID': Permission;
    Consultations: Permission;
    Advisors: Permission;
    Sponsors: Permission;
    Media: Permission;
    Users: Permission;
    Settings: Permission;
    Community: Permission;
}

export interface Role {
    id?: string;
    name: string;
    description: string;
    permissions: RolePermissions;
    isSystem?: boolean; // System roles cannot be deleted
    createdAt?: any;
    updatedAt?: any;
}

// Default roles configuration
export const DEFAULT_ROLES: Role[] = [
    {
        name: 'Admin',
        description: 'Has unrestricted access to all features, including user management and system settings.',
        isSystem: true,
        permissions: {
            Dashboard: { view: true, edit: true, delete: true },
            CRM: { view: true, edit: true, delete: true },
            Contents: { view: true, edit: true, delete: true },
            Topics: { view: true, edit: true, delete: true },
            'Moon Phase': { view: true, edit: true, delete: true },
            Pests: { view: true, edit: true, delete: true },
            'Pest ID': { view: true, edit: true, delete: true },
            Consultations: { view: true, edit: true, delete: true },
            Advisors: { view: true, edit: true, delete: true },
            Sponsors: { view: true, edit: true, delete: true },
            Media: { view: true, edit: true, delete: true },
            Users: { view: true, edit: true, delete: true },
            Settings: { view: true, edit: true, delete: true },
            Community: { view: true, edit: true, delete: true },
        },
    },
    {
        name: 'Advisor',
        description: 'Can manage CRM, consultations, and the content library. Cannot manage users or system-level settings.',
        isSystem: true,
        permissions: {
            Dashboard: { view: true, edit: false, delete: false },
            CRM: { view: true, edit: true, delete: false },
            Contents: { view: true, edit: true, delete: true },
            Topics: { view: true, edit: true, delete: true },
            'Moon Phase': { view: true, edit: false, delete: false },
            Pests: { view: true, edit: true, delete: true },
            'Pest ID': { view: true, edit: false, delete: false },
            Consultations: { view: true, edit: true, delete: false },
            Advisors: { view: false, edit: false, delete: false },
            Sponsors: { view: false, edit: false, delete: false },
            Media: { view: false, edit: false, delete: false },
            Users: { view: false, edit: false, delete: false },
            Settings: { view: true, edit: true, delete: false },
            Community: { view: true, edit: true, delete: true },
        },
    },
    {
        name: 'Moderator',
        description: 'Can manage and moderate content like Topics and Contents. Cannot manage users or CRM.',
        isSystem: true,
        permissions: {
            Dashboard: { view: true, edit: false, delete: false },
            CRM: { view: false, edit: false, delete: false },
            Contents: { view: true, edit: true, delete: true },
            Topics: { view: true, edit: true, delete: true },
            'Moon Phase': { view: true, edit: false, delete: false },
            Pests: { view: true, edit: true, delete: true },
            'Pest ID': { view: true, edit: false, delete: false },
            Consultations: { view: true, edit: true, delete: false },
            Advisors: { view: false, edit: false, delete: false },
            Sponsors: { view: false, edit: false, delete: false },
            Media: { view: true, edit: true, delete: true },
            Users: { view: false, edit: false, delete: false },
            Settings: { view: true, edit: true, delete: false },
            Community: { view: true, edit: true, delete: true },
        },
    },
    {
        name: 'Farmer',
        description: 'Can view the library, submit consultations, and manage their own profile and settings.',
        isSystem: true,
        permissions: {
            Dashboard: { view: true, edit: false, delete: false },
            CRM: { view: false, edit: false, delete: false },
            Contents: { view: false, edit: false, delete: false },
            Topics: { view: false, edit: false, delete: false },
            'Moon Phase': { view: true, edit: false, delete: false },
            Pests: { view: false, edit: false, delete: false },
            'Pest ID': { view: true, edit: false, delete: false },
            Consultations: { view: true, edit: true, delete: false },
            Advisors: { view: false, edit: false, delete: false },
            Sponsors: { view: false, edit: false, delete: false },
            Media: { view: false, edit: false, delete: false },
            Users: { view: false, edit: false, delete: false },
            Settings: { view: true, edit: true, delete: false },
            Community: { view: true, edit: true, delete: false },
        },
    },
    {
        name: 'Sponsor',
        description: 'Can view dashboard analytics and manage sponsor information.',
        isSystem: true,
        permissions: {
            Dashboard: { view: true, edit: false, delete: false },
            CRM: { view: false, edit: false, delete: false },
            Contents: { view: false, edit: false, delete: false },
            Topics: { view: false, edit: false, delete: false },
            'Moon Phase': { view: false, edit: false, delete: false },
            Pests: { view: false, edit: false, delete: false },
            'Pest ID': { view: false, edit: false, delete: false },
            Consultations: { view: false, edit: false, delete: false },
            Advisors: { view: false, edit: false, delete: false },
            Sponsors: { view: true, edit: true, delete: true },
            Media: { view: false, edit: false, delete: false },
            Users: { view: false, edit: false, delete: false },
            Settings: { view: true, edit: true, delete: false },
            Community: { view: true, edit: false, delete: false },
        },
    },
    {
        name: 'pending',
        description: 'Default role for new users. No access until an admin assigns a role.',
        isSystem: true,
        permissions: {
            Dashboard: { view: false, edit: false, delete: false },
            CRM: { view: false, edit: false, delete: false },
            Contents: { view: false, edit: false, delete: false },
            Topics: { view: false, edit: false, delete: false },
            'Moon Phase': { view: false, edit: false, delete: false },
            Pests: { view: false, edit: false, delete: false },
            'Pest ID': { view: false, edit: false, delete: false },
            Consultations: { view: false, edit: false, delete: false },
            Advisors: { view: false, edit: false, delete: false },
            Sponsors: { view: false, edit: false, delete: false },
            Media: { view: false, edit: false, delete: false },
            Users: { view: false, edit: false, delete: false },
            Settings: { view: false, edit: false, delete: false },
            Community: { view: false, edit: false, delete: false },
        },
    },
];

// Get all roles from Firestore
export async function getRolesAction(): Promise<{ roles?: Role[]; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    try {
        const rolesSnapshot = await adminDb.collection('roles').orderBy('name').get();

        if (rolesSnapshot.empty) {
            // Seed with default roles if none exist
            await seedRolesAction();
            return { roles: DEFAULT_ROLES };
        }

        const roles: Role[] = rolesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
        } as Role));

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
export async function saveRolesAction(roles: Role[]): Promise<{ success?: boolean; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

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

// Seed default roles
export async function seedRolesAction(): Promise<{ success?: boolean; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

    try {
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
        revalidatePath('/users/roles');
        return { success: true };
    } catch (error: any) {
        console.error('Error seeding roles:', error);
        return { error: error.message };
    }
}

// Create a new custom role
export async function createRoleAction(role: Omit<Role, 'id'>): Promise<{ success?: boolean; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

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
export async function deleteRoleAction(roleName: string): Promise<{ success?: boolean; error?: string }> {
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase not initialized.' };
    }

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

    const permission = role.permissions[feature];
    if (!permission) {
        return { hasPermission: false };
    }

    return { hasPermission: permission[action] };
}

