'use server';

import { adminDb } from '@/firebase/admin';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

export type SearchCategory = 'all' | 'users' | 'posts' | 'courses' | 'streams' | 'products' | 'pages';

export interface SearchResult {
    id: string;
    type: SearchCategory;
    title: string;
    subtitle?: string;
    icon?: string; // We'll pass icon name or handle on client
    imageUrl?: string;
    url: string;
    badge?: string;
}

export async function globalSearchAction(idToken: string, query: string): Promise<{ results: SearchResult[] }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { results: [] };
    if (!query || query.trim().length === 0) {
        return { results: [] };
    }

    const q = query.toLowerCase();
    const results: SearchResult[] = [];

    try {
        // Parallel queries
        const [usersSnap, topicsSnap, coursesSnap] = await Promise.all([
            adminDb.collection('users').get(), // Optimize with limits in real app
            adminDb.collection('topics').limit(20).get(),
            adminDb.collection('courses').limit(20).get()
        ]);

        // Process Users
        usersSnap.forEach(doc => {
            const data = doc.data();
            const name = data.displayName || data.name || 'Unknown';
            if (name.toLowerCase().includes(q)) {
                results.push({
                    id: doc.id,
                    type: 'users',
                    title: name,
                    subtitle: data.role || 'Member',
                    imageUrl: data.photoURL || data.avatarUrl,
                    url: `/profile/${doc.id}`, // or handle/slug if available
                });
            }
        });

        // Process Topics (Posts)
        topicsSnap.forEach(doc => {
            const data = doc.data();
            const title = data.title || 'Untitled';
            if (title.toLowerCase().includes(q)) {
                results.push({
                    id: doc.id,
                    type: 'posts',
                    title: title,
                    subtitle: data.category || 'Topic',
                    url: `/community/topic/${doc.id}`,
                });
            }
        });

        // Process Courses
        coursesSnap.forEach(doc => {
            const data = doc.data();
            const title = data.title || 'Untitled Course';
            if (title.toLowerCase().includes(q)) {
                results.push({
                    id: doc.id,
                    type: 'courses',
                    title: title,
                    subtitle: `${data.lessonsCount || 0} lessons`,
                    url: `/academy/course/${doc.id}`,
                });
            }
        });

        // Add some static pages matches
        const pages = [
            { title: 'Dashboard', url: '/dashboard', type: 'pages' },
            { title: 'Settings', url: '/settings', type: 'pages' },
            { title: 'Credits', url: '/credits', type: 'pages' },
            { title: 'Consultations', url: '/video-consultations', type: 'pages' },
            { title: 'Go Live', url: '/live/studio', type: 'pages' },
        ] as const;

        pages.forEach(p => {
            if (p.title.toLowerCase().includes(q)) {
                results.push({
                    id: p.url,
                    type: p.type as SearchCategory,
                    title: p.title,
                    url: p.url,
                });
            }
        });

        return { results: results.slice(0, 20) }; // Limit total results
    } catch (error) {
        console.error('[globalSearchAction] Error:', error);
        return { results: [] };
    }
}
