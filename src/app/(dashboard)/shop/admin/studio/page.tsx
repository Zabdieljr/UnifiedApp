'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

// Dynamic import with SSR disabled to prevent hydration mismatches
// Radix UI components generate unique IDs that differ between server and client
const StudioContent = dynamic(
    () => import('./_components/studio-content'),
    {
        ssr: false,
        loading: () => (
            <div className="fixed inset-0 flex items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        ),
    }
);

export default function StudioPage() {
    return <StudioContent />;
}
