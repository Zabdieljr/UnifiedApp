'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase';
import { motion, animate } from 'framer-motion';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
    TrendingUp,
    CheckCircle2,
    Clock,
    Circle,
    AlertCircle,
    DollarSign,
    Award,
    FileText,
    BarChart3,
    Shield,
    Loader2,
    RotateCcw,
    Target,
    ArrowUpRight,
    Megaphone,
    Flag,
    Newspaper,
    AlertTriangle,
    ChevronDown,
    Pin,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, differenceInMonths } from 'date-fns';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import {
    getInvestorProfileAction,
    getHubSettingsAction,
    getBroadcastsAction,
    type InvestorProfile,
    type ProjectPhase,
    type InvestmentTerm,
    type InvestorPayment,
    type InvestorBroadcast,
} from '@/app/actions/investor-actions';

// ─── Static fallbacks ─────────────────────────────────────────────────────────

const DEMO_PROFILE: InvestorProfile = {
    investorName: 'Investor',
    sharesOwned: 0,
    shareValueCOP: 500_000,
    investmentStartDate: new Date().toISOString().split('T')[0],
    certificateNumber: 'PSN-2026-001',
    payments: [],
};

const DEFAULT_PHASES: ProjectPhase[] = [
    { id: 'fe-1', track: 'frontend', phase: 'Foundation', description: 'Auth system, role-based access, core layout, Firestore schema design', status: 'complete', completedAt: 'Nov 2025', sortOrder: 1 },
    { id: 'fe-2', track: 'frontend', phase: 'Community Platform', description: 'Posts, comments, reactions, topics, member directory, follow system', status: 'complete', completedAt: 'Jan 2026', sortOrder: 2 },
    { id: 'fe-3', track: 'frontend', phase: 'Commerce & Academy', description: 'Shop, credits, subscription plans, Academy library with PDF viewer', status: 'complete', completedAt: 'Mar 2026', sortOrder: 3 },
    { id: 'fe-4', track: 'frontend', phase: 'Live & Real-time', description: 'Live streaming, audio rooms, video consultations, real-time chat', status: 'active', eta: 'May 2026', sortOrder: 4 },
    { id: 'fe-5', track: 'frontend', phase: 'AI & Analytics', description: 'AI consultant, feed summaries, analytics dashboards, CRM integration', status: 'upcoming', eta: 'Jul 2026', sortOrder: 5 },
    { id: 'mob-1', track: 'mobile', phase: 'Core App', description: 'Authentication, navigation shell, community feed, member profiles', status: 'complete', completedAt: 'Feb 2026', sortOrder: 6 },
    { id: 'mob-2', track: 'mobile', phase: 'Notifications & Chat', description: 'Push notifications, in-app messaging, real-time status indicators', status: 'active', eta: 'May 2026', sortOrder: 7 },
    { id: 'mob-3', track: 'mobile', phase: 'Commerce Integration', description: 'Shop, cart, order history, credits wallet, subscription management', status: 'upcoming', eta: 'Jun 2026', sortOrder: 8 },
    { id: 'mob-4', track: 'mobile', phase: 'Live & Media', description: 'Live stream viewer, video calls, audio rooms, media gallery', status: 'upcoming', eta: 'Aug 2026', sortOrder: 9 },
];

