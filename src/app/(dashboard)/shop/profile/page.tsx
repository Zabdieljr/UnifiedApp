'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Shop Profile Page - Redirects to unified settings
 * 
 * This page now redirects to the unified Settings page with the Shop tab selected.
 * All profile and shipping address management is handled in one place.
 */
export default function ShopProfilePage() {
    const router = useRouter();

    useEffect(() => {
        router.replace('/settings?tab=shop');
    }, [router]);

    return (
        <div className="container mx-auto py-8 px-4 max-w-2xl">
            <Skeleton className="h-10 w-48 mb-6" />
            <Skeleton className="h-64 w-full" />
            <p className="text-center text-muted-foreground mt-4">Redirecting to Settings...</p>
        </div>
    );
}
