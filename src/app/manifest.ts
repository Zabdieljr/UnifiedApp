import type { MetadataRoute } from 'next';
import { getBrandBasics } from '@/lib/brand/server-brand';

// Installable app (PWA) manifest, built from the brand so every white-label brand installs as
// its own app: name, icon, colors, start page and home-screen shortcuts (long-press the icon).
export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
    const brand = await getBrandBasics();
    const icon = (size: number, purpose: 'any' | 'maskable') => ({
        src: `/app-icon/${size}${purpose === 'maskable' ? '?maskable=1' : ''}`,
        sizes: `${size}x${size}`,
        type: 'image/png',
        purpose,
    });
    const shortcut = (name: string, url: string) => ({
        name,
        short_name: name,
        url,
        icons: [{ src: '/app-icon/96', sizes: '96x96', type: 'image/png' }],
    });
    return {
        id: '/',
        name: brand.name,
        short_name: brand.name.length > 12 ? brand.name.slice(0, 12) : brand.name,
        description: brand.tagline,
        start_url: '/community',
        scope: '/',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'portrait',
        background_color: brand.background,
        theme_color: brand.primary,
        categories: ['social', 'education', 'business'],
        icons: [icon(192, 'any'), icon(512, 'any'), icon(192, 'maskable'), icon(512, 'maskable')],
        shortcuts: [
            shortcut('Career Advisor', '/career-advisor'),
            shortcut('Live Rooms', '/rooms'),
            shortcut('Academy', '/academy'),
            shortcut('Messages', '/messages'),
        ],
    };
}
