/**
 * Full-screen pages (inside a live room or stream). On phones they hide the bottom tab bar and
 * the floating support button so the room's own controls are never covered.
 */
export function isImmersiveRoute(pathname: string | null | undefined): boolean {
    return !!pathname && /^\/rooms\/[^/]+/.test(pathname);
}
