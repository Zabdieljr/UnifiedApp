// Languages the app speaks. The person's choice lives in the NEXT_LOCALE cookie (and their profile);
// nothing switches automatically. English is the default until they choose.
export const LOCALES = ['en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'NEXT_LOCALE';

export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', es: 'Español' };

export function isLocale(value: unknown): value is Locale {
    return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** What to do with posts/comments written in another language. */
export type TranslationMode = 'button' | 'auto' | 'off';
export const TRANSLATION_MODES: TranslationMode[] = ['button', 'auto', 'off'];
