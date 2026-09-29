'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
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
    Download,
    ExternalLink,
    Smartphone,
    Package,
    ScrollText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, differenceInMonths } from 'date-fns';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import {
    getInvestorProfileAction,
    getHubSettingsAction,
    getBroadcastsAction,
    getAppReleasesAction,
    type InvestorProfile,
    type HubSettings,
    type ProjectPhase,
    type InvestmentTerm,
    type InvestorPayment,
    type InvestorBroadcast,
    type AppRelease,
} from '@/app/actions/investor-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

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

// Parchment design constants
const PARCHMENT_BG = 'linear-gradient(160deg, #f5e6c0 0%, #ead9a0 40%, #f0e2bc 70%, #e8d498 100%)';
const BORDER_CLR = '#7a5a1a';
const TEXT_DARK = '#2c1810';
const TEXT_MID = '#5a3a10';
const CERT_FONT = 'Georgia, "Times New Roman", serif';

// Tulip SVG matching the physical certificate emblem
function TulipEmblem({ size = 64 }: { size?: number }) {
    return (
        <svg width={size} height={Math.round(size * 1.15)} viewBox="0 0 60 70" aria-hidden>
            <ellipse cx="30" cy="20" rx="13" ry="16" fill={BORDER_CLR} opacity="0.9" />
            <ellipse cx="18" cy="25" rx="9" ry="13" fill={BORDER_CLR} opacity="0.65" />
            <ellipse cx="42" cy="25" rx="9" ry="13" fill={BORDER_CLR} opacity="0.65" />
            <rect x="28.5" y="37" width="3" height="24" fill={BORDER_CLR} opacity="0.75" rx="1.5" />
            <path d="M 30 52 Q 14 46 12 30 Q 20 44 30 52" fill={BORDER_CLR} opacity="0.5" />
            <path d="M 30 52 Q 46 46 48 30 Q 40 44 30 52" fill={BORDER_CLR} opacity="0.5" />
        </svg>
    );
}

// Ornate divider line
function CertDivider() {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '8px 0' }}>
            <div style={{ flex: 1, height: '1px', background: BORDER_CLR, opacity: 0.6 }} />
            <div style={{ color: BORDER_CLR, fontSize: '11px', opacity: 0.8 }}>❖</div>
            <div style={{ flex: 1, height: '1px', background: BORDER_CLR, opacity: 0.6 }} />
        </div>
    );
}

