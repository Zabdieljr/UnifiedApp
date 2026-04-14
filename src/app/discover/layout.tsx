'use client';

export const dynamic = 'force-dynamic';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useBrand } from '@/context/brand-context';
import { Sparkles, ArrowRight } from 'lucide-react';

export default function DiscoverLayout({ children }: { children: React.ReactNode }) {
    const { brand } = useBrand();
    const identity = brand?.identity;

    return (
        <div className="min-h-screen bg-black text-white">
            {/* ── Minimal top nav ── */}
            <motion.nav
                className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-10 py-4 bg-black/60 backdrop-blur-xl border-b border-white/[0.06]"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
            >
                {/* Logo */}
                <Link href="/discover" className="flex items-center gap-2.5 group">
                    {identity?.logoUrl ? (
                        <div className="relative h-7 w-7 flex-shrink-0">
                            <Image
                                src={identity.logoUrl}
                                alt={identity.name || 'Logo'}
                                fill
                                sizes="28px"
                                className="object-contain"
                            />
                        </div>
                    ) : (
                        <div className="h-7 w-7 rounded-lg bg-white/10 flex items-center justify-center">
                            <Sparkles className="h-3.5 w-3.5 text-white/70" />
                        </div>
                    )}
                    <span className="text-sm font-semibold tracking-wide text-white/90 group-hover:text-white transition-colors">
                        {identity?.name || 'Discover'}
                    </span>
                </Link>

                {/* Actions */}
                <div className="flex items-center gap-4">
                    <Link
                        href="/"
                        className="hidden sm:block text-xs text-white/50 hover:text-white/80 transition-colors"
                    >
                        Member Login
                    </Link>
                    <Button
                        asChild
                        size="sm"
                        className="rounded-full text-xs px-4 h-8 bg-white text-black hover:bg-white/90 font-medium"
                    >
                        <Link href="/">
                            Sign In
                            <ArrowRight className="ml-1.5 h-3 w-3" />
                        </Link>
                    </Button>
                </div>
            </motion.nav>

            {/* Page content — offset for fixed nav */}
            <main className="pt-[65px]">
                {children}
            </main>

            {/* ── Footer ── */}
            <footer className="border-t border-white/[0.06] px-6 md:px-10 py-10 mt-24">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                        {identity?.logoUrl ? (
                            <div className="relative h-5 w-5">
                                <Image src={identity.logoUrl} alt="" fill sizes="20px" className="object-contain opacity-50" />
                            </div>
                        ) : (
                            <Sparkles className="h-4 w-4 text-white/30" />
                        )}
                        <p className="text-xs text-white/30">
                            © {new Date().getFullYear()} {identity?.name || 'Premium Select Naturals'}. All rights reserved.
                        </p>
                    </div>
                    <div className="flex items-center gap-6">
                        <Link href="/" className="text-xs text-white/30 hover:text-white/60 transition-colors">
                            Member Login
                        </Link>
                        <Link href="/discover" className="text-xs text-white/30 hover:text-white/60 transition-colors">
                            Discover
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
