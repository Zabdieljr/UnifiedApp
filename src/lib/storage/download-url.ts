// Pure helpers for Firebase Storage download URLs (safe to import anywhere).

/**
 * Extracts the bucket and object path from a Firebase Storage download URL, e.g.
 * https://firebasestorage.googleapis.com/v0/b/<bucket>/o/<encoded path>?alt=media&token=…
 * Returns null for anything else.
 */
export function parseStorageDownloadUrl(url: string): { bucket: string; path: string } | null {
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        return null;
    }
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'firebasestorage.googleapis.com') return null;
    const match = parsed.pathname.match(/^\/v0\/b\/([^/]+)\/o\/(.+)$/);
    if (!match) return null;
    try {
        const path = decodeURIComponent(match[2]);
        if (!path || path.includes('..')) return null;
        return { bucket: decodeURIComponent(match[1]), path };
    } catch {
        return null;
    }
}
