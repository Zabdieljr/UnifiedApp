'use client';

import React from 'react';
import { useRole } from '@/firebase';
import { usePermissions, PermissionKey } from '@/hooks/use-permissions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Lock } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';

interface RoleBasedGuardProps {
  /**
   * @deprecated Use `feature` prop instead for permission-based access control.
   * List of allowed role names (kept for backward compatibility).
   */
  allowedRoles?: string[];

  /**
   * The feature/menu item to check permissions for (e.g., 'Community', 'Users').
   * When specified, checks if user's role has 'view' permission for this feature.
   */
  feature?: PermissionKey;

  /**
   * The permission level required. Defaults to 'view'.
   */
  requiredPermission?: 'view' | 'edit' | 'delete';

  children: React.ReactNode;
}

export function RoleBasedGuard({
  allowedRoles,
  feature,
  requiredPermission = 'view',
  children
}: RoleBasedGuardProps) {
  const { userRole, isRoleLoading } = useRole();
  const { hasPermission, isLoading: isPermissionsLoading, permissions } = usePermissions();

  const isLoading = isRoleLoading || isPermissionsLoading;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className='h-8 w-1/2' />
          <Skeleton className='h-4 w-3/4' />
        </CardHeader>
        <CardContent>
          <Skeleton className='h-48 w-full' />
        </CardContent>
      </Card>
    );
  }

  // Determine authorization
  let isAuthorized = false;
  let accessDeniedMessage = '';

  // Method 1: Permission-based check (preferred)
  if (feature) {
    // Check if user has the required permission for this feature
    isAuthorized = hasPermission(feature, requiredPermission);

    // If feature not found in permissions, check if it's a custom feature
    // and the user has general access (Admin gets all access)
    if (!isAuthorized && permissions) {
      // Check if user has Admin-level access (all permissions true)
      const isAdmin = userRole === 'Admin' ||
        (permissions.Users?.edit && permissions.Settings?.edit && permissions.Users?.delete);
      if (isAdmin) {
        isAuthorized = true;
      }
    }

    accessDeniedMessage = `Your current role "${userRole || 'not assigned'}" does not have ${requiredPermission} permission for "${feature}".`;
  }
  // Method 2: Legacy role-based check (backward compatibility)
  else if (allowedRoles && allowedRoles.length > 0) {
    isAuthorized = userRole ? allowedRoles.includes(userRole) : false;

    // NEW: Also check if user has equivalent permissions via Firestore
    // This allows custom roles to work if they have the same permissions
    if (!isAuthorized && permissions) {
      // Check if the user has Admin-level permissions
      const isAdmin = userRole === 'Admin' ||
        (permissions.Users?.edit && permissions.Settings?.edit && permissions.Users?.delete);
      if (isAdmin && allowedRoles.includes('Admin')) {
        isAuthorized = true;
      }

      // For custom roles, check if they have full access
      if (!isAuthorized) {
        // Count how many features have view permission
        const permissionKeys = Object.keys(permissions) as PermissionKey[];
        const viewableFeatures = permissionKeys.filter(k => permissions[k]?.view);

        // If user has view access to majority of features, treat as elevated role
        if (viewableFeatures.length >= permissionKeys.length * 0.7) {
          // This is an elevated role, allow if Admin is in allowedRoles
          if (allowedRoles.includes('Admin')) {
            isAuthorized = true;
          }
        }
      }
    }

    accessDeniedMessage = `Your current role is "${userRole || 'not assigned'}", but this page requires one of the following roles: ${allowedRoles.join(', ')}.`;
  }

  if (!isAuthorized) {
    return (
      <Card className="text-center">
        <CardHeader>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
            <Lock className="h-6 w-6 text-destructive" />
          </div>
          <CardTitle className="mt-4">Access Denied</CardTitle>
          <CardDescription>
            You do not have permission to view this page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            {accessDeniedMessage}
          </p>
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
}
