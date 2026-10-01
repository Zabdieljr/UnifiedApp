'use client';

import { useEffect } from 'react';
import { useTotalUnreadCount } from '@/hooks/use-total-unread-count';

/** Shows the unread-message count on the installed app's icon (Badging API; ignored where unsupported). */
export function AppBadgeSync({ userId }: { userId?: string }) {
    const unread = useTotalUnreadCount(userId);

    useEffect(() => {
        const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
        if (!nav.setAppBadge) return;
        (unread > 0 ? nav.setAppBadge(unread) : nav.clearAppBadge?.())?.catch(() => { /* not allowed here */ });
    }, [unread]);

    return null;
}
