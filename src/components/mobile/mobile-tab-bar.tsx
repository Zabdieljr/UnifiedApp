'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isImmersiveRoute } from '@/lib/immersive-route';
import { useTranslations } from 'next-intl';
import { Users2, Radio, GraduationCap, Bot, Menu, type LucideIcon } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

interface Tab {
    href?: string;
    label: string;
    icon: LucideIcon;
    /** Other paths that count as this tab */
    match?: string[];
}

const TABS: Tab[] = [
    { href: '/community', label: 'Community', icon: Users2, match: ['/community', '/members', '/profile', '/topics'] },
    { href: '/rooms', label: 'Live', icon: Radio, match: ['/rooms', '/live'] },
    { href: '/academy', label: 'Academy', icon: GraduationCap, match: ['/academy'] },
    { href: '/career-advisor', label: 'Advisor', icon: Bot, match: ['/career-advisor'] },
    { label: 'Menu', icon: Menu },
];

/** A light tap feel on phones that support vibration (Android). Ignored elsewhere. */
function haptic() {
    try { navigator.vibrate?.(8); } catch { /* not supported */ }
}

/** Phone-only bottom navigation (hidden from md up, where the sidebar is visible). */
export function MobileTabBar() {
    const pathname = usePathname();
    const { setOpenMobile, openMobile } = useSidebar();
    const t = useTranslations('tabs');

    const isActive = (tab: Tab) =>
        !!tab.match?.some(p => pathname === p || pathname.startsWith(p + '/'));

    // Inside a room/stream the room's own controls take the bottom of the screen
    if (isImmersiveRoute(pathname)) return null;

    return (
        <nav
            aria-label={t('main')}
            data-testid="mobile-tab-bar"
            className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/85 backdrop-blur-xl supports-[backdrop-filter]:bg-card/70 md:hidden"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
            <ul className="mx-auto grid max-w-lg grid-cols-5">
                {TABS.map(tab => {
                    const active = tab.href ? isActive(tab) : openMobile;
                    const content = (
                        <span className="flex flex-col items-center gap-0.5 py-2">
                            <span className={cn(
                                'flex h-7 w-12 items-center justify-center rounded-full transition-all duration-200',
                                active ? 'bg-primary/15 text-primary scale-105' : 'text-muted-foreground',
                            )}>
                                <tab.icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                            </span>
                            <span className={cn('max-w-full truncate text-[11px] leading-tight', active ? 'font-semibold text-primary' : 'text-muted-foreground')}>
                                {t(tab.label.toLowerCase() as 'community' | 'live' | 'academy' | 'advisor' | 'menu')}
                            </span>
                        </span>
                    );
                    return (
                        <li key={tab.label} className="min-w-0">
                            {tab.href ? (
                                <Link href={tab.href} onClick={haptic} aria-current={active ? 'page' : undefined} className="block active:scale-95 transition-transform">
                                    {content}
                                </Link>
                            ) : (
                                <button type="button" onClick={() => { haptic(); setOpenMobile(!openMobile); }} className="block w-full active:scale-95 transition-transform" aria-expanded={openMobile}>
                                    {content}
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
