'use client';

/**
 * PermissionGate — Route-level permission enforcement.
 *
 * Reads the current pathname and maps it to the required PermissionKey,
 * then checks the user's permissions. Shows an access-denied card if denied.
 *
 * This closes the "security-by-obscurity" gap where users could bypass
 * sidebar filtering by navigating directly to restricted URLs.
 */

import { usePathname } from 'next/navigation';
import { usePermissions, PermissionKey } from '@/hooks/use-permissions';
import { ShieldAlert, ArrowLeft, PackageX } from 'lucide-react';
import { useBrand } from '@/context/brand-context';
import { isAgricultureEnabled, isAgricultureRoute } from '@/lib/brand/packs';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

// Route prefix → PermissionKey mapping
// More specific routes must come BEFORE less specific ones
const ROUTE_PERMISSION_MAP: { prefix: string; permission: PermissionKey; action?: 'view' | 'edit' | 'delete' }[] = [
    // Admin pages
    { prefix: '/admin/legal', permission: 'LegalStudio' },
    { prefix: '/admin/billing', permission: 'Billing' },
    { prefix: '/admin/support', permission: 'Users' },

    // User management
    { prefix: '/users/roles', permission: 'Users' },
    { prefix: '/users/analysis', permission: 'Users' },
    { prefix: '/users/security', permission: 'Users' },
    { prefix: '/users/engagement', permission: 'Users' },
    { prefix: '/users', permission: 'Users' },

    // Content moderation (requires delete permission)
    { prefix: '/community/reports', permission: 'Moderation', action: 'delete' },

    // Creator Studio
    { prefix: '/creator', permission: 'Analytics' },
    { prefix: '/subscription/studio', permission: 'Users' },
    { prefix: '/analytics', permission: 'Analytics' },
    { prefix: '/crm', permission: 'CRM' },
    { prefix: '/contents', permission: 'Contents' },
    { prefix: '/media', permission: 'Media' },

    // Community & Social
    { prefix: '/community', permission: 'Community' },
    { prefix: '/members', permission: 'Members' },
    { prefix: '/rooms', permission: 'LiveStreaming' },
    { prefix: '/live', permission: 'LiveStreaming' },
    { prefix: '/topics', permission: 'Topics' },

    // Business
    { prefix: '/shop', permission: 'Shop' },
    { prefix: '/credits', permission: 'Credits' },
    { prefix: '/sponsors', permission: 'Sponsors' },

    // Tools
    { prefix: '/academy', permission: 'Academy' },
    { prefix: '/video-consultations', permission: 'VideoCalls' },
    { prefix: '/expert-dashboard', permission: 'VideoCalls' },
    { prefix: '/expert-availability', permission: 'VideoCalls' },
    { prefix: '/consultations', permission: 'Consultations' },
    { prefix: '/advisors', permission: 'Advisors' },
    { prefix: '/pests', permission: 'Pests' },
    { prefix: '/pest-identification', permission: 'Pest ID' },
    { prefix: '/moon-phase', permission: 'Moon Phase' },

    // AI
    { prefix: '/ai-consultant', permission: 'AI' },
    { prefix: '/ai-summary', permission: 'AI' },

    // Platform essentials
    { prefix: '/messages', permission: 'Messages' },
    { prefix: '/notifications', permission: 'Notifications' },
    { prefix: '/bookmarks', permission: 'Bookmarks' },
    { prefix: '/test-call', permission: 'InstantCall' },
    { prefix: '/settings/branding', permission: 'Branding' },
];

// These routes are always accessible (no permission check)
const ALWAYS_ACCESSIBLE = [
    '/dashboard',
    '/settings',
    '/pricing',
    '/subscription',
    '/orders',
    '/legal',
    '/profile',
];

export function PermissionGate({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const { hasPermission, isLoading } = usePermissions();
    const { brand, isLoading: isBrandLoading } = useBrand();

    // Don't block during loading — show children with loading state handled elsewhere
    if (isLoading) {
        return <>{children}</>;
    }

    // Industry-pack pages are hidden unless the brand switched the pack on (Branding settings)
    if (!isBrandLoading && isAgricultureRoute(pathname) && !isAgricultureEnabled(brand)) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="max-w-md w-full text-center space-y-6">
                    <div className="mx-auto w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
                        <PackageX className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-2xl font-bold tracking-tight">Feature not enabled</h2>
                        <p className="text-muted-foreground text-sm">
                            This feature isn't enabled for your organization.
                        </p>
                    </div>
                    <Button asChild variant="outline">
                        <Link href="/dashboard" className="inline-flex items-center gap-2">
                            <ArrowLeft className="h-4 w-4" />
                            Back to Dashboard
                        </Link>
                    </Button>
                </div>
            </div>
        );
    }

    // Check if route is always accessible
    const isAlwaysAccessible = ALWAYS_ACCESSIBLE.some(
        route => pathname === route || pathname.startsWith(route + '/')
    );

    if (isAlwaysAccessible) {
        return <>{children}</>;
    }

    // Find the matching route permission
    const match = ROUTE_PERMISSION_MAP.find(
        route => pathname === route.prefix || pathname.startsWith(route.prefix + '/')
    );

    // No match = unknown route, allow access (handled by Next.js 404)
    if (!match) {
        return <>{children}</>;
    }

    // Check permission
    const action = match.action || 'view';
    const isAuthorized = hasPermission(match.permission, action);

    if (isAuthorized) {
        return <>{children}</>;
    }

    // Access Denied
    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="max-w-md w-full text-center space-y-6">
                <div className="mx-auto w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center">
                    <ShieldAlert className="h-8 w-8 text-destructive" />
                </div>
                <div className="space-y-2">
                    <h2 className="text-2xl font-bold tracking-tight">Access Denied</h2>
                    <p className="text-muted-foreground text-sm">
                        You don't have permission to access this page.
                        Contact your administrator if you believe this is an error.
                    </p>
                </div>
                <Button asChild variant="outline">
                    <Link href="/dashboard" className="inline-flex items-center gap-2">
                        <ArrowLeft className="h-4 w-4" />
                        Back to Dashboard
                    </Link>
                </Button>
            </div>
        </div>
    );
}
