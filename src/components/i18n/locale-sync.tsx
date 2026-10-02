'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { chooseLanguageAction, getLanguagePreferencesAction, saveLanguagePreferencesAction } from '@/app/actions/language-actions';
import { LOCALE_COOKIE } from '@/i18n/config';

const SYNCED_KEY = 'locale-synced';

/**
 * Keeps a signed-in member's language the same on every device: their saved profile language
 * wins over this device's cookie. A choice made before signing in is saved to the profile.
 * Runs once per browser session.
 */
export function LocaleSync({ userId }: { userId?: string }) {
    const locale = useLocale();
    const router = useRouter();

    useEffect(() => {
        if (!userId) return;
        try {
            if (sessionStorage.getItem(SYNCED_KEY) === userId) return;
            sessionStorage.setItem(SYNCED_KEY, userId);
        } catch { /* private mode: sync every time */ }

        (async () => {
            const token = await getIdTokenOrThrow();
            const { prefs } = await getLanguagePreferencesAction(token);
            if (!prefs) return;
            if (prefs.language && prefs.language !== locale) {
                await chooseLanguageAction(prefs.language);
                router.refresh();
            } else if (!prefs.language && document.cookie.includes(`${LOCALE_COOKIE}=`)) {
                await saveLanguagePreferencesAction(token, { language: locale });
            }
        })().catch(() => {});
    }, [userId, locale, router]);

    return null;
}
