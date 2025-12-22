'use client';

import React from 'react';
import { useRole } from '@/firebase';
import { usePermissions, PermissionKey } from '@/hooks/use-permissions';
import { useSubscription } from '@/context/subscription-context';
import { FeatureId } from '@/types/subscription';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Lock, Crown } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { Button } from '../ui/button';
import Link from 'next/link';

interface AccessGuardProps {
    /**
     * Role-based permission check - checks if user's role has this permission.
     * Use this for page/section access.
     */
    rolePermission?: PermissionKey;

    /**
     * The permission level required for role check. Defaults to 'view'.
     */
    requiredPermission?: 'view' | 'edit' | 'delete';

    /**
     * Subscription-based feature check - checks if user's tier allows this feature.
     * Use this for action-level access (creating posts, messaging, etc.)
     */
    subscriptionFeature?: FeatureId;

    /**
     * If true, skip the role check entirely (useful for subscription-only gates)
     */
    skipRoleCheck?: boolean;

    /**
     * If true, skip the subscription check entirely (useful for role-only gates)
     */
    skipSubscriptionCheck?: boolean;

    /**
     * Content to show when access is denied
     */
    fallback?: React.ReactNode;

    /**
     * If true, just hide the children instead of showing access denied
     */
    hideOnDeny?: boolean;

    children: React.ReactNode;
}

/**
 * Unified access control component that checks BOTH:
 * 1. Role permissions (from Firestore roles collection)
 * 2. Subscription tier (from user's subscription)
 * 
 * Use this to gate features that require both the right role AND subscription tier.
 */
export function AccessGuard({
    rolePermission,
    requiredPermission = 'view',
    subscriptionFeature,
    skipRoleCheck = false,
    skipSubscriptionCheck = false,
    fallback,
    hideOnDeny = false,
    children
}: AccessGuardProps) {
    const { userRole, isRoleLoading } = useRole();
    const { hasPermission, isLoading: isPermissionsLoading } = usePermissions();
    const { canUseFeature, tierId, isLoading: isSubscriptionLoading } = useSubscription();

    const isLoading = isRoleLoading || isPermissionsLoading || isSubscriptionLoading;

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <Skeleton className='h-8 w-1/2' />
                    <Skeleton className='h-4 w-3/4' />
                </CardHeader>
                <CardContent>
                    <Skeleton className='h-24 w-full' />
                </CardContent>
            </Card>
        );
    }

    // Check role permission
    let hasRoleAccess = true;
    if (!skipRoleCheck && rolePermission) {
        hasRoleAccess = hasPermission(rolePermission, requiredPermission);
    }

    // Check subscription feature
    let hasSubscriptionAccess = true;
    if (!skipSubscriptionCheck && subscriptionFeature) {
        hasSubscriptionAccess = canUseFeature(subscriptionFeature);
    }

    // Determine which check failed for appropriate messaging
    const roleCheckFailed = !hasRoleAccess;
    const subscriptionCheckFailed = hasRoleAccess && !hasSubscriptionAccess;

    if (!hasRoleAccess || !hasSubscriptionAccess) {
        // Hide completely if requested
        if (hideOnDeny) {
            return null;
        }

        // Use custom fallback if provided
        if (fallback) {
            return <>{fallback}</>;
        }

        // Role check failed - show role-based access denied
        if (roleCheckFailed) {
            return (
                <Card className="text-center">
                    <CardHeader>
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
                            <Lock className="h-6 w-6 text-destructive" />
                        </div>
                        <CardTitle className="mt-4">Access Denied</CardTitle>
                        <CardDescription>
                            You do not have permission to view this content.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground text-sm">
                            Your current role "{userRole || 'not assigned'}" does not have {requiredPermission} permission for "{rolePermission}".
                        </p>
                    </CardContent>
                </Card>
            );
        }

        // Subscription check failed - show upgrade prompt
        if (subscriptionCheckFailed) {
            return (
                <Card className="text-center border-amber-200 dark:border-amber-800 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20">
                    <CardHeader>
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
                            <Crown className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                        </div>
                        <CardTitle className="mt-4">Upgrade Required</CardTitle>
                        <CardDescription>
                            This feature requires a higher subscription tier.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-muted-foreground text-sm">
                            Your current plan ({tierId?.toUpperCase()}) doesn't include this feature.
                            Upgrade to unlock more capabilities!
                        </p>
                        <Link href="/pricing">
                            <Button className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700">
                                <Crown className="mr-2 h-4 w-4" />
                                View Upgrade Options
                            </Button>
                        </Link>
                    </CardContent>
                </Card>
            );
        }
    }

    return <>{children}</>;
}

/**
 * Hook to check access without rendering a guard component.
 * Useful for conditionally showing/hiding elements.
 */
export function useAccess(
    rolePermission?: PermissionKey,
    subscriptionFeature?: FeatureId,
    requiredPermission: 'view' | 'edit' | 'delete' = 'view'
) {
    const { hasPermission, isLoading: isPermissionsLoading } = usePermissions();
    const { canUseFeature, isLoading: isSubscriptionLoading } = useSubscription();

    const hasRoleAccess = rolePermission ? hasPermission(rolePermission, requiredPermission) : true;
    const hasSubscriptionAccess = subscriptionFeature ? canUseFeature(subscriptionFeature) : true;

    return {
        hasAccess: hasRoleAccess && hasSubscriptionAccess,
        hasRoleAccess,
        hasSubscriptionAccess,
        isLoading: isPermissionsLoading || isSubscriptionLoading,
    };
}
