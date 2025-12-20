/**
 * Utility functions to encode/decode user IDs for URL privacy
 * This prevents raw Firebase UIDs from being visible in URLs
 */

/**
 * Encode a user ID for use in URLs
 * Makes the ID less recognizable while remaining reversible
 */
export function encodeUserId(userId: string): string {
    // Use base64 encoding and make it URL-safe
    if (typeof window !== 'undefined') {
        return btoa(userId)
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=/g, '');
    }
    // Server-side
    return Buffer.from(userId)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
}

/**
 * Decode an encoded user ID from URL
 */
export function decodeUserId(encodedId: string): string {
    // Restore base64 padding and characters
    let base64 = encodedId
        .replace(/-/g, '+')
        .replace(/_/g, '/');

    // Add padding if needed
    const padding = 4 - (base64.length % 4);
    if (padding !== 4) {
        base64 += '='.repeat(padding);
    }

    if (typeof window !== 'undefined') {
        return atob(base64);
    }
    // Server-side
    return Buffer.from(base64, 'base64').toString('utf-8');
}

/**
 * Generate a profile URL with encoded user ID
 */
export function getProfileUrl(userId: string): string {
    return `/profile/${encodeUserId(userId)}`;
}
