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

// Map legacy allowedRoles to the primary feature they protect
const ROLE_TO_PRIMARY_FEATURE: Record<string, PermissionKey> = {
  'Admin': 'Users',
  'Advisor': 'Consultations',
  'Member': 'Community',
  'Moderator': 'Moderation',
  'Regular': 'Community',
  'Sponsor': 'Sponsors',
};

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

  // Method 1: Feature-based check (preferred)
  if (feature) {
    isAuthorized = hasPermission(feature, requiredPermission);
    accessDeniedMessage = `Your current role "${userRole || 'not assigned'}" does not have ${requiredPermission} permission for "${feature}".`;
  }
  // Method 2: Legacy role-based check with permission inference
  else if (allowedRoles && allowedRoles.length > 0) {
    // First try exact role name match
    if (userRole && allowedRoles.includes(userRole)) {
      isAuthorized = true;
    }

    // For custom roles, check if user has the relevant permissions
    if (!isAuthorized && permissions) {
      // Infer which features this page needs based on allowedRoles
      // If any of those roles' primary features are accessible, allow access
      for (const roleName of allowedRoles) {
        const primaryFeature = ROLE_TO_PRIMARY_FEATURE[roleName];
        if (primaryFeature && hasPermission(primaryFeature, 'view')) {
          isAuthorized = true;
          break;
        }
      }

      // Fallback: Community is a very common feature, check that
      if (!isAuthorized && hasPermission('Community', 'view')) {
        // Check if Community-related roles are in allowedRoles
        const communityRoles = ['Member', 'Regular', 'Advisor', 'Moderator', 'Admin'];
        if (allowedRoles.some(r => communityRoles.includes(r))) {
          isAuthorized = true;
        }
      }
    }

    accessDeniedMessage = `Your current role "${userRole || 'not assigned'}" does not have the required permissions for this page.`;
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
