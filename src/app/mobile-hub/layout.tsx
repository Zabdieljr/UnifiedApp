'use client';

export const dynamic = 'force-dynamic';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@/firebase';
import { Loader2, Smartphone } from 'lucide-react';
import { motion } from 'framer-motion';

export default function MobileHubLayout({ children }: { children: React.ReactNode }) {
    const { user, isUserLoading } = useUser();
    const router = useRouter();
    const pathname = usePathname();
    const isLoginPage = pathname === '/mobile-hub/login';

    useEffect(() => {
        if (!isUserLoading && !user && !isLoginPage) {
            router.replace('/mobile-hub/login');
        }
    }, [isUserLoading, user, router, isLoginPage]);

    // Let the login page render immediately — it manages its own auth state
    if (isLoginPage) {
        return <div className="min-h-screen bg-[#080B14]">{children}</div>;
    }

    if (isUserLoading) {
        return (
            <div className="flex min-h-screen w-full items-center justify-center bg-[#080B14]">
                <motion.div
                    className="flex flex-col items-center gap-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                >
                    <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
                        <Smartphone className="h-7 w-7 text-white" />
                    </div>
                    <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
                </motion.div>
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="min-h-screen bg-[#080B14] text-white">
            {/* Minimal top bar */}
            <div className="border-b border-white/5 bg-white/[0.02] backdrop-blur-xl">
                <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-sm shadow-cyan-500/40">
                            <Smartphone className="h-4 w-4 text-white" />
                        </div>
                        <span className="font-semibold tracking-tight text-sm">
                            Mobile Hub
                        </span>
                        <span className="h-4 w-px bg-white/10" />
                        <span className="text-xs text-white/30 font-mono">BETA</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50" />
                        <span className="text-xs text-white/40">{user.email}</span>
                    </div>
                </div>
            </div>

            {children}
        </div>
    );
}
