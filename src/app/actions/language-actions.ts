'use server';

import { cookies } from 'next/headers';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/firebase/admin';
import { requireRole, requireUser } from '@/lib/security/require-auth';
import { LOCALE_COOKIE, TRANSLATION_MODES, isLocale, type Locale, type TranslationMode } from '@/i18n/config';
import { clearOverridesCache } from '@/i18n/overrides';
import en from '../../../messages/en.json';
import es from '../../../messages/es.json';

const ONE_YEAR = 60 * 60 * 24 * 365;

async function setLocaleCookie(locale: Locale) {
    (await cookies()).set(LOCALE_COOKIE, locale, { path: '/', maxAge: ONE_YEAR, sameSite: 'lax' });
}

/**
 * Choose the app language on this device (the one-time suggestion, or before signing in).
 * Signed-in callers pass their token so the choice is also saved to their profile.
 */
export async function chooseLanguageAction(locale: string, idToken?: string): Promise<{ success: boolean }> {
    if (!isLocale(locale)) return { success: false };
    await setLocaleCookie(locale);
    if (idToken) {
        const caller = await requireUser(idToken);
        if (!('error' in caller)) {
            await adminDb.doc(`users/${caller.uid}`).set({ preferredLanguage: locale }, { merge: true }).catch(() => {});
        }
    }
    return { success: true };
}

export interface LanguagePreferences {
    language: Locale | null;
    translationMode: TranslationMode;
}

/** The signed-in member's saved language and translation preference. */
export async function getLanguagePreferencesAction(idToken: string): Promise<{ prefs?: LanguagePreferences; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    try {
        const d = (await adminDb.doc(`users/${caller.uid}`).get()).data() || {};
        return {
            prefs: {
                language: isLocale(d.preferredLanguage) ? d.preferredLanguage : null,
                translationMode: TRANSLATION_MODES.includes(d.translationMode) ? d.translationMode : 'button',
            },
        };
    } catch (error) {
        console.error('[getLanguagePreferencesAction] Error:', error);
        return { error: 'Could not load your preferences' };
    }
}

/** Save the member's language and/or translation preference (Settings). */
export async function saveLanguagePreferencesAction(
    idToken: string,
    prefs: { language?: string; translationMode?: string },
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const update: Record<string, unknown> = {};
    if (prefs.language !== undefined) {
        if (!isLocale(prefs.language)) return { success: false, error: 'Unknown language' };
        update.preferredLanguage = prefs.language;
    }
    if (prefs.translationMode !== undefined) {
        if (!TRANSLATION_MODES.includes(prefs.translationMode as TranslationMode)) return { success: false, error: 'Unknown option' };
        update.translationMode = prefs.translationMode;
    }
    if (Object.keys(update).length === 0) return { success: true };
    try {
        await adminDb.doc(`users/${caller.uid}`).set(update, { merge: true });
        if (isLocale(prefs.language)) await setLocaleCookie(prefs.language);
        return { success: true };
    } catch (error) {
        console.error('[saveLanguagePreferencesAction] Error:', error);
        return { success: false, error: 'Could not save your preference' };
    }
}

// ============================================
// Translation review (Admin): every English line, its Spanish, and the owner's corrections
// ============================================

function flatten(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(obj)) {
        const path = prefix ? `${prefix}.${key}` : key;
        if (value && typeof value === 'object') Object.assign(out, flatten(value as Record<string, unknown>, path));
        else if (typeof value === 'string') out[path] = value;
    }
    return out;
}

export interface TranslationRow {
    key: string;
    english: string;
    spanish: string;
    correction: string | null;
}

export async function getTranslationReviewAction(idToken: string): Promise<{ rows?: TranslationRow[]; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { error: caller.error };
    try {
        const english = flatten(en);
        const spanish = flatten(es);
        const corrections = ((await adminDb.doc('translation_overrides/es').get()).get('messages') || {}) as Record<string, string>;
        return {
            rows: Object.keys(english).map(key => ({
                key,
                english: english[key],
                spanish: spanish[key] ?? '',
                correction: typeof corrections[key] === 'string' ? corrections[key] : null,
            })),
        };
    } catch (error) {
        console.error('[getTranslationReviewAction] Error:', error);
        return { error: 'Could not load translations' };
    }
}

/** Save (or clear, with null) the owner's correction for one Spanish line. Live within a minute. */
export async function saveTranslationCorrectionAction(
    idToken: string,
    key: string,
    text: string | null,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    if (!(key in flatten(en))) return { success: false, error: 'Unknown line' };
    const value = text === null ? null : String(text).trim().slice(0, 1000);
    try {
        await adminDb.doc('translation_overrides/es').set({
            messages: { [key]: value ? value : FieldValue.delete() },
            updatedAt: FieldValue.serverTimestamp(),
            updatedBy: caller.uid,
        }, { merge: true });
        clearOverridesCache('es');
        return { success: true };
    } catch (error) {
        console.error('[saveTranslationCorrectionAction] Error:', error);
        return { success: false, error: 'Could not save the correction' };
    }
}
