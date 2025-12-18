
'use client';

import { ContentFormDialog } from '@/components/content-form-dialog';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// This page is now a wrapper to open the dialog automatically.
// This preserves the /create route.
export default function CreateContentPage() {
    const router = useRouter();
    
    // The onOpenChange callback will be triggered with `false` when the dialog is closed.
    // When that happens, we navigate the user back to the main contents page.
    const handleDialogClose = (isOpen: boolean) => {
        if (!isOpen) {
            router.push('/contents');
        }
    };

    // We pass `true` to `defaultOpen` to have it open automatically on page load.
    return (
        <ContentFormDialog defaultOpen onOpenChange={handleDialogClose}>
            {/* The trigger is not needed here since it opens by default, but the component requires a child. */}
            <div />
        </ContentFormDialog>
    );
}

