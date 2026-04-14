'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Share2, Copy, Check, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getAnalytics, logEvent } from 'firebase/analytics';
import { firebaseConfig } from '@/firebase';
import { initializeApp, getApps, getApp } from 'firebase/app';

function fireLogEvent(eventName: string, params?: Record<string, string>) {
    try {
        const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
        const analytics = getAnalytics(app);
        logEvent(analytics, eventName, params);
    } catch {
        // Analytics may not be available in all environments
    }
}

// ─── Network definitions ──────────────────────────────────────────────────────

interface Network {
    id: string;
    label: string;
    color: string;
    bg: string;
    buildUrl: (url: string, title: string) => string;
    // Simple SVG paths
    icon: React.ReactNode;
}

const NETWORKS: Network[] = [
    {
        id: 'facebook',
        label: 'Facebook',
        color: 'text-[#1877f2]',
        bg: 'bg-[#1877f2]/10 hover:bg-[#1877f2]/20 border-[#1877f2]/20',
        buildUrl: (u, _t) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}`,
        icon: (
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
        ),
    },
    {
        id: 'instagram',
        label: 'Instagram',
        color: 'text-[#e1306c]',
        bg: 'bg-[#e1306c]/10 hover:bg-[#e1306c]/20 border-[#e1306c]/20',
        // Instagram doesn't have a direct share URL, open their site
        buildUrl: (_u, _t) => `https://www.instagram.com/`,
        icon: (
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
            </svg>
        ),
    },
    {
        id: 'whatsapp',
        label: 'WhatsApp',
        color: 'text-[#25d366]',
        bg: 'bg-[#25d366]/10 hover:bg-[#25d366]/20 border-[#25d366]/20',
        buildUrl: (u, t) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}`,
        icon: (
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
        ),
    },
    {
        id: 'twitter',
        label: 'X / Twitter',
        color: 'text-foreground',
        bg: 'bg-foreground/5 hover:bg-foreground/10 border-border',
        buildUrl: (u, t) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`,
        icon: (
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
        ),
    },
];

// ─── Component ────────────────────────────────────────────────────────────────

export interface SocialShareProps {
    url: string;
    title?: string;
    /** 'button' = show a trigger button, 'inline' = always show the network buttons */
    variant?: 'button' | 'inline';
    /** Extra classes on root */
    className?: string;
}

export function SocialShare({ url, title = '', variant = 'button', className }: SocialShareProps) {
    const [open, setOpen] = useState(variant === 'inline');
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        await navigator.clipboard.writeText(url).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleNetworkClick = (network: Network) => {
        fireLogEvent('share_click', { network: network.id, content_url: url, content_title: title });
        window.open(network.buildUrl(url, title), '_blank', 'noopener,noreferrer,width=600,height=500');
    };

    return (
        <div className={cn('relative', className)}>
            {variant === 'button' && (
                <button
                    onClick={() => setOpen(o => !o)}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground border border-border rounded-lg px-3 py-1.5 transition-colors"
                >
                    <Share2 className="h-3 w-3" />
                    Share
                </button>
            )}

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: variant === 'button' ? 4 : 0 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className={cn(
                            variant === 'button'
                                ? 'absolute left-0 mt-2 z-50 bg-card border border-border rounded-xl shadow-xl p-3 min-w-[220px]'
                                : 'flex flex-wrap gap-2 mt-2'
                        )}
                    >
                        {variant === 'button' && (
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">
                                Share to
                            </p>
                        )}

                        <div className={cn('flex flex-wrap gap-2', variant === 'button' && 'flex-col')}>
                            {NETWORKS.map(net => (
                                <button
                                    key={net.id}
                                    onClick={() => handleNetworkClick(net)}
                                    className={cn(
                                        'flex items-center gap-2.5 rounded-lg border px-3 py-2 transition-colors text-xs font-medium',
                                        net.color, net.bg,
                                        variant === 'button' ? 'w-full' : ''
                                    )}
                                >
                                    {net.icon}
                                    {net.label}
                                    <ExternalLink className="h-2.5 w-2.5 ml-auto opacity-40" />
                                </button>
                            ))}

                            {/* Copy link */}
                            <button
                                onClick={handleCopy}
                                className={cn(
                                    'flex items-center gap-2.5 rounded-lg border px-3 py-2 transition-colors text-xs font-medium',
                                    'text-muted-foreground border-border hover:bg-muted/50',
                                    variant === 'button' ? 'w-full' : ''
                                )}
                            >
                                {copied
                                    ? <Check className="h-4 w-4 text-emerald-500" />
                                    : <Copy className="h-4 w-4" />
                                }
                                {copied ? 'Copied!' : 'Copy Link'}
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
