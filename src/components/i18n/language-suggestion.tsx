'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { Languages, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUser } from '@/firebase';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { chooseLanguageAction } from '@/app/actions/language-actions';
import { LOCALE_COOKIE } from '@/i18n/config';
import { isImmersiveRoute } from '@/lib/immersive-route';
import es from '../../../messages/es.json';

// One-time, polite suggestion for people whose device is in Spanish while the app is in English.
// Nothing switches by itself: they tap "Cambiar a español" or "No, gracias" (both are remembered).
// Written in Spanish on purpose: it's for people who may not read English.

function hasSavedChoice(): boolean {
    return document.cookie.split(';').some(c => c.trim().startsWith(`${LOCALE_COOKIE}=`));
}

function deviceSpeaksSpanish(): boolean {
    return (navigator.languages?.length ? navigator.languages : [navigator.language]).some(l => l?.toLowerCase().startsWith('es'));
}

export function LanguageSuggestion() {
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();
    const { user } = useUser();
    const [show, setShow] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (locale !== 'en') return;
        const timer = setTimeout(() => {
            if (!hasSavedChoice() && deviceSpeaksSpanish()) setShow(true);
        }, 1500);
        return () => clearTimeout(timer);
    }, [locale]);

    const choose = async (target: 'es' | 'en') => {
        // Close right away and remember the choice on this device; the server (profile, and the
        // switch to Spanish) catches up in the background
        setShow(false);
        setBusy(true);
        document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=31536000; samesite=lax`;
        const token = user ? await getIdTokenOrThrow().catch(() => undefined) : undefined;
        await chooseLanguageAction(target, token).catch(() => {});
        setBusy(false);
        if (target === 'es') router.refresh();
    };

    if (!show || isImmersiveRoute(pathname)) return null;

    const t = es.language;
    return (
        <div
            role="dialog"
            aria-label={t.suggestTitle}
            data-testid="language-suggestion"
            className="fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[55] mx-auto max-w-md rounded-2xl border bg-card/95 p-3 shadow-2xl backdrop-blur-xl md:bottom-6 md:left-auto md:right-6 md:mx-0 md:w-96"
        >
            <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Languages className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold">{t.suggestTitle}</p>
                    <p className="text-muted-foreground">{t.suggestBody}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => choose('es')} disabled={busy}>{t.suggestAccept}</Button>
                        <Button size="sm" variant="ghost" onClick={() => choose('en')} disabled={busy}>{t.suggestDecline}</Button>
                    </div>
                </div>
                <button type="button" onClick={() => choose('en')} aria-label={t.suggestDecline} className="rounded-full p-1 text-muted-foreground hover:bg-muted">
                    <X className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