function ShareCertificate({
    profile,
    terms,
    settings,
}: {
    profile: InvestorProfile;
    terms: InvestmentTerm[];
    settings: Partial<HubSettings>;
}) {
    const [isFlipped, setIsFlipped] = useState(false);
    const certRef = useRef<HTMLDivElement>(null);

    // Hub-level defaults
    const companyName  = settings.companyName  || 'Premium Select Naturals S.A.S.';
    const companyNIT   = settings.companyNIT   || '';
    const companyTag   = settings.companyTagline || 'Sociedad por Acciones Simplificada';
    const bodyText     = settings.certificateBodyText ||
        'Este título certifica la participación accionaria de su titular en el proyecto, de conformidad con el acuerdo constitutivo y los estatutos de la empresa, sujeto a los términos y condiciones del contrato de inversión vigente.';
    const repName  = settings.representativeName  || '';
    const repTitle = settings.representativeTitle || 'Representante Legal';
    const repCC    = settings.representativeCC    || '';
    const secName  = settings.secretaryName  || '';
    const secCC    = settings.secretaryCC    || '';

    const handlePrint = useCallback(() => {
        const el = certRef.current;
        if (!el) return;
        const win = window.open('', '', 'width=820,height=1120');
        if (!win) return;
        win.document.write(`<!DOCTYPE html><html><head>
            <meta charset="utf-8">
            <title>Título de Acción — ${profile.investorName}</title>
            <style>
                * { box-sizing: border-box; margin: 0; padding: 0; }
                body { background: white; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                @media print { @page { margin: 10mm; } }
            </style>
        </head><body>${el.outerHTML}</body></html>`);
        win.document.close();
        win.focus();
        setTimeout(() => { win.print(); }, 500);
    }, [profile.investorName]);

    // Shared inline style for the parchment frame
    const frameStyle: React.CSSProperties = {
        background: PARCHMENT_BG,
        fontFamily: CERT_FONT,
        boxShadow: '0 8px 40px rgba(122,90,26,0.25)',
    };

    return (
        <div className="space-y-2">
            {/* Controls row */}
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                    <button
                        onClick={handlePrint}
                        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground border border-border rounded-md px-3 py-1.5 transition-colors"
                    >
                        <Download className="h-3 w-3" />
                        Export PDF
                    </button>
                    {profile.notarizedDocumentURL && (
                        <a
                            href={profile.notarizedDocumentURL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 text-xs text-amber-600 hover:text-amber-500 border border-amber-500/30 rounded-md px-3 py-1.5 transition-colors"
                        >
                            <ExternalLink className="h-3 w-3" />
                            Notarized Document
                        </a>
                    )}
                </div>
                <button
                    onClick={() => setIsFlipped(f => !f)}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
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
                    {/* ── FRONT — parchment document ── */}
                    <div ref={certRef} style={{ ...frameStyle, backfaceVisibility: 'hidden' }}>
                        {/* Outer border */}
                        <div style={{ padding: '10px' }}>
                            <div style={{ border: `6px solid ${BORDER_CLR}`, padding: '3px' }}>
                                <div style={{ border: `2px solid ${BORDER_CLR}`, padding: '18px 22px', position: 'relative' }}>
                                    {/* Corner ornaments */}
                                    {(['8px 0 0 8px', '8px 8px 0 0', '0 0 8px 8px', '0 8px 8px 0'] as const).map((br, i) => (
                                        <div key={i} style={{
                                            position: 'absolute',
                                            [i < 2 ? 'top' : 'bottom']: '5px',
                                            [i % 2 === 0 ? 'left' : 'right']: '5px',
                                            color: BORDER_CLR, fontSize: '16px', lineHeight: 1, opacity: 0.85,
                                        }}>✦</div>
                                    ))}

                                    {/* Consecutive — top right */}
                                    <div style={{ textAlign: 'right', fontSize: '10px', color: TEXT_MID, marginBottom: '10px', fontStyle: 'italic' }}>
                                        CONSECUTIVO: Nº&nbsp;<strong>{profile.certificateNumber}</strong>
                                    </div>

                                    {/* Emblem */}
                                    <div style={{ textAlign: 'center', marginBottom: '6px' }}>
                                        <TulipEmblem size={56} />
                                    </div>

                                    {/* Title */}
                                    <div style={{ textAlign: 'center', marginBottom: '2px' }}>
                                        <p style={{ fontSize: '10px', color: TEXT_MID, letterSpacing: '0.25em', textTransform: 'uppercase', marginBottom: '3px' }}>
                                            Título de
                                        </p>
                                        <h1 style={{ fontSize: '20px', fontWeight: 'bold', color: TEXT_DARK, textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>
                                            Acción Participativa
                                        </h1>
                                    </div>

                                    <CertDivider />

                                    {/* Company */}
                                    <div style={{ textAlign: 'center', marginBottom: '6px' }}>
                                        <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: TEXT_DARK, letterSpacing: '0.05em', margin: '0 0 3px 0' }}>
                                            {companyName}
                                        </h2>
                                        {companyNIT && (
                                            <p style={{ fontSize: '11px', color: TEXT_MID, margin: '0 0 2px 0' }}>
                                                NIT - {companyNIT}
                                            </p>
                                        )}
                                        <p style={{ fontSize: '10px', color: TEXT_MID, fontStyle: 'italic', margin: 0 }}>
                                            {companyTag}
                                        </p>
                                    </div>

                                    {/* Value / Quantity / Date box */}
                                    <div style={{ border: `2px solid ${BORDER_CLR}`, padding: '10px 14px', margin: '10px 0', textAlign: 'center', background: 'rgba(122,90,26,0.05)' }}>
                                        <p style={{ fontSize: '13px', fontWeight: 'bold', color: TEXT_DARK, margin: '0 0 4px 0' }}>
                                            VALOR NOMINAL:&nbsp;{formatCOP(profile.shareValueCOP)} COP
                                        </p>
                                        <p style={{ fontSize: '11px', color: TEXT_MID, margin: '0 0 3px 0' }}>
                                            CANTIDAD:&nbsp;{profile.sharesOwned}&nbsp;
                                            ({profile.sharesOwned === 1 ? 'Una acción' : 'Acciones'})
                                        </p>
                                        <p style={{ fontSize: '11px', color: TEXT_MID, margin: 0 }}>
                                            FECHA DE EMISIÓN:&nbsp;
                                            {format(new Date(profile.investmentStartDate), 'dd / MM / yyyy')}
                                        </p>
                                    </div>

                                    {/* Body paragraph */}
                                    <p style={{ fontSize: '10px', color: TEXT_DARK, textAlign: 'justify', lineHeight: '1.65', margin: '8px 0' }}>
                                        {bodyText}
                                    </p>

                                    {/* Titular y Comprador */}
                                    <div style={{ border: `2px solid ${BORDER_CLR}`, padding: '10px 14px', margin: '10px 0', textAlign: 'center', background: 'rgba(122,90,26,0.05)' }}>
                                        <p style={{ fontSize: '12px', fontWeight: 'bold', color: TEXT_DARK, textTransform: 'uppercase', letterSpacing: '0.04em', margin: '0 0 4px 0' }}>
                                            TITULAR Y COMPRADOR:&nbsp;{profile.investorName}
                                        </p>
                                        {profile.buyerNIT && (
                                            <p style={{ fontSize: '11px', color: TEXT_MID, margin: 0 }}>
                                                NIT:&nbsp;{profile.buyerNIT}
                                            </p>
                                        )}
                                    </div>

                                    {/* Signatures */}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '14px' }}>
                                        {[
                                            { name: repName, title: repTitle, cc: repCC },
                                            { name: secName, title: 'Secretaria de la Empresa', cc: secCC },
                                        ].map(({ name, title, cc }, i) => (
                                            <div key={i} style={{ textAlign: 'center' }}>
                                                <p style={{ fontSize: '15px', fontStyle: 'italic', color: TEXT_DARK, minHeight: '24px', fontFamily: 'cursive, Georgia, serif' }}>
                                                    {name}
                                                </p>
                                                <div style={{ borderBottom: `1px solid ${BORDER_CLR}`, marginBottom: '5px' }} />
                                                {name && <p style={{ fontSize: '9px', color: TEXT_MID, textTransform: 'uppercase', letterSpacing: '0.04em', margin: '2px 0 1px' }}>{name}</p>}
                                                <p style={{ fontSize: '9px', color: TEXT_MID, margin: '1px 0' }}>{title}</p>
                                                {cc && <p style={{ fontSize: '8px', color: TEXT_MID, margin: 0 }}>C.C.&nbsp;{cc}</p>}
                                            </div>
                                        ))}
                                    </div>

                                    {/* Footer */}
                                    <CertDivider />
                                    <p style={{ textAlign: 'center', fontSize: '8px', color: TEXT_MID, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                                        Registrado en el libro corporativo · República de Colombia
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ── BACK — terms ── */}
                    <div style={{
                        ...frameStyle,
                        position: 'absolute', inset: 0,
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                        overflowY: 'auto',
                    }}>
                        <div style={{ padding: '10px' }}>
                            <div style={{ border: `6px solid ${BORDER_CLR}`, padding: '3px' }}>
                                <div style={{ border: `2px solid ${BORDER_CLR}`, padding: '18px 22px' }}>
                                    {/* Header */}
                                    <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                                        <p style={{ fontSize: '10px', color: TEXT_MID, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '4px' }}>
                                            {companyName}
                                        </p>
                                        <h2 style={{ fontSize: '15px', fontWeight: 'bold', color: TEXT_DARK, textTransform: 'uppercase', letterSpacing: '0.1em', margin: 0 }}>
                                            Derechos y Obligaciones del Accionista
                                        </h2>
                                        <CertDivider />
                                    </div>

                                    {/* Terms */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {terms.map((term, i) => (
                                            <div key={term.id} style={{ borderBottom: `1px solid rgba(122,90,26,0.2)`, paddingBottom: '10px' }}>
                                                <p style={{ fontSize: '10px', fontWeight: 'bold', color: TEXT_DARK, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '3px' }}>
                                                    {i + 1}.&nbsp;{term.title}
                                                </p>
                                                <p style={{ fontSize: '10px', color: TEXT_MID, lineHeight: '1.6', textAlign: 'justify' }}>
                                                    {term.body}
                                                </p>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Footer */}
                                    <CertDivider />
                                    <p style={{ textAlign: 'center', fontSize: '8px', color: TEXT_MID, letterSpacing: '0.1em' }}>
                                        Este documento es confidencial. La divulgación no autorizada está prohibida bajo el NDA firmado.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}

// ─── Feature 5: App Downloads ─────────────────────────────────────────────────

const PLATFORM_LABEL: Record<AppRelease['platform'], string> = {
    android: 'Android',
    ios: 'iOS',
    both: 'Android & iOS',
};

const PLATFORM_COLOR: Record<AppRelease['platform'], string> = {
    android: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
    ios: 'bg-sky-500/15 text-sky-500 border-sky-500/25',
    both: 'bg-violet-500/15 text-violet-400 border-violet-500/25',
};

function AppDownloads({ releases }: { releases: AppRelease[] }) {
    const [expandedId, setExpandedId] = useState<string | null>(null);

    if (releases.length === 0) return null;

    const latest = releases.find(r => r.isLatest) ?? releases[0];
    const history = releases.filter(r => r.id !== latest.id);

    return (
        <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
        >
            <div className="flex items-center gap-2 mb-4">
                <Smartphone className="h-4 w-4 text-muted-foreground" />
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">App Downloads</h2>
            </div>

            {/* ── Latest Release Hero ── */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-950/70 via-indigo-900/50 to-violet-950/30 border border-violet-500/20 p-6 mb-4">
                {/* Glow blobs */}
                <div className="absolute top-0 right-0 w-72 h-72 bg-violet-500/8 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-8 -left-8 w-48 h-48 bg-indigo-500/6 rounded-full blur-2xl pointer-events-none" />

                <div className="relative flex flex-col sm:flex-row gap-5">
                    {/* App icon */}
                    <div className="relative flex-shrink-0">
                        <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
                            <Smartphone className="h-8 w-8 text-white" />
                        </div>
                        <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-emerald-500 border-2 border-background flex items-center justify-center">
                            <div className="h-1.5 w-1.5 rounded-full bg-white" />
                        </div>
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                            <div>
                                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                    <Badge className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 text-[10px]">
                                        Latest Release
                                    </Badge>
                                    <Badge className={cn('text-[10px] border', PLATFORM_COLOR[latest.platform])}>
                                        {PLATFORM_LABEL[latest.platform]}
                                    </Badge>
                                </div>
                                <div className="flex items-baseline gap-2">
                                    <span className="font-mono text-3xl font-bold text-white leading-none">v{latest.version}</span>
                                    {latest.buildNumber && (
                                        <span className="text-xs text-violet-300/50 font-mono">build {latest.buildNumber}</span>
                                    )}
                                </div>
                                <p className="text-xs text-violet-300/50 mt-1">
                                    Released {format(new Date(latest.releaseDate), 'MMMM d, yyyy')}
                                </p>
                            </div>
                            {latest.downloadURL && (
                                <a
                                    href={latest.downloadURL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-black font-semibold text-sm rounded-xl px-4 py-2.5 transition-colors shadow-lg shadow-amber-500/20 flex-shrink-0"
                                >
                                    <Download className="h-4 w-4" />
                                    Download APK
                                </a>
                            )}
                        </div>

                        <p className="text-sm text-violet-100/70 mt-3 leading-relaxed">{latest.summary}</p>

                        {/* Changelog collapsible */}
                        {latest.changelog && (
                            <div className="mt-3">
                                <button
                                    onClick={() => setExpandedId(expandedId === latest.id ? null : latest.id)}
                                    className="flex items-center gap-1.5 text-xs text-violet-300/60 hover:text-violet-200 transition-colors"
                                >
                                    <ScrollText className="h-3 w-3" />
                                    {expandedId === latest.id ? 'Hide changelog' : 'View changelog'}
                                    <ChevronDown className={cn('h-3 w-3 transition-transform', expandedId === latest.id && 'rotate-180')} />
                                </button>
                                {expandedId === latest.id && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        className="mt-2 text-xs text-violet-200/60 leading-relaxed whitespace-pre-line bg-violet-950/50 rounded-xl p-3 border border-violet-500/10"
                                    >
                                        {latest.changelog}
                                    </motion.div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── Release History ── */}
            {history.length > 0 && (
                <div className="space-y-2">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-3 px-1">
                        Release History
                    </p>
                    {history.map((release, i) => (
                        <motion.div
                            key={release.id}
                            className="rounded-xl border bg-card overflow-hidden"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.08 + i * 0.06 }}
                        >
                            <div className="flex items-center gap-4 px-4 py-3">
                                <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                                    <Package className="h-4 w-4 text-muted-foreground" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-mono text-sm font-bold">v{release.version}</span>
                                        {release.buildNumber && (
                                            <span className="text-[10px] text-muted-foreground font-mono">b{release.buildNumber}</span>
                                        )}
                                        <Badge className={cn('text-[10px] border', PLATFORM_COLOR[release.platform])}>
                                            {PLATFORM_LABEL[release.platform]}
                                        </Badge>
                                        <span className="text-[10px] text-muted-foreground ml-auto whitespace-nowrap">
                                            {format(new Date(release.releaseDate), 'MMM d, yyyy')}
                                        </span>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{release.summary}</p>
                                </div>
                                <div className="flex items-center gap-3 flex-shrink-0">
                                    {release.changelog && (
                                        <button
                                            onClick={() => setExpandedId(expandedId === release.id ? null : release.id)}
                                            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                                            title="View changelog"
                                        >
                                            <ScrollText className="h-3.5 w-3.5" />
                                            <ChevronDown className={cn('h-3 w-3 transition-transform', expandedId === release.id && 'rotate-180')} />
                                        </button>
                                    )}
                                    {release.downloadURL && (
                                        <a
                                            href={release.downloadURL}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title="Download"
                                            className="text-amber-500 hover:text-amber-400 transition-colors"
                                        >
                                            <Download className="h-3.5 w-3.5" />
                                        </a>
                                    )}
                                </div>
                            </div>
                            {expandedId === release.id && release.changelog && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="px-4 pb-3 pt-3 border-t bg-muted/20"
                                >
                                    <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                                        {release.changelog}
                                    </p>
                                </motion.div>
                            )}
                        </motion.div>
                    ))}
                </div>
            )}
        </motion.section>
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
    const [appReleases, setAppReleases] = useState<AppRelease[]>([]);
    const [hubSettings, setHubSettings] = useState<Partial<HubSettings>>({});
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        const fetchAll = async () => {
            const [profileRes, settingsRes, broadcastsRes, releasesRes] = await Promise.all([
                getInvestorProfileAction(await getIdTokenOrThrow(), user.uid),
                getHubSettingsAction(await getIdTokenOrThrow()),
                getBroadcastsAction(await getIdTokenOrThrow()),
                getAppReleasesAction(await getIdTokenOrThrow()),
            ]);

            setProfile(profileRes.profile
                ? { ...profileRes.profile, investorName: profileRes.profile.investorName || user.displayName || 'Valued Investor' }
                : { ...DEMO_PROFILE, investorName: user.displayName || 'Valued Investor' }
            );

            if (settingsRes.settings) {
                setHubSettings(settingsRes.settings);
                if (settingsRes.settings.projectPhases?.length) setPhases(settingsRes.settings.projectPhases);
                if (settingsRes.settings.terms?.length) setTerms(settingsRes.settings.terms);
            }
            if (broadcastsRes.broadcasts) {
                setBroadcasts(broadcastsRes.broadcasts);
            }
            if (releasesRes.releases) {
                setAppReleases(releasesRes.releases);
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
                    <ShareCertificate profile={profile} terms={terms} settings={hubSettings} />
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

            {/* App Downloads */}
            {appReleases.length > 0 && (
                <AppDownloads releases={appReleases} />
            )}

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
