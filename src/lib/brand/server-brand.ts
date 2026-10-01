// Server-side only: the brand basics the installable app needs (name, colors, logo).
// Falls back to neutral defaults if the brand can't be read (e.g. during a build).

export interface BrandBasics {
    name: string;
    tagline: string;
    logoUrl: string | null;
    primary: string;
    background: string;
}

const FALLBACK: BrandBasics = {
    name: 'Community',
    tagline: 'Community, live events, learning and more in one app',
    logoUrl: null,
    primary: '#16A34A',
    background: '#FFFFFF',
};

const HEX = /^#[0-9a-fA-F]{6}$/;

export async function getBrandBasics(): Promise<BrandBasics> {
    try {
        const { adminDb } = await import('@/firebase/admin');
        const data = (await adminDb.doc('settings/brand').get()).data();
        const colors = data?.theme?.colors || {};
        return {
            name: data?.identity?.name || FALLBACK.name,
            tagline: data?.identity?.tagline || FALLBACK.tagline,
            logoUrl: data?.identity?.logoUrl || null,
            primary: HEX.test(colors.primary || '') ? colors.primary : FALLBACK.primary,
            background: HEX.test(colors.background || '') ? colors.background : FALLBACK.background,
        };
    } catch {
        return FALLBACK;
    }
}
