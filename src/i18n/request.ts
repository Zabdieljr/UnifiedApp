import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from './config';
import { applyOverrides, getOverrides, mergeMessages } from './overrides';
import en from '../../messages/en.json';
import es from '../../messages/es.json';

// The language comes only from the person's own choice (cookie, set from Settings or the
// one-time suggestion). No URL prefixes and no automatic switching.
export default getRequestConfig(async () => {
    const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
    const locale = isLocale(saved) ? saved : DEFAULT_LOCALE;
    // Missing Spanish lines fall back to English; owner corrections go on top
    const base = locale === 'es' ? mergeMessages(en, es) : en;
    return {
        locale,
        messages: applyOverrides(base, await getOverrides(locale)),
        onError: (error) => {
            if (process.env.NODE_ENV !== 'production') console.warn('[i18n]', error.message);
        },
    };
});
