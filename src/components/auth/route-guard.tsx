'use client';

import { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { usePermissions, PermissionKey, PermissionAction } from '@/hooks/use-permissions';
import { Loader2, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface RouteGuardProps {
    /**
     * The feature/permission key to check (e.g., 'Users', 'Dashboard').
     */
    feature: PermissionKey;

    /**
     * The action required to access this route. Defaults to 'view'.
     */
    action?: PermissionAction;

    /**
     * The content to render if access is granted.
     */
    children: ReactNode;

    /**
     * Optional custom unauthorized component.
     */
    fallback?: ReactNode;

    /**
     * If true, shows a loading spinner while checking permissions.
     * Defaults to true.
     */
    showLoading?: boolean;
}

/**
 * A wrapper component that protects routes based on user permissions.
 * Renders children only if the user has the required permission.
 * Otherwise, shows an access denied message or redirects.
 */
export function RouteGuard({
    feature,
    action = 'view',
    children,
    fallback,
    showLoading = true,
}: RouteGuardProps) {
    const router = useRouter();
    const { hasPermission, isLoading, roleName } = usePermissions();

    // Show loading state while permissions are being fetched
    if (isLoading && showLoading) {
        return (
            <div className="flex h-[50vh] w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    // Check if user has permission
    if (!hasPermission(feature, action)) {
        // Use custom fallback if provided
        if (fallback) {
            return <>{fallback}</>;
        }

        // Default access denied UI
        return (
            <div className="flex h-[50vh] w-full items-center justify-center p-4">
                <Card className="max-w-md">
                    <CardHeader className="text-center">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
                            <ShieldAlert className="h-8 w-8 text-destructive" />
                        </div>
                        <CardTitle>Access Denied</CardTitle>
                        <CardDescription>
                            You don't have permission to access this page.
                            {roleName && (
                                <span className="block mt-1 text-xs">
                                    Your current role: <strong>{roleName}</strong>
                                </span>
                            )}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex justify-center gap-2">
                        <Button variant="outline" onClick={() => router.back()}>
                            Go Back
                        </Button>
                        <Button onClick={() => router.push('/dashboard')}>
                            Dashboard
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    // User has permission, render children
    return <>{children}</>;
}

/**
 * A simpler permission check component that renders nothing if access is denied.
 * Useful for conditionally showing UI elements without a fallback.
 */
export function PermissionGate({
    feature,
    action = 'view',
    children,
}: {
    feature: PermissionKey;
    action?: PermissionAction;
    children: ReactNode;
}) {
    const { hasPermission } = usePermissions();

    if (!hasPermission(feature, action)) {
        return null;
    }

    return <>{children}</>;
}
