'use client';

import { useEffect, useState } from 'react';
import { Download, Share, SquarePlus, WifiOff, Wifi, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useBrand } from '@/context/brand-context';
import { useTranslations } from 'next-intl';

// Installed-app experience: service worker (offline page), display-mode detection,
// install prompt (Android) / instructions (iOS), and an online/offline banner.

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'pwa-install-dismissed-at';
const DISMISS_DAYS = 14;

function isStandalone(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function recentlyDismissed(): boolean {
    try {
        const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
        return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
    } catch {
        return false;
    }
}

function isIosSafari(): boolean {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

export function PwaProvider() {
    const { brand } = useBrand();
    const t = useTranslations('pwa');
    const appName = brand?.identity?.name || t('theApp');
    const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
    const [showIosHelp, setShowIosHelp] = useState(false);
    const [offline, setOffline] = useState(false);
    const [backOnline, setBackOnline] = useState(false);

    // Service worker + display mode
    useEffect(() => {
        document.documentElement.dataset.displayMode = isStandalone() ? 'standalone' : 'browser';
        if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
            navigator.serviceWorker.register('/sw.js').catch(err => console.warn('[PWA] service worker failed:', err));
        }
    }, []);

    // Install prompt (Android/Chrome) and iOS instructions
    useEffect(() => {
        if (isStandalone() || recentlyDismissed()) return;
        const onPrompt = (e: Event) => {
            e.preventDefault();
            setInstallEvent(e as BeforeInstallPromptEvent);
        };
        window.addEventListener('beforeinstallprompt', onPrompt);
        const iosTimer = isIosSafari() && window.innerWidth < 1024 ? setTimeout(() => setShowIosHelp(true), 4000) : undefined;
        const onInstalled = () => setInstallEvent(null);
        window.addEventListener('appinstalled', onInstalled);
        return () => {
            window.removeEventListener('beforeinstallprompt', onPrompt);
            window.removeEventListener('appinstalled', onInstalled);
            if (iosTimer) clearTimeout(iosTimer);
        };
    }, []);

    // Online / offline
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const goOffline = () => { setOffline(true); setBackOnline(false); };
        const goOnline = () => {
            setOffline(false);
            setBackOnline(true);
            timer = setTimeout(() => setBackOnline(false), 2500);
        };
        window.addEventListener('offline', goOffline);
        window.addEventListener('online', goOnline);
        return () => {
            window.removeEventListener('offline', goOffline);
            window.removeEventListener('online', goOnline);
            if (timer) clearTimeout(timer);
        };
    }, []);

    const dismiss = () => {
        try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { /* private mode */ }
        setInstallEvent(null);
        setShowIosHelp(false);
    };

    const install = async () => {
        if (!installEvent) return;
        await installEvent.prompt();
        await installEvent.userChoice.catch(() => null);
        setInstallEvent(null);
    };

    return (
        <>
            {(offline || backOnline) && (
                <div
                    role="status"
                    className={`fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white shadow-md transition-colors ${offline ? 'bg-amber-600' : 'bg-emerald-600'}`}
                    style={{ paddingTop: 'calc(0.5rem + env(safe-area-inset-top))' }}
                >
                    {offline ? <WifiOff className="h-4 w-4" /> : <Wifi className="h-4 w-4" />}
                    {offline ? t('offline') : t('backOnline')}
                </div>
            )}

            {(installEvent || showIosHelp) && (
                <div
                    data-testid="pwa-install-banner"
                    className="fixed inset-x-3 z-50 rounded-2xl border bg-card/95 p-3 shadow-2xl backdrop-blur-xl md:inset-x-auto md:right-4 md:w-96"
                    style={{ top: 'calc(4.25rem + env(safe-area-inset-top))' }}
                >
                    <div className="flex items-start gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element -- tiny generated icon */}
                        <img src="/app-icon/96" alt="" className="h-11 w-11 shrink-0 rounded-xl" />
                        <div className="min-w-0 flex-1 text-sm">
                            <p className="font-semibold">{t('installTitle', { app: appName })}</p>
                            {installEvent ? (
                                <p className="text-muted-foreground">{t('installBody')}</p>
                            ) : (
                                <p className="text-muted-foreground">
                                    {t.rich('iosSteps', {
                                        share: chunks => <><Share className="inline h-4 w-4 align-text-bottom" /> <span className="font-medium">{chunks}</span></>,
                                        add: chunks => <><SquarePlus className="inline h-4 w-4 align-text-bottom" /> <span className="font-medium">{chunks}</span></>,
                                    })}
                                </p>
                            )}
                            {installEvent && (
                                <Button size="sm" className="mt-2 gap-1.5" onClick={install}>
                                    <Download className="h-4 w-4" /> {t('installButton')}
                                </Button>
                            )}
                        </div>
                        <button type="button" onClick={dismiss} aria-label={t('notNow')} className="rounded-full p-1 text-muted-foreground hover:bg-muted">
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
