import { adminDb } from '@/firebase/admin';
import type { Locale } from './config';

// Corrections made by the owner on the translation review page, stored in Firestore
// `translation_overrides/{locale}` as { messages: { "nav.items.Community": "Comunidad" } }.
// Applied over the message files so fixes go live without a deploy. Cached for a minute.

type Flat = Record<string, string>;
const CACHE_MS = 60_000;
const cache = new Map<Locale, { at: number; value: Flat }>();

export async function getOverrides(locale: Locale): Promise<Flat> {
    const hit = cache.get(locale);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
    let value: Flat = {};
    try {
        const snap = await adminDb.doc(`translation_overrides/${locale}`).get();
        const messages = snap.get('messages');
        if (messages && typeof messages === 'object') value = messages as Flat;
    } catch (error) {
        console.warn('[i18n] Could not load translation overrides:', error);
    }
    cache.set(locale, { at: Date.now(), value });
    return value;
}

export function clearOverridesCache(locale?: Locale) {
    if (locale) cache.delete(locale);
    else cache.clear();
}

/** Set "a.b.c" keys into a nested messages object (returns a copy). */
export function applyOverrides<T extends Record<string, unknown>>(messages: T, overrides: Flat): T {
    const out = structuredClone(messages) as Record<string, unknown>;
    for (const [path, text] of Object.entries(overrides)) {
        if (typeof text !== 'string' || !text.trim()) continue;
        const parts = path.split('.');
        let node = out;
        for (const part of parts.slice(0, -1)) {
            if (typeof node[part] !== 'object' || node[part] === null) node[part] = {};
            node = node[part] as Record<string, unknown>;
        }
        node[parts[parts.length - 1]] = text;
    }
    return out as T;
}

/** Deep merge: `over` wins, anything it lacks comes from `base` (missing Spanish → English). */
export function mergeMessages(base: Record<string, unknown>, over: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = { ...base };
    for (const [key, value] of Object.entries(over)) {
        const prev = out[key];
        out[key] = value && typeof value === 'object' && prev && typeof prev === 'object'
            ? mergeMessages(prev as Record<string, unknown>, value as Record<string, unknown>)
            : value;
    }
    return out;
}
