'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBrand } from '@/context/brand-context';
import { useTranslations } from 'next-intl';

// "New version ready" notice for open tabs and installed apps (Android, iOS, desktop).
// Every build has a unique stamp (next.config.mjs). When the server's stamp differs from the one
// this page loaded with, offer a one-tap update (a reload). Checks when the app comes back to the
// screen, when the connection returns, and every 15 minutes. If the page calls a server action
// that the newer deploy no longer has ("Server Action ... was not found"), show it right away.

const LOADED_VERSION = process.env.NEXT_PUBLIC_APP_VERSION;
const CHECK_EVERY_MS = 15 * 60 * 1000;
const OUTDATED_ERROR = /UnrecognizedActionError|Server Action .* was not found on the server|failed-to-find-server-action/;

export function UpdateNotice() {
    const { brand } = useBrand();
    const t = useTranslations('pwa');
    const appName = brand?.identity?.name || t('theApp');
    const [newVersion, setNewVersion] = useState<string | null>(null);
    const [dismissed, setDismissed] = useState<string | null>(null);
    const [updating, setUpdating] = useState(false);

    useEffect(() => {
        if (!LOADED_VERSION) return;
        let lastCheck = 0;
        const check = async () => {
            if (document.visibilityState !== 'visible' || !navigator.onLine) return;
            if (Date.now() - lastCheck < 30_000) return; // focus + visibility fire together
            lastCheck = Date.now();
            try {
                const res = await fetch('/api/version', { cache: 'no-store' });
                if (!res.ok) return;
                const { version } = (await res.json()) as { version: string | null };
                if (version && version !== LOADED_VERSION) setNewVersion(version);
            } catch { /* offline or deploying: try again later */ }
        };
        // This page is older than the server: offer the update now
        const onOutdated = (reason: unknown) => {
            const text = reason instanceof Error ? `${reason.name} ${reason.message}` : String(reason ?? '');
            if (OUTDATED_ERROR.test(text)) setNewVersion(v => v ?? 'newer');
        };
        const onRejection = (e: PromiseRejectionEvent) => onOutdated(e.reason);
        const onError = (e: ErrorEvent) => onOutdated(e.error ?? e.message);
        const timer = setInterval(check, CHECK_EVERY_MS);
        document.addEventListener('visibilitychange', check);
        window.addEventListener('focus', check);
        window.addEventListener('online', check);
        window.addEventListener('unhandledrejection', onRejection);
        window.addEventListener('error', onError);
        return () => {
            window.removeEventListener('unhandledrejection', onRejection);
            window.removeEventListener('error', onError);
            clearInterval(timer);
            document.removeEventListener('visibilitychange', check);
            window.removeEventListener('focus', check);
            window.removeEventListener('online', check);
        };
    }, []);

    const update = async () => {
        setUpdating(true);
        try {
            const reg = await navigator.serviceWorker?.getRegistration();
            await reg?.update();
        } catch { /* reload anyway */ }
        window.location.reload();
    };

    if (!newVersion || dismissed === newVersion) return null;

    return (
        <div
            role="status"
            data-testid="app-update-banner"
            className="fixed inset-x-3 z-[55] mx-auto max-w-md rounded-2xl border bg-card/95 p-3 shadow-2xl backdrop-blur-xl bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-6 md:left-6 md:right-auto md:mx-0 md:w-96"
        >
            <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Sparkles className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold">{t('updateTitle', { app: appName })}</p>
                    <p className="text-muted-foreground">{t('updateBody')}</p>
                </div>
                <Button size="sm" className="gap-1.5" onClick={update} disabled={updating}>
                    <RefreshCw className={updating ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} /> {t('updateButton')}
                </Button>
                <button type="button" onClick={() => setDismissed(newVersion)} aria-label={t('later')} className="rounded-full p-1 text-muted-foreground hover:bg-muted">
                    <X className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
