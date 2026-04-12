'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Smartphone,
    Apple,
    Download,
    ChevronRight,
    CheckCircle2,
    Bug,
    Zap,
    Shield,
    Lock,
    Loader2,
    RefreshCw,
    Star,
    Package,
    FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Static release data (replace with Firestore fetch when ready) ───────────

const ANDROID_RELEASE = {
    version: '2.4.1',
    buildNumber: '241',
    releaseDate: 'April 10, 2026',
    size: '48.2 MB',
    minAndroid: 'Android 8.0+',
    downloadUrl: '#', // Replace with actual Firebase Storage URL
    status: 'stable' as const,
};

const IOS_RELEASE = {
    version: '2.4.0',
    buildNumber: '240',
    releaseDate: 'April 8, 2026',
    size: '62.1 MB',
    minIOS: 'iOS 15.0+',
    testflightUrl: '#', // Replace with TestFlight invite URL
    status: 'beta' as const,
};

const CHANGELOG: {
    version: string;
    date: string;
    type: 'major' | 'minor' | 'patch';
    changes: { category: 'feature' | 'fix' | 'improvement' | 'security'; text: string }[];
}[] = [
    {
        version: '2.4.1',
        date: 'April 10, 2026',
        type: 'patch',
        changes: [
            { category: 'fix', text: 'Resolved crash on startup for Android 8 devices' },
            { category: 'fix', text: 'Fixed notification badge not clearing on read' },
            { category: 'improvement', text: 'Reduced app launch time by 18%' },
        ],
    },
    {
        version: '2.4.0',
        date: 'April 8, 2026',
        type: 'minor',
        changes: [
            { category: 'feature', text: 'New in-app messaging with real-time updates' },
            { category: 'feature', text: 'Community feed redesign with card-based layout' },
            { category: 'improvement', text: 'Overhauled settings screen with grouped sections' },
            { category: 'security', text: 'Upgraded auth token refresh interval to 30 min' },
            { category: 'fix', text: 'Avatar upload no longer stalls on slow connections' },
        ],
    },
    {
        version: '2.3.5',
        date: 'March 28, 2026',
        type: 'patch',
        changes: [
            { category: 'fix', text: 'Follow button permission error resolved' },
            { category: 'fix', text: 'Dark mode color inconsistencies in nav bar' },
            { category: 'improvement', text: 'Smoother scroll animation in topic browser' },
        ],
    },
    {
        version: '2.3.0',
        date: 'March 15, 2026',
        type: 'minor',
        changes: [
            { category: 'feature', text: 'Academy library with offline PDF caching' },
            { category: 'feature', text: 'Push notifications for follows and mentions' },
            { category: 'improvement', text: 'Profile page loading performance +40%' },
            { category: 'security', text: 'Hardened Firestore rule enforcement on client writes' },
        ],
    },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

const categoryMeta = {
    feature: { label: 'Feature', color: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/20', icon: Star },
    fix: { label: 'Fix', color: 'bg-red-500/15 text-red-400 border-red-500/20', icon: Bug },
    improvement: { label: 'Improvement', color: 'bg-amber-500/15 text-amber-400 border-amber-500/20', icon: Zap },
    security: { label: 'Security', color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20', icon: Shield },
};

const versionTypeMeta = {
    major: { label: 'Major', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
    minor: { label: 'Minor', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
    patch: { label: 'Patch', color: 'bg-white/10 text-white/50 border-white/10' },
};

function AccessDenied() {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4">
            <div className="h-16 w-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <Lock className="h-8 w-8 text-red-400" />
            </div>
            <div>
                <h2 className="text-xl font-bold text-white mb-2">Access Restricted</h2>
                <p className="text-white/40 text-sm max-w-xs">
                    Your account is not authorized to access the Mobile Hub. Contact an administrator to request access.
                </p>
            </div>
        </div>
    );
}

function PlatformCard({
    platform,
    version,
    buildNumber,
    releaseDate,
    size,
    requirement,
    status,
    downloadUrl,
    icon: Icon,
    gradient,
    glowColor,
    delay,
}: {
    platform: string;
    version: string;
    buildNumber: string;
    releaseDate: string;
    size: string;
    requirement: string;
    status: 'stable' | 'beta';
    downloadUrl: string;
    icon: React.ElementType;
    gradient: string;
    glowColor: string;
    delay: number;
}) {
    return (
        <motion.div
            className="relative group rounded-3xl overflow-hidden border border-white/[0.07] bg-white/[0.03] hover:bg-white/[0.05] transition-colors"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay }}
        >
            {/* Glow */}
            <div className={cn('absolute -inset-px rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity blur-xl', glowColor)} />

            <div className="relative p-8">
                {/* Header */}
                <div className="flex items-start justify-between mb-6">
                    <div className={cn('h-14 w-14 rounded-2xl flex items-center justify-center shadow-lg', gradient)}>
                        <Icon className="h-7 w-7 text-white" />
                    </div>
                    <Badge
                        className={cn(
                            'text-xs rounded-full border font-medium',
                            status === 'stable'
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20'
                                : 'bg-amber-500/15 text-amber-400 border-amber-500/20'
                        )}
                    >
                        {status === 'stable' ? (
                            <><CheckCircle2 className="h-3 w-3 mr-1" />Stable</>
                        ) : (
                            <><RefreshCw className="h-3 w-3 mr-1" />Beta</>
                        )}
                    </Badge>
                </div>

                {/* Platform name & version */}
                <h3 className="text-lg font-bold text-white mb-1">{platform}</h3>
                <div className="flex items-baseline gap-3 mb-6">
                    <span className="text-3xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
                        v{version}
                    </span>
                    <span className="text-sm text-white/30 font-mono">build {buildNumber}</span>
                </div>

                {/* Metadata */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                    {[
                        { label: 'Released', value: releaseDate },
                        { label: 'Size', value: size },
                        { label: 'Requires', value: requirement },
                        { label: 'Build', value: `#${buildNumber}` },
                    ].map(({ label, value }) => (
                        <div key={label} className="bg-white/[0.04] rounded-xl px-3 py-2.5">
                            <p className="text-[10px] text-white/30 uppercase tracking-wider mb-0.5">{label}</p>
                            <p className="text-xs text-white/80 font-medium">{value}</p>
                        </div>
                    ))}
                </div>

                {/* Download button */}
                <Button
                    className={cn(
                        'w-full h-12 rounded-xl font-semibold text-sm border-0 text-white group/btn shadow-lg',
                        gradient,
                    )}
                    onClick={() => window.open(downloadUrl, '_blank')}
                >
                    <Download className="h-4 w-4 mr-2 group-hover/btn:-translate-y-0.5 transition-transform" />
                    {status === 'beta' ? 'Open TestFlight' : 'Download APK'}
                    <ChevronRight className="ml-auto h-4 w-4 opacity-50" />
                </Button>
            </div>
        </motion.div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function MobileHubPage() {
    const { user, userRole } = useUser();
    const firestore = useFirestore();
    const [hasAccess, setHasAccess] = useState<boolean | null>(null);

    useEffect(() => {
        if (!user || !firestore) return;

        // Admins always have access; others need mobileHubAccess: true in their Firestore doc
        if (userRole === 'Admin') {
            setHasAccess(true);
            return;
        }

        const check = async () => {
            const snap = await getDoc(doc(firestore, `users/${user.uid}`));
            setHasAccess(snap.data()?.mobileHubAccess === true);
        };
        check();
    }, [user, userRole, firestore]);

    if (hasAccess === null) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
            </div>
        );
    }

    if (!hasAccess) {
        return <AccessDenied />;
    }

    return (
        <div className="max-w-6xl mx-auto px-6 py-10 space-y-14">
            {/* Hero */}
            <motion.div
                className="relative rounded-3xl overflow-hidden border border-white/[0.06] bg-gradient-to-br from-[#0D1628] via-[#0A1020] to-[#080B14] p-10"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
            >
                {/* Background grid */}
                <div className="absolute inset-0 opacity-10">
                    <svg className="w-full h-full"><defs><pattern id="hero-grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(6,182,212,0.4)" strokeWidth="0.5" /></pattern></defs><rect width="100%" height="100%" fill="url(#hero-grid)" /></svg>
                </div>
                {/* Glow orbs */}
                <div className="absolute top-0 right-0 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-600/10 rounded-full blur-3xl" />

                <div className="relative">
                    <div className="flex items-center gap-2 mb-4">
                        <Badge className="bg-cyan-500/15 text-cyan-400 border border-cyan-500/20 text-xs rounded-full">
                            <Package className="h-3 w-3 mr-1" />
                            Latest Builds Available
                        </Badge>
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white via-white/90 to-white/40 bg-clip-text text-transparent mb-3">
                        Mobile Downloads
                    </h1>
                    <p className="text-white/40 text-base max-w-xl">
                        Access the latest Android APK and iOS builds. All releases are reviewed and distributed exclusively to registered testers.
                    </p>
                </div>
            </motion.div>

            {/* Platform cards */}
            <section>
                <motion.h2
                    className="text-xs font-semibold uppercase tracking-widest text-white/30 mb-6"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.1 }}
                >
                    Platform Builds
                </motion.h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <PlatformCard
                        platform="Android"
                        version={ANDROID_RELEASE.version}
                        buildNumber={ANDROID_RELEASE.buildNumber}
                        releaseDate={ANDROID_RELEASE.releaseDate}
                        size={ANDROID_RELEASE.size}
                        requirement={ANDROID_RELEASE.minAndroid}
                        status={ANDROID_RELEASE.status}
                        downloadUrl={ANDROID_RELEASE.downloadUrl}
                        icon={Smartphone}
                        gradient="bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-500/30"
                        glowColor="bg-emerald-500/10"
                        delay={0.15}
                    />
                    <PlatformCard
                        platform="iOS"
                        version={IOS_RELEASE.version}
                        buildNumber={IOS_RELEASE.buildNumber}
                        releaseDate={IOS_RELEASE.releaseDate}
                        size={IOS_RELEASE.size}
                        requirement={IOS_RELEASE.minIOS}
                        status={IOS_RELEASE.status}
                        downloadUrl={IOS_RELEASE.testflightUrl}
                        icon={Apple}
                        gradient="bg-gradient-to-br from-slate-500 to-slate-700 shadow-slate-500/20"
                        glowColor="bg-slate-500/10"
                        delay={0.25}
                    />
                </div>
            </section>

            {/* Changelog */}
            <section>
                <motion.div
                    className="flex items-center gap-3 mb-6"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                >
                    <FileText className="h-4 w-4 text-white/30" />
                    <h2 className="text-xs font-semibold uppercase tracking-widest text-white/30">
                        Release History
                    </h2>
                </motion.div>

                <div className="space-y-4">
                    {CHANGELOG.map((release, i) => (
                        <motion.div
                            key={release.version}
                            className="rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden"
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.35 + i * 0.07 }}
                        >
                            {/* Release header */}
                            <div className="flex items-center gap-3 px-6 py-4 border-b border-white/[0.04]">
                                <span className="text-base font-bold text-white font-mono">v{release.version}</span>
                                <Badge className={cn('text-[10px] rounded-full border font-medium', versionTypeMeta[release.type].color)}>
                                    {versionTypeMeta[release.type].label}
                                </Badge>
                                <span className="ml-auto text-xs text-white/25">{release.date}</span>
                            </div>

                            {/* Change list */}
                            <div className="px-6 py-4 space-y-2.5">
                                {release.changes.map((change, j) => {
                                    const meta = categoryMeta[change.category];
                                    const CIcon = meta.icon;
                                    return (
                                        <div key={j} className="flex items-start gap-3">
                                            <Badge className={cn('mt-0.5 text-[10px] rounded-full border shrink-0', meta.color)}>
                                                <CIcon className="h-2.5 w-2.5 mr-1" />
                                                {meta.label}
                                            </Badge>
                                            <p className="text-sm text-white/60 leading-relaxed">{change.text}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        </motion.div>
                    ))}
                </div>
            </section>
        </div>
    );
}
