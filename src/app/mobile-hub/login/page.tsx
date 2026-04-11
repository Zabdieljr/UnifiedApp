'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, onAuthStateChanged } from 'firebase/auth';
import { initializeFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Loader2,
    Lock,
    Mail,
    ArrowRight,
    Smartphone,
    AlertTriangle,
    Zap,
    Shield,
    RefreshCw,
} from 'lucide-react';

function AnimatedGrid() {
    return (
        <div className="absolute inset-0 overflow-hidden opacity-20">
            <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
                        <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(6,182,212,0.3)" strokeWidth="0.5" />
                    </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>
        </div>
    );
}

const features = [
    { icon: Smartphone, label: 'Android APK', sub: 'Latest stable build' },
    { icon: Zap, label: 'iOS TestFlight', sub: 'OTA distribution' },
    { icon: RefreshCw, label: 'Changelogs', sub: 'Full version history' },
    { icon: Shield, label: 'Secure Access', sub: 'Invite-only portal' },
];

export default function MobileHubLoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();
    const { auth } = initializeFirebase();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                router.replace('/mobile-hub');
            } else {
                setIsLoading(false);
            }
        });
        return () => unsubscribe();
    }, [auth, router]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(null);
        try {
            await signInWithEmailAndPassword(auth, email, password);
            router.push('/mobile-hub');
        } catch (err: any) {
            const msg =
                err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential'
                    ? 'Invalid email or password.'
                    : err.code === 'auth/user-not-found'
                        ? 'No account found with this email.'
                        : err.code === 'auth/too-many-requests'
                            ? 'Too many attempts. Try again later.'
                            : 'Authentication failed. Please try again.';
            setError(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex min-h-screen w-full items-center justify-center bg-[#080B14]">
                <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
            </div>
        );
    }

    return (
        <div className="flex min-h-screen w-full bg-[#080B14]">
            {/* Left panel — branding */}
            <div className="hidden lg:flex lg:w-1/2 relative flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0A0F1E] via-[#0D1628] to-[#080B14]">
                <AnimatedGrid />

                {/* Glow orbs */}
                <motion.div
                    className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl"
                    animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
                    transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.div
                    className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full bg-blue-600/15 blur-3xl"
                    animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0.4, 0.2] }}
                    transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
                />

                <div className="relative z-10 max-w-sm px-8 text-center">
                    {/* Logo */}
                    <motion.div
                        className="mx-auto mb-8 h-20 w-20 rounded-3xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-2xl shadow-cyan-500/30"
                        animate={{ y: [0, -8, 0] }}
                        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    >
                        <Smartphone className="h-10 w-10 text-white" />
                    </motion.div>

                    <motion.h1
                        className="text-3xl font-bold mb-2 bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        Mobile Hub
                    </motion.h1>
                    <motion.p
                        className="text-white/40 text-sm mb-12"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                    >
                        Exclusive access portal for registered testers
                    </motion.p>

                    {/* Feature list */}
                    <div className="space-y-3">
                        {features.map((f, i) => (
                            <motion.div
                                key={f.label}
                                className="flex items-center gap-4 bg-white/[0.04] border border-white/[0.06] rounded-2xl px-4 py-3 text-left"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.3 + i * 0.1 }}
                            >
                                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/20 flex items-center justify-center flex-shrink-0">
                                    <f.icon className="h-4 w-4 text-cyan-400" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-white/90">{f.label}</p>
                                    <p className="text-xs text-white/30">{f.sub}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right panel — form */}
            <div className="flex flex-1 items-center justify-center p-8">
                <motion.div
                    className="w-full max-w-md"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3 }}
                >
                    {/* Mobile logo */}
                    <div className="lg:hidden flex justify-center mb-8">
                        <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
                            <Smartphone className="h-8 w-8 text-white" />
                        </div>
                    </div>

                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-white">Sign in</h2>
                        <p className="text-white/40 text-sm mt-1">
                            Access is restricted to registered testers only.
                        </p>
                    </div>

                    <AnimatePresence>
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                className="mb-6"
                            >
                                <Alert className="bg-red-500/10 border-red-500/20 text-red-400">
                                    <AlertTriangle className="h-4 w-4" />
                                    <AlertDescription>{error}</AlertDescription>
                                </Alert>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <form onSubmit={handleLogin} className="space-y-5">
                        <div className="space-y-2">
                            <Label className="text-white/60 text-xs uppercase tracking-wider">Email</Label>
                            <div className="relative">
                                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/20" />
                                <Input
                                    type="email"
                                    placeholder="your@email.com"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="pl-10 h-12 rounded-xl bg-white/[0.04] border-white/[0.08] text-white placeholder:text-white/20 focus:border-cyan-500/50 focus:ring-cyan-500/20"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-white/60 text-xs uppercase tracking-wider">Password</Label>
                            <div className="relative">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/20" />
                                <Input
                                    type="password"
                                    placeholder="••••••••"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="pl-10 h-12 rounded-xl bg-white/[0.04] border-white/[0.08] text-white placeholder:text-white/20 focus:border-cyan-500/50 focus:ring-cyan-500/20"
                                />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full h-12 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/20 border-0 group transition-all"
                        >
                            {isSubmitting ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                                <>
                                    Access Hub
                                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </Button>
                    </form>

                    <p className="mt-8 text-center text-xs text-white/20">
                        Access is granted by invitation only. Contact your administrator.
                    </p>
                </motion.div>
            </div>
        </div>
    );
}
