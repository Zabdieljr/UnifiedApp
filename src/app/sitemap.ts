import type { MetadataRoute } from 'next';
import { adminDb } from '@/firebase/admin';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

const STATIC_ROUTES: MetadataRoute.Sitemap = [
    {
        url: `${BASE_URL}/discover`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.9,
    },
    {
        url: `${BASE_URL}/discover/community`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
    },
    {
        url: `${BASE_URL}/discover/academy`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
    },
    {
        url: `${BASE_URL}/discover/experts`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
    },
    {
        url: `${BASE_URL}/discover/ai`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
    },
    {
        url: `${BASE_URL}/discover/core`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.7,
    },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    let dynamicRoutes: MetadataRoute.Sitemap = [];

    try {
        const snap = await adminDb
            .collection('discover_content')
            .where('status', '==', 'published')
            .orderBy('publishedAt', 'desc')
            .limit(500)
            .get();

        dynamicRoutes = snap.docs.map(doc => {
            const d = doc.data();
            const publishedAt: Date = d.publishedAt?.toDate?.() ?? new Date();
            const category: string = d.category ?? 'community';

            return {
                url: `${BASE_URL}/discover/${category}/${doc.id}`,
                lastModified: publishedAt,
                changeFrequency: 'weekly' as const,
                priority: 0.6,
            };
        });
    } catch {
        // Firestore unavailable during build — return static routes only
    }

    return [...STATIC_ROUTES, ...dynamicRoutes];
}
