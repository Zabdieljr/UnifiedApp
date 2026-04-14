'use client';

import { useEffect } from 'react';
import { getAnalytics, logEvent } from 'firebase/analytics';
import { firebaseConfig } from '@/firebase';
import { initializeApp, getApps, getApp } from 'firebase/app';

interface Props {
    contentId: string;
    category: string;
    type: string;
    title: string;
}

export function DiscoverViewLogger({ contentId, category, type, title }: Props) {
    useEffect(() => {
        try {
            const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
            const analytics = getAnalytics(app);
            logEvent(analytics, 'discover_view', {
                content_id:    contentId,
                content_type:  type,
                content_title: title,
                category,
            });
        } catch {
            // Analytics may not be available in all environments
        }
    }, [contentId, category, type, title]);

    return null;
}
