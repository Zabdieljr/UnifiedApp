// Industry packs: optional feature sets a brand switches on in Branding settings.
// The core app is industry-neutral; a pack adds vertical-specific screens.

/** Pages that belong to the Agriculture pack (pests, pest ID, moon phase, farming AI advisor). */
export const AGRICULTURE_ROUTES = ['/pests', '/pest-identification', '/moon-phase', '/ai-consultant'];

export function isAgricultureRoute(pathname: string): boolean {
    return AGRICULTURE_ROUTES.some(route => pathname === route || pathname.startsWith(route + '/'));
}

/** Packs are off unless the brand explicitly turns them on. */
export function isAgricultureEnabled(brand: { modules?: { agriculture?: boolean } } | null | undefined): boolean {
    return brand?.modules?.agriculture === true;
}