const DEFAULT_TERMS: InvestmentTerm[] = [
    { id: 't1', title: 'Share Structure', body: 'Each share represents a fixed equity unit in the project with a nominal value of COP $500,000. Shares are non-transferable without written consent from all founding partners.' },
    { id: 't2', title: 'Monthly Contribution', body: 'The minimum monthly contribution is one (1) share per month. Additional shares may be purchased in the same cycle upon mutual agreement.' },
    { id: 't3', title: 'Revenue Distribution', body: 'Net profits are distributed proportionally to share ownership on a quarterly basis, following a 90-day reconciliation period after each quarter close.' },
    { id: 't4', title: 'Governance Rights', body: 'Each share carries one vote on major project decisions, including product pivots, partnership agreements, and equity restructuring.' },
    { id: 't5', title: 'Buyback Clause', body: 'Either party may initiate a share buyback at the then-current agreed valuation with 60 days written notice. Buyback price is determined by an independent audit if parties cannot agree.' },
    { id: 't6', title: 'Confidentiality', body: 'All financial details, source code, business strategies, and user data shared within this hub are strictly confidential and governed by the signed NDA.' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatCOP(amount: number) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

// ─── Feature 1: Animated Counter ─────────────────────────────────────────────

function AnimatedNumber({ to, formatFn }: { to: number; formatFn: (n: number) => string }) {
    const [display, setDisplay] = useState(formatFn(0));

    useEffect(() => {
        const controls = animate(0, to, {
            duration: 1.4,
            ease: [0.16, 1, 0.3, 1],
            onUpdate: (v) => setDisplay(formatFn(Math.round(v))),
        });
        return () => controls.stop();
    }, [to]);

    return <>{display}</>;
}

// ─── Feature 2: Share Accumulation Sparkline ──────────────────────────────────

function ShareSparkline({ payments }: { payments: InvestorPayment[] }) {
    const confirmed = payments
        .filter(p => p.status === 'confirmed')
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    if (confirmed.length < 2) return null;

    let cumulative = 0;
    const data = confirmed.map(p => {
        cumulative += p.shares;
        return { date: format(new Date(p.date), 'MMM yy'), shares: cumulative };
    });

    return (
        <motion.div
            className="rounded-2xl border bg-card p-5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
        >
            <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Share Accumulation
                </p>
                <p className="text-xs text-amber-500 font-semibold">{cumulative} total</p>
            </div>
            <div className="h-28">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="amberGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.25} />
                                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <XAxis
                            dataKey="date"
                            tick={{ fontSize: 9, fill: 'currentColor', opacity: 0.4 }}
                            tickLine={false}
                            axisLine={false}
                        />
                        <Tooltip
                            contentStyle={{
                                background: 'hsl(var(--card))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '8px',
                                fontSize: '11px',
                            }}
                            formatter={(v: number) => [`${v} shares`, 'Cumulative']}
                        />
                        <Area
                            type="monotone"
                            dataKey="shares"
                            stroke="#f59e0b"
                            strokeWidth={2}
                            fill="url(#amberGrad)"
                            dot={false}
                            activeDot={{ r: 4, fill: '#f59e0b' }}
                            isAnimationActive={true}
                            animationDuration={1200}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </motion.div>
    );
}

// ─── Feature 3: Equity Horizon Card ──────────────────────────────────────────

function HorizonCard({ profile }: { profile: InvestorProfile }) {
    const startDate = new Date(profile.investmentStartDate);
    const now = new Date();
    const endDate = new Date(2026, 11, 31);

    const monthsInvested = Math.max(1, differenceInMonths(now, startDate));
    const monthsTotal = Math.max(1, differenceInMonths(endDate, startDate));
    const monthsRemaining = Math.max(0, differenceInMonths(endDate, now));
    const pace = profile.sharesOwned / monthsInvested;
    const projectedShares = Math.round(profile.sharesOwned + pace * monthsRemaining);
    const projectedValue = projectedShares * profile.shareValueCOP;
    const gainValue = projectedValue - profile.sharesOwned * profile.shareValueCOP;
    const percentComplete = Math.min(100, Math.round((monthsInvested / monthsTotal) * 100));

    return (
        <motion.div
            className="rounded-2xl border bg-gradient-to-br from-blue-500/5 via-card to-card p-6 space-y-4"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.36 }}
        >
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                    <div className="h-9 w-9 rounded-xl bg-blue-500/10 flex items-center justify-center">
                        <Target className="h-4 w-4 text-blue-500" />
                    </div>
                    <div>
                        <p className="text-sm font-semibold">Equity Horizon</p>
                        <p className="text-xs text-muted-foreground">Projected to Dec 2026 at current pace</p>
                    </div>
                </div>
                <Badge className="bg-blue-500/10 text-blue-500 border border-blue-500/20 text-xs">
                    {pace.toFixed(1)} shares / mo
                </Badge>
            </div>

            <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>{format(startDate, 'MMM yyyy')}</span>
                    <span>{percentComplete}% of journey</span>
                    <span>Dec 2026</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <motion.div
                        className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${percentComplete}%` }}
                        transition={{ duration: 1.2, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="bg-muted/30 rounded-xl p-3">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Projected Shares</p>
                    <p className="text-2xl font-bold text-blue-500">
                        <AnimatedNumber to={projectedShares} formatFn={n => String(n)} />
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                        +{projectedShares - profile.sharesOwned} more at current pace
                    </p>
                </div>
                <div className="bg-muted/30 rounded-xl p-3">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Projected Value</p>
                    <p className="text-lg font-bold text-blue-500 leading-tight">
                        <AnimatedNumber to={projectedValue} formatFn={formatCOP} />
                    </p>
                    {gainValue > 0 && (
                        <div className="flex items-center gap-1 mt-0.5">
                            <ArrowUpRight className="h-3 w-3 text-emerald-500" />
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400">
                                +{formatCOP(gainValue)} growth
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}

// ─── Components ───────────────────────────────────────────────────────────────

// Shared parchment background used on both faces
function CertificateShell({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
    return (
        <div className={cn('relative rounded-2xl overflow-hidden border border-amber-200/30 shadow-2xl shadow-amber-900/20', className)} style={style}>
            <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(135deg, #1a1200 0%, #2a1f00 30%, #1e1600 60%, #110d00 100%)' }}
            />
            <div className="absolute inset-2 border border-amber-600/20 rounded-xl pointer-events-none" />
            <div className="absolute inset-3 border border-amber-600/10 rounded-xl pointer-events-none" />
            {['top-4 left-4', 'top-4 right-4', 'bottom-4 left-4', 'bottom-4 right-4'].map((pos, i) => (
                <div key={i} className={`absolute ${pos} w-8 h-8 pointer-events-none`}>
                    <svg viewBox="0 0 32 32" className="w-full h-full text-amber-600/40">
                        <path d="M 0 16 Q 8 8 16 0 Q 8 8 0 16 Z" fill="currentColor" />
                        <path d="M 32 16 Q 24 8 16 0 Q 24 8 32 16 Z" fill="currentColor" />
                        <path d="M 0 16 Q 8 24 16 32 Q 8 24 0 16 Z" fill="currentColor" />
                        <path d="M 32 16 Q 24 24 16 32 Q 24 24 32 16 Z" fill="currentColor" />
                    </svg>
                </div>
            ))}
            <div className="relative">{children}</div>
        </div>
    );
}

function ShareCertificate({ profile, terms }: { profile: InvestorProfile; terms: InvestmentTerm[] }) {
    const [isFlipped, setIsFlipped] = useState(false);
    const totalValue = profile.sharesOwned * profile.shareValueCOP;

    return (
        <div className="space-y-2">
            {/* Flip hint */}
            <div className="flex justify-end">
                <button
                    onClick={() => setIsFlipped(f => !f)}
                    className="flex items-center gap-1.5 text-amber-600/50 hover:text-amber-500/80 text-xs transition-colors"
                >
                    <RotateCcw className="h-3 w-3" />
                    {isFlipped ? 'View certificate' : 'View terms'}
                </button>
            </div>

            {/* 3-D flip container */}
            <div style={{ perspective: '1400px' }}>
                <motion.div
                    style={{ transformStyle: 'preserve-3d', position: 'relative' }}
                    animate={{ rotateY: isFlipped ? 180 : 0 }}
                    transition={{ duration: 0.65, ease: [0.645, 0.045, 0.355, 1.0] }}
                >
                    {/* ── FRONT ── */}
                    <CertificateShell style={{ backfaceVisibility: 'hidden' } as React.CSSProperties}>
                        <div className="px-10 py-10 text-center space-y-5">
                            {/* Seal */}
                            <div className="flex justify-center mb-2">
                                <div className="relative">
                                    <div className="h-16 w-16 rounded-full border-2 border-amber-500/60 bg-amber-900/30 flex items-center justify-center shadow-lg shadow-amber-500/10">
                                        <TrendingUp className="h-7 w-7 text-amber-400" />
                                    </div>
                                    <div className="absolute -inset-1 rounded-full border border-amber-600/20" />
                                </div>
                            </div>

                            {/* Header */}
                            <div>
                                <p className="text-amber-500/70 text-[10px] uppercase tracking-[0.3em] font-medium mb-1">
                                    Premium Select Naturals S.A.S.
                                </p>
                                <h2 className="text-2xl font-bold text-amber-300 tracking-wide">SHARE CERTIFICATE</h2>
                                <div className="flex items-center justify-center gap-3 mt-2">
                                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-600/50 to-transparent" />
                                    <p className="text-amber-600/60 text-[10px] uppercase tracking-widest">Private Equity</p>
                                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-600/50 to-transparent" />
                                </div>
                            </div>

                            <p className="text-amber-200/50 text-xs max-w-md mx-auto leading-relaxed">This certifies that</p>

                            {/* Investor name */}
                            <div>
                                <p className="text-3xl font-bold text-amber-200 tracking-wider" style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>
                                    {profile.investorName}
                                </p>
                                <div className="mx-auto mt-2 h-px w-48 bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />
                            </div>

                            <p className="text-amber-200/50 text-xs max-w-sm mx-auto leading-relaxed">is the registered holder of</p>

                            {/* Share count */}
                            <div className="inline-flex flex-col items-center gap-1 bg-amber-900/20 border border-amber-600/20 rounded-xl px-8 py-4">
                                <span className="text-5xl font-bold text-amber-300">{profile.sharesOwned}</span>
                                <span className="text-amber-500/70 text-xs uppercase tracking-widest">
                                    {profile.sharesOwned === 1 ? 'Fully Paid Share' : 'Fully Paid Shares'}
                                </span>
                                <span className="text-amber-200/40 text-xs mt-1">{formatCOP(totalValue)} total value</span>
                            </div>

                            {/* Meta */}
                            <div className="grid grid-cols-3 gap-4 pt-4">
                                {[
                                    { label: 'Certificate No.', value: profile.certificateNumber },
                                    { label: 'Issued', value: format(new Date(profile.investmentStartDate), 'MMM yyyy') },
                                    { label: 'Per Share', value: formatCOP(profile.shareValueCOP) },
                                ].map(({ label, value }) => (
                                    <div key={label} className="text-center">
                                        <p className="text-amber-600/50 text-[9px] uppercase tracking-widest mb-0.5">{label}</p>
                                        <p className="text-amber-300/80 text-xs font-semibold">{value}</p>
                                    </div>
                                ))}
                            </div>

                            {/* Footer */}
                            <div className="pt-4 border-t border-amber-600/15">
                                <p className="text-amber-600/40 text-[9px] uppercase tracking-widest">
                                    Registered in the corporate book · Republic of Colombia
                                </p>
                            </div>
                        </div>
                    </CertificateShell>

                    {/* ── BACK ── */}
                    <CertificateShell
                        className="absolute inset-0"
                        style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' } as React.CSSProperties}
                    >
                        <div className="px-10 py-10 space-y-5">
                            {/* Header */}
                            <div className="text-center space-y-1">
                                <p className="text-amber-500/70 text-[10px] uppercase tracking-[0.3em] font-medium">
                                    Premium Select Naturals S.A.S.
                                </p>
                                <h2 className="text-xl font-bold text-amber-300 tracking-wide">TERMS & CONDITIONS</h2>
                                <div className="flex items-center justify-center gap-3">
                                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-600/50 to-transparent" />
                                    <Shield className="h-3 w-3 text-amber-600/50" />
                                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-amber-600/50 to-transparent" />
                                </div>
                            </div>

                            {/* Terms list */}
                            <div className="space-y-3">
                                {terms.map((term, i) => (
                                    <div key={term.id} className="border-b border-amber-600/10 pb-3 last:border-0 last:pb-0">
                                        <p className="text-amber-400/80 text-[10px] font-bold uppercase tracking-wider mb-0.5">
                                            {i + 1}. {term.title}
                                        </p>
                                        <p className="text-amber-200/40 text-[11px] leading-relaxed">{term.body}</p>
                                    </div>
                                ))}
                            </div>

                            {/* Footer */}
                            <div className="pt-3 border-t border-amber-600/15 text-center">
                                <p className="text-amber-600/40 text-[9px] uppercase tracking-widest">
                                    Cert. {profile.certificateNumber} · Confidential · Governed by signed NDA
                                </p>
                            </div>
                        </div>
                    </CertificateShell>
                </motion.div>
            </div>
        </div>
    );
}

function StatusIcon({ status }: { status: 'complete' | 'active' | 'upcoming' }) {
    if (status === 'complete') return <CheckCircle2 className="h-5 w-5 text-emerald-500 flex-shrink-0" />;
    if (status === 'active') return (
        <div className="relative flex-shrink-0">
            <Circle className="h-5 w-5 text-blue-400" />
            <span className="absolute inset-0 flex items-center justify-center">
                <span className="h-2 w-2 rounded-full bg-blue-400 animate-pulse" />
            </span>
        </div>
    );
    return <Circle className="h-5 w-5 text-muted-foreground/30 flex-shrink-0" />;
}

function PhaseTrack({ track, label, color, allPhases }: { track: 'frontend' | 'mobile'; label: string; color: string; allPhases: ProjectPhase[] }) {
    const phases = allPhases.filter((p: ProjectPhase) => p.track === track).sort((a: ProjectPhase, b: ProjectPhase) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    const complete = phases.filter((p: ProjectPhase) => p.status === 'complete').length;
    const pct = Math.round((complete / phases.length) * 100);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className={cn('h-2 w-2 rounded-full', color)} />
                    <span className="font-semibold text-sm">{label}</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{complete}/{phases.length} phases</span>
                    <Badge variant="secondary" className="text-[10px]">{pct}%</Badge>
                </div>
            </div>

            {/* Progress bar */}
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <motion.div
                    className={cn('h-full rounded-full', track === 'frontend' ? 'bg-blue-500' : 'bg-emerald-500')}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 1, delay: 0.3 }}
                />
            </div>

            <div className="space-y-2.5">
                {phases.map((phase, i) => (
                    <motion.div
                        key={phase.id}
                        className="flex items-start gap-3 group"
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 + i * 0.06 }}
                    >
                        <StatusIcon status={phase.status} />
                        <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2 flex-wrap">
                                <p className={cn(
                                    'text-sm font-medium',
                                    phase.status === 'complete' ? 'text-foreground' :
                                        phase.status === 'active' ? 'text-blue-600 dark:text-blue-400' : 'text-muted-foreground'
                                )}>
                                    {phase.phase}
                                </p>
                                {phase.status === 'complete' && phase.completedAt && (
                                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">✓ {phase.completedAt}</span>
                                )}
                                {phase.status === 'active' && phase.eta && (
                                    <span className="text-[10px] text-blue-500 font-medium">ETA {phase.eta}</span>
                                )}
                                {phase.status === 'upcoming' && phase.eta && (
                                    <span className="text-[10px] text-muted-foreground">{phase.eta}</span>
                                )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{phase.description}</p>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
    );
}

// ─── Feature 4: Broadcast Feed ───────────────────────────────────────────────

const broadcastMeta: Record<InvestorBroadcast['category'], { icon: React.ElementType; color: string; bg: string; label: string }> = {
    milestone: { icon: Flag,          color: 'text-emerald-500', bg: 'bg-emerald-500/10', label: 'Milestone' },
    update:    { icon: Newspaper,     color: 'text-blue-500',    bg: 'bg-blue-500/10',    label: 'Update'    },
    financial: { icon: TrendingUp,    color: 'text-amber-500',   bg: 'bg-amber-500/10',   label: 'Financial' },
    alert:     { icon: AlertTriangle, color: 'text-red-500',     bg: 'bg-red-500/10',     label: 'Alert'     },
};

function timeAgo(iso: string) {
    const diff = Date.now() - new Date(iso).getTime();
    const d = Math.floor(diff / 86400000);
    if (d === 0) return 'Today';
    if (d === 1) return 'Yesterday';
    if (d < 7) return `${d} days ago`;
    if (d < 30) return `${Math.floor(d / 7)} weeks ago`;
    return format(new Date(iso), 'MMM d, yyyy');
}

function BroadcastFeed({ broadcasts }: { broadcasts: InvestorBroadcast[] }) {
    const [expanded, setExpanded] = useState(false);
    if (broadcasts.length === 0) return null;

    const pinned = broadcasts.filter(b => b.pinned);
    const rest   = broadcasts.filter(b => !b.pinned);
    const visible = expanded ? broadcasts : [...pinned, ...rest.slice(0, Math.max(0, 2 - pinned.length))];

    return (
        <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
        >
            <div className="flex items-center gap-2 mb-3">
                <Megaphone className="h-4 w-4 text-muted-foreground" />
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Investor Updates
                </h2>
                {pinned.length > 0 && (
                    <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px]">
                        <Pin className="h-2.5 w-2.5 mr-1" />{pinned.length} pinned
                    </Badge>
                )}
            </div>

            <div className="space-y-3">
                {visible.map((b, i) => {
                    const meta = broadcastMeta[b.category];
                    const Icon = meta.icon;
                    return (
                        <motion.div
                            key={b.id}
                            className={cn(
                                'flex gap-4 rounded-2xl border p-4',
                                b.pinned ? 'bg-amber-500/5 border-amber-500/20' : 'bg-card'
                            )}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 + i * 0.05 }}
                        >
                            <div className={cn('h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5', meta.bg)}>
                                <Icon className={cn('h-4 w-4', meta.color)} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="text-sm font-semibold leading-snug">{b.title}</p>
                                    <span className="text-[10px] text-muted-foreground whitespace-nowrap flex-shrink-0">
                                        {timeAgo(b.publishedAt)}
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{b.body}</p>
                                <div className="flex items-center gap-2 mt-2">
                                    <Badge className={cn('text-[10px] border', meta.bg, meta.color, 'border-current/20')}>
                                        {meta.label}
                                    </Badge>
                                    {b.pinned && (
                                        <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px]">
                                            <Pin className="h-2.5 w-2.5 mr-1" />Pinned
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </div>

            {broadcasts.length > visible.length && (
                <button
                    onClick={() => setExpanded(true)}
                    className="mt-3 w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors py-2"
                >
                    <ChevronDown className="h-3.5 w-3.5" />
                    Show {broadcasts.length - visible.length} more update{broadcasts.length - visible.length !== 1 ? 's' : ''}
                </button>
            )}
        </motion.section>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function InvestorsContent() {
    const { user } = useUser();
    const [profile, setProfile] = useState<InvestorProfile | null>(null);
    const [phases, setPhases] = useState<ProjectPhase[]>(DEFAULT_PHASES);
    const [terms, setTerms] = useState<InvestmentTerm[]>(DEFAULT_TERMS);
    const [broadcasts, setBroadcasts] = useState<InvestorBroadcast[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        const fetchAll = async () => {
            const [profileRes, settingsRes, broadcastsRes] = await Promise.all([
                getInvestorProfileAction(user.uid),
                getHubSettingsAction(),
                getBroadcastsAction(),
            ]);

            setProfile(profileRes.profile
                ? { ...profileRes.profile, investorName: profileRes.profile.investorName || user.displayName || 'Valued Investor' }
                : { ...DEMO_PROFILE, investorName: user.displayName || 'Valued Investor' }
            );

            if (settingsRes.settings?.projectPhases?.length) {
                setPhases(settingsRes.settings.projectPhases);
            }
            if (settingsRes.settings?.terms?.length) {
                setTerms(settingsRes.settings.terms);
            }
            if (broadcastsRes.broadcasts) {
                setBroadcasts(broadcastsRes.broadcasts);
            }

            setIsLoading(false);
        };

        fetchAll();
    }, [user]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (!profile) return null;

    const totalValue = profile.sharesOwned * profile.shareValueCOP;
    const totalInvested = profile.payments
        .filter(p => p.status === 'confirmed')
        .reduce((sum, p) => sum + p.amountCOP, 0);

    const statusMeta = {
        confirmed: { label: 'Confirmed', icon: CheckCircle2, className: 'text-emerald-600 dark:text-emerald-400' },
        pending: { label: 'Pending', icon: Clock, className: 'text-amber-500' },
        processing: { label: 'Processing', icon: AlertCircle, className: 'text-blue-500' },
    };

    return (
        <div className="space-y-10 max-w-5xl mx-auto">
            {/* Hero */}
            <motion.div
                className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-950/40 via-yellow-900/20 to-amber-950/10 border border-amber-700/20 p-8"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
            >
                <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl" />
                <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center shadow-lg shadow-amber-500/20 flex-shrink-0">
                        <TrendingUp className="h-7 w-7 text-white" />
                    </div>
                    <div>
                        <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-xs mb-2">
                            Private · Investors Hub
                        </Badge>
                        <h1 className="text-2xl font-bold">Welcome back, {profile.investorName.split(' ')[0]}</h1>
                        <p className="text-muted-foreground text-sm mt-0.5">
                            Your investment portfolio as of {format(new Date(), 'MMMM d, yyyy')}
                        </p>
                    </div>
                </div>
            </motion.div>

            {/* Broadcasts */}
            <BroadcastFeed broadcasts={broadcasts} />

            {/* Summary cards */}
            <section>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">Investment Summary</h2>
                <div className="grid sm:grid-cols-3 gap-4">
                    {[
                        { label: 'Shares Owned', to: profile.sharesOwned, formatFn: (n: number) => String(n), sub: `${profile.sharesOwned} equity units`, icon: Award, color: 'text-amber-500', bg: 'bg-amber-500/10' },
                        { label: 'Portfolio Value', to: totalValue, formatFn: formatCOP, sub: `${formatCOP(profile.shareValueCOP)} per share`, icon: DollarSign, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                        { label: 'Total Invested', to: totalInvested, formatFn: formatCOP, sub: `Since ${format(new Date(profile.investmentStartDate), 'MMM yyyy')}`, icon: BarChart3, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                    ].map((item, i) => (
                        <motion.div
                            key={item.label}
                            className="rounded-2xl border bg-card p-6 space-y-3"
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 + i * 0.08 }}
                        >
                            <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center', item.bg)}>
                                <item.icon className={cn('h-5 w-5', item.color)} />
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">{item.label}</p>
                                <p className="text-xl font-bold mt-0.5 tabular-nums">
                                    <AnimatedNumber to={item.to} formatFn={item.formatFn} />
                                </p>
                                <p className="text-xs text-muted-foreground">{item.sub}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* Equity Horizon */}
                <div className="mt-4">
                    <HorizonCard profile={profile} />
                </div>
            </section>

            {/* Share Certificate */}
            <section>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">Share Certificate</h2>
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 }}
                >
                    <ShareCertificate profile={profile} terms={terms} />
                </motion.div>
            </section>

            {/* Share Accumulation Sparkline */}
            {profile.payments.length >= 2 && (
                <section>
                    <ShareSparkline payments={profile.payments} />
                </section>
            )}

            {/* Payment History */}
            <section>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">Payment History</h2>
                <motion.div
                    className="rounded-2xl border bg-card overflow-hidden"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                >
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/30">
                                    <th className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Date</th>
                                    <th className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</th>
                                    <th className="text-right px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Shares</th>
                                    <th className="text-right px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Amount (COP)</th>
                                    <th className="text-center px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {profile.payments.map((payment, i) => {
                                    const meta = statusMeta[payment.status];
                                    const StatusIcon = meta.icon;
                                    return (
                                        <tr key={payment.id} className={cn('border-b last:border-0 hover:bg-muted/20 transition-colors', i % 2 === 0 ? '' : 'bg-muted/10')}>
                                            <td className="px-5 py-3.5 text-muted-foreground text-xs font-mono whitespace-nowrap">
                                                {format(new Date(payment.date), 'dd MMM yyyy')}
                                            </td>
                                            <td className="px-5 py-3.5 text-foreground/80">{payment.description}</td>
                                            <td className="px-5 py-3.5 text-right font-medium">{payment.shares}</td>
                                            <td className="px-5 py-3.5 text-right font-medium">{formatCOP(payment.amountCOP)}</td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <StatusIcon className={cn('h-3.5 w-3.5', meta.className)} />
                                                    <span className={cn('text-xs font-medium', meta.className)}>{meta.label}</span>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                            <tfoot>
                                <tr className="bg-muted/30 border-t-2">
                                    <td colSpan={2} className="px-5 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Total</td>
                                    <td className="px-5 py-3 text-right font-bold">{profile.sharesOwned}</td>
                                    <td className="px-5 py-3 text-right font-bold">{formatCOP(totalInvested)}</td>
                                    <td />
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </motion.div>
            </section>

            {/* Project Status */}
            <section>
                <div className="flex items-center gap-2 mb-4">
                    <BarChart3 className="h-4 w-4 text-muted-foreground" />
                    <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Project Status</h2>
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                    {(['frontend', 'mobile'] as const).map((track, i) => (
                        <motion.div
                            key={track}
                            className="rounded-2xl border bg-card p-6"
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.35 + i * 0.08 }}
                        >
                            <PhaseTrack
                                track={track}
                                label={track === 'frontend' ? 'Web Platform' : 'Mobile App'}
                                color={track === 'frontend' ? 'bg-blue-500' : 'bg-emerald-500'}
                                allPhases={phases}
                            />
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* Investment Terms */}
            <section>
                <div className="flex items-center gap-2 mb-4">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Investment Rules & Terms</h2>
                </div>
                <motion.div
                    className="rounded-2xl border bg-card p-6 space-y-0"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                >
                    <div className="flex items-center gap-3 mb-5 pb-4 border-b">
                        <div className="h-9 w-9 rounded-xl bg-amber-500/10 flex items-center justify-center">
                            <Shield className="h-4 w-4 text-amber-500" />
                        </div>
                        <div>
                            <p className="font-semibold text-sm">Corporate Agreement</p>
                            <p className="text-xs text-muted-foreground">Premium Select Naturals S.A.S. · Effective Oct 2025</p>
                        </div>
                    </div>
                    {terms.map((term: InvestmentTerm, i: number) => (
                        <div key={term.id}>
                            <div className="py-4">
                                <p className="text-sm font-semibold mb-1">{i + 1}. {term.title}</p>
                                <p className="text-sm text-muted-foreground leading-relaxed">{term.body}</p>
                            </div>
                            {i < terms.length - 1 && <Separator />}
                        </div>
                    ))}
                    <div className="pt-4 border-t mt-2">
                        <p className="text-xs text-muted-foreground text-center">
                            This document is confidential. Unauthorized disclosure is prohibited under the signed NDA.
                        </p>
                    </div>
                </motion.div>
            </section>
        </div>
    );
}

export default function InvestorsPage() {
    return (
        <RoleBasedGuard feature="InvestorsHub">
            <InvestorsContent />
        </RoleBasedGuard>
    );
}
