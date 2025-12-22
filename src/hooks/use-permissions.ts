'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRole } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { RolePermissions, Permission, DEFAULT_ROLES, CommunityActions } from '@/app/actions/role-constants';

// Cache for role permissions to avoid repeated Firestore reads
const permissionsCache: Record<string, RolePermissions> = {};

export type PermissionKey = keyof Omit<RolePermissions, 'communityActions'>;
export type PermissionAction = 'view' | 'edit' | 'delete';
export type CommunityActionKey = keyof CommunityActions;

export interface UsePermissionsReturn {
    /**
     * Check if the current user has a specific permission.
     * @param feature - The feature/menu item to check (e.g., 'Dashboard', 'Users').
     * @param action - The action to check ('view', 'edit', 'delete').
     * @returns boolean - Whether the user has the permission.
     */
    hasPermission: (feature: PermissionKey, action: PermissionAction) => boolean;

    /**
     * Check if the current user can perform a specific community action.
     * @param action - The community action to check (e.g., 'post', 'comment', 'react').
     * @returns boolean - Whether the user can perform based on their role's communityActions.
     */
    hasCommunityAction: (action: CommunityActionKey) => boolean;

    /**
     * Get all permissions for a specific feature.
     */
    getFeaturePermissions: (feature: PermissionKey) => Permission | null;

    /**
     * The full permissions object for the current role.
     */
    permissions: RolePermissions | null;

    /**
     * Loading state - true while fetching permissions.
     */
    isLoading: boolean;

    /**
     * Error state - set if fetching permissions fails.
     */
    error: string | null;

    /**
     * The user's current role name.
     */
    roleName: string | null;
}

/**
 * Hook to access and check the current user's role-based permissions.
 * Fetches permissions from Firestore based on the user's role (from custom claims).
 * Falls back to DEFAULT_ROLES if Firestore fetch fails or role not found.
 */
export function usePermissions(): UsePermissionsReturn {
    const { userRole, isRoleLoading } = useRole();
    const [permissions, setPermissions] = useState<RolePermissions | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function fetchPermissions() {
            // Wait for role to be determined
            if (isRoleLoading) {
                return;
            }

            // No role means no permissions
            if (!userRole) {
                setPermissions(null);
                setIsLoading(false);
                return;
            }

            // Check cache first
            if (permissionsCache[userRole]) {
                setPermissions(permissionsCache[userRole]);
                setIsLoading(false);
                return;
            }

            try {
                // Try to fetch from Firestore
                const database = db;
                if (!database) {
                    throw new Error('Firestore not initialized');
                }

                const roleDoc = await getDoc(doc(database, 'roles', userRole));

                if (roleDoc.exists()) {
                    const roleData = roleDoc.data();
                    let fetchedPermissions = roleData.permissions as RolePermissions;

                    // Get baseline permissions (pending role has all keys set to false)
                    const pendingRole = DEFAULT_ROLES.find(r => r.name === 'pending');
                    const baselinePermissions = pendingRole?.permissions || {};

                    // Merge with default role if it exists, otherwise use baseline
                    const defaultRole = DEFAULT_ROLES.find(r => r.name === userRole);
                    const basePermissions = defaultRole?.permissions || baselinePermissions;

                    // Merge: baseline first, then default, then fetched (fetched takes priority)
                    fetchedPermissions = {
                        ...baselinePermissions,
                        ...basePermissions,
                        ...fetchedPermissions
                    } as RolePermissions;

                    permissionsCache[userRole] = fetchedPermissions;
                    setPermissions(fetchedPermissions);
                } else {
                    // Fallback to default roles
                    const defaultRole = DEFAULT_ROLES.find(r => r.name === userRole);
                    if (defaultRole) {
                        permissionsCache[userRole] = defaultRole.permissions;
                        setPermissions(defaultRole.permissions);
                    } else {
                        // Unknown role, use pending (most restrictive)
                        const pendingRole = DEFAULT_ROLES.find(r => r.name === 'pending');
                        if (pendingRole) {
                            setPermissions(pendingRole.permissions);
                        } else {
                            setError('Role not found and no fallback available.');
                        }
                    }
                }
            } catch (err: any) {
                console.error('Error fetching role permissions:', err);
                setError(err.message);

                // Fallback to default roles on error
                const defaultRole = DEFAULT_ROLES.find(r => r.name === userRole);
                if (defaultRole) {
                    setPermissions(defaultRole.permissions);
                }
            } finally {
                setIsLoading(false);
            }
        }

        fetchPermissions();
    }, [userRole, isRoleLoading]);

    const hasPermission = useCallback(
        (feature: PermissionKey, action: PermissionAction): boolean => {
            if (!permissions) return false;
            const featurePerm = permissions[feature];
            if (!featurePerm) return false;
            return featurePerm[action] === true;
        },
        [permissions]
    );

    const hasCommunityAction = useCallback(
        (action: CommunityActionKey): boolean => {
            if (!permissions) return false;
            const communityActions = permissions.communityActions;
            if (!communityActions) return false;
            return communityActions[action] === true;
        },
        [permissions]
    );

    const getFeaturePermissions = useCallback(
        (feature: PermissionKey): Permission | null => {
            if (!permissions) return null;
            return permissions[feature] || null;
        },
        [permissions]
    );

    return useMemo(() => ({
        hasPermission,
        hasCommunityAction,
        getFeaturePermissions,
        permissions,
        isLoading: isRoleLoading || isLoading,
        error,
        roleName: userRole,
    }), [hasPermission, hasCommunityAction, getFeaturePermissions, permissions, isRoleLoading, isLoading, error, userRole]);
}

/**
 * Helper hook that returns simple boolean flags for common permission checks.
 * Useful for conditionally rendering UI elements.
 */
export function useFeatureAccess(feature: PermissionKey): {
    canView: boolean;
    canEdit: boolean;
    canDelete: boolean;
    isLoading: boolean;
} {
    const { hasPermission, isLoading } = usePermissions();

    return useMemo(() => ({
        canView: hasPermission(feature, 'view'),
        canEdit: hasPermission(feature, 'edit'),
        canDelete: hasPermission(feature, 'delete'),
        isLoading,
    }), [hasPermission, feature, isLoading]);
}
