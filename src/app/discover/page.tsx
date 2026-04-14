'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform, useInView } from 'framer-motion';
import {
    ArrowRight,
    Play,
    Users,
    GraduationCap,
    Bot,
    Video,
    ShoppingBag,
    ChevronDown,
    Mic,
    Zap,
    Star,
    BookOpen,
    MessageSquare,
    Moon,
    Bug,
    Coins,
    Radio,
    Loader2,
    FileText,
    ImageIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useBrand } from '@/context/brand-context';
import { cn } from '@/lib/utils';
import { getDiscoverContentAction, DiscoverContent } from '@/app/actions/discover-actions';

// ─── Hero video URL (set to a hosted video to activate the cinematic background) ──
const HERO_VIDEO_URL = '';

const TYPE_ICON: Record<string, React.ElementType> = {
    video:    Play,
    podcast:  Mic,
    tutorial: BookOpen,
    image:    ImageIcon,
    article:  FileText,
};

// ─── Category definitions ──────────────────────────────────────────────────────

const CATEGORIES = [
    {
        id: 'community',
        label: 'The Community',
        description: 'Live audio rooms, real-time messaging, discussion topics, and a vibrant member network connecting you to like-minded people.',
        icon: Users,
        accent: '#7c3aed',
        gradient: 'from-violet-600/25 via-violet-500/8 to-transparent',
        border: 'border-violet-500/20 hover:border-violet-500/50',
        iconBg: 'bg-violet-500/15',
        iconColor: 'text-violet-400',
        features: ['Live Audio Rooms', 'Direct Messaging', 'Topic Forums', 'Member Directory'],
        href: '/',
    },
    {
        id: 'academy',
        label: 'The Academy',
        description: 'Expert-curated courses, media libraries, creator tools, and structured learning paths to accelerate your growth.',
        icon: GraduationCap,
        accent: '#d97706',
        gradient: 'from-amber-600/25 via-amber-500/8 to-transparent',
        border: 'border-amber-500/20 hover:border-amber-500/50',
        iconBg: 'bg-amber-500/15',
        iconColor: 'text-amber-400',
        features: ['Video Courses', 'Media Library', 'Creator Studio', 'Document Vault'],
        href: '/',
    },
    {
        id: 'experts',
        label: 'The Experts',
        description: 'Book one-on-one video consultations with certified experts and get personalized, actionable guidance on your terms.',
        icon: Video,
        accent: '#059669',
        gradient: 'from-emerald-600/25 via-emerald-500/8 to-transparent',
        border: 'border-emerald-500/20 hover:border-emerald-500/50',
        iconBg: 'bg-emerald-500/15',
        iconColor: 'text-emerald-400',
        features: ['1:1 Video Calls', 'Expert Booking', 'Consultation History', 'Advisor Packages'],
        href: '/',
    },
    {
        id: 'ai',
        label: 'The AI Edge',
        description: 'An intelligent AI consultant, moon phase planner, pest identification scanner, and smart content summaries — all in one hub.',
        icon: Bot,
        accent: '#0284c7',
        gradient: 'from-sky-600/25 via-sky-500/8 to-transparent',
        border: 'border-sky-500/20 hover:border-sky-500/50',
        iconBg: 'bg-sky-500/15',
        iconColor: 'text-sky-400',
        features: ['AI Consultant', 'Moon Phase Tracker', 'Pest ID Scanner', 'Smart Summaries'],
        href: '/',
    },
    {
        id: 'core',
        label: 'The Core',
        description: 'Your complete account hub — shop, subscriptions, credits wallet, CRM, and everything you need to manage your experience.',
        icon: ShoppingBag,
        accent: '#e11d48',
        gradient: 'from-rose-600/25 via-rose-500/8 to-transparent',
        border: 'border-rose-500/20 hover:border-rose-500/50',
        iconBg: 'bg-rose-500/15',
        iconColor: 'text-rose-400',
        features: ['Shop & Commerce', 'Subscriptions', 'Credits Wallet', 'CRM & Profile'],
        href: '/',
    },
];

// ─── Stats ─────────────────────────────────────────────────────────────────────

const STATS = [
    { value: '5+', label: 'Pillars of Content' },
    { value: '∞', label: 'Learning Resources' },
    { value: '1:1', label: 'Expert Sessions' },
    { value: 'AI', label: 'Powered Insights' },
];

// ─── Feature highlights ────────────────────────────────────────────────────────

const HIGHLIGHTS = [
    { icon: Radio,        label: 'Live Rooms',          color: 'text-violet-400', desc: 'Join live audio conversations in real time' },
    { icon: BookOpen,     label: 'Academy',             color: 'text-amber-400',  desc: 'Expert-led courses and curated content' },
    { icon: MessageSquare,label: 'Messaging',           color: 'text-blue-400',   desc: 'Private and group messaging channels' },
    { icon: Mic,          label: 'Podcasts',            color: 'text-rose-400',   desc: 'Community-created audio content' },
    { icon: Moon,         label: 'Moon Phase Planner',  color: 'text-indigo-400', desc: 'AI-powered lunar scheduling insights' },
    { icon: Bug,          label: 'Pest Identifier',     color: 'text-emerald-400',desc: 'Scan and identify pests instantly with AI' },
    { icon: Coins,        label: 'Credits & Commerce',  color: 'text-yellow-400', desc: 'Earn and spend credits in the ecosystem' },
    { icon: Zap,          label: 'AI Consultant',       color: 'text-sky-400',    desc: 'Get personalized AI-driven guidance' },
];

// ─── Helpers ───────────────────────────────────────────────────────────────────

function FadeIn({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, margin: '-60px' });
    return (
        <motion.div
            ref={ref}
            className={className}
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
        >
            {children}
        </motion.div>
    );
}

// ─── Animated mesh background ─────────────────────────────────────────────────

function MeshBackground() {
    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {/* Primary glow orbs */}
            <motion.div
                className="absolute w-[600px] h-[600px] rounded-full"
                style={{
                    background: 'radial-gradient(circle, rgba(124,58,237,0.15) 0%, transparent 70%)',
                    top: '-10%', left: '-5%',
                }}
                animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
                transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.div
                className="absolute w-[500px] h-[500px] rounded-full"
                style={{
                    background: 'radial-gradient(circle, rgba(217,119,6,0.12) 0%, transparent 70%)',
                    top: '20%', right: '-8%',
                }}
                animate={{ x: [0, -30, 0], y: [0, 40, 0] }}
                transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
            />
            <motion.div
                className="absolute w-[400px] h-[400px] rounded-full"
                style={{
                    background: 'radial-gradient(circle, rgba(14,165,233,0.1) 0%, transparent 70%)',
                    bottom: '10%', left: '30%',
                }}
                animate={{ x: [0, 20, 0], y: [0, -20, 0] }}
                transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
            />
            {/* Grid overlay */}
            <div
                className="absolute inset-0 opacity-[0.03]"
                style={{
                    backgroundImage: `
                        linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)
                    `,
                    backgroundSize: '80px 80px',
                }}
            />
        </div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DiscoverPage() {
    const { brand } = useBrand();
    const identity = brand?.identity;
    const heroRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
    const heroY = useTransform(scrollYProgress, [0, 1], ['0%', '20%']);
    const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

    // ─── Dynamic content state ─────────────────────────────────────────────────
    const [featuredContent, setFeaturedContent] = useState<DiscoverContent[] | null>(null);
    const [categoryThumbnails, setCategoryThumbnails] = useState<Record<string, string>>({});

    useEffect(() => {
        getDiscoverContentAction({ status: 'published' })
            .then(res => {
                const items = res.items ?? [];
                setFeaturedContent(items.slice(0, 3));
                const thumbMap: Record<string, string> = {};
                for (const item of items) {
                    if (item.thumbnailURL && !thumbMap[item.category]) {
                        thumbMap[item.category] = item.thumbnailURL;
                    }
                }
                setCategoryThumbnails(thumbMap);
            })
            .catch(() => setFeaturedContent([]));
    }, []);

    return (
        <div className="bg-black text-white overflow-x-hidden">

            {/* ══════════════════════════════════════════════
                SECTION 1 — CINEMATIC HERO
            ══════════════════════════════════════════════ */}
            <section
                ref={heroRef}
                className="relative min-h-[100svh] flex flex-col items-center justify-center text-center overflow-hidden"
            >
                {/* Cinematic video background */}
                {HERO_VIDEO_URL && (
                    <video
                        autoPlay muted loop playsInline
                        className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
                        src={HERO_VIDEO_URL}
                    />
                )}

                <MeshBackground />

                {/* Parallax content */}
                <motion.div
                    style={{ y: heroY, opacity: heroOpacity }}
                    className="relative z-10 flex flex-col items-center px-6 max-w-4xl mx-auto"
                >
                    {/* Eyebrow */}
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1, duration: 0.6 }}
                    >
                        <Badge className="bg-white/8 text-white/60 border border-white/10 text-xs tracking-widest uppercase px-4 py-1 rounded-full backdrop-blur-sm mb-8">
                            <Star className="h-2.5 w-2.5 mr-1.5 text-amber-400" />
                            The Premium Community Platform
                        </Badge>
                    </motion.div>

                    {/* Headline */}
                    <motion.h1
                        className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold leading-[0.95] tracking-tight mb-6"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <span className="text-white">
                            {identity?.name || 'Premium Select'}
                        </span>
                        <br />
                        <span
                            className="bg-clip-text text-transparent"
                            style={{ backgroundImage: 'linear-gradient(135deg, #a78bfa 0%, #f59e0b 50%, #34d399 100%)' }}
                        >
                            Naturals
                        </span>
                    </motion.h1>

                    {/* Subheadline */}
                    <motion.p
                        className="text-base sm:text-lg md:text-xl text-white/50 max-w-2xl leading-relaxed mb-10"
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.35, duration: 0.6 }}
                    >
                        {identity?.tagline ||
                            'A private community platform with an Academy, AI tools, live sessions, expert consultations, and commerce — all in one ecosystem.'}
                    </motion.p>

                    {/* CTAs */}
                    <motion.div
                        className="flex flex-col sm:flex-row items-center gap-3"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5, duration: 0.5 }}
                    >
                        <Button
                            asChild
                            size="lg"
                            className="rounded-full px-8 h-12 bg-white text-black hover:bg-white/90 font-semibold text-sm shadow-2xl shadow-white/10"
                        >
                            <Link href="/">
                                Get Access
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                        </Button>
                        <Button
                            asChild
                            variant="ghost"
                            size="lg"
                            className="rounded-full px-8 h-12 text-white/70 hover:text-white hover:bg-white/5 text-sm font-medium border border-white/10"
                        >
                            <a href="#explore">
                                Explore Features
                                <ChevronDown className="ml-2 h-4 w-4" />
                            </a>
                        </Button>
                    </motion.div>
                </motion.div>

                {/* Stats row */}
                <motion.div
                    className="absolute bottom-10 left-0 right-0 flex justify-center"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.9, duration: 0.6 }}
                >
                    <div className="flex items-center gap-8 sm:gap-14 border border-white/[0.07] rounded-2xl px-8 py-4 bg-white/[0.03] backdrop-blur-md">
                        {STATS.map((stat, i) => (
                            <div key={i} className="text-center">
                                <p className="text-xl sm:text-2xl font-bold text-white leading-none">{stat.value}</p>
                                <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">{stat.label}</p>
                            </div>
                        ))}
                    </div>
                </motion.div>

                {/* Scroll arrow */}
                <motion.div
                    className="absolute bottom-4 left-1/2 -translate-x-1/2"
                    animate={{ y: [0, 6, 0] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                >
                    <ChevronDown className="h-4 w-4 text-white/20" />
                </motion.div>
            </section>

            {/* ══════════════════════════════════════════════
                SECTION 2 — CATEGORY NAVIGATION GRID
            ══════════════════════════════════════════════ */}
            <section id="explore" className="px-6 md:px-10 py-24 max-w-7xl mx-auto">
                <FadeIn className="text-center mb-14">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/30 mb-3">
                        Five Pillars
                    </p>
                    <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight">
                        Everything in one place
                    </h2>
                    <p className="text-white/40 text-base mt-4 max-w-xl mx-auto leading-relaxed">
                        A fully integrated ecosystem built for serious practitioners, creators, and lifelong learners.
                    </p>
                </FadeIn>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {CATEGORIES.map((cat, i) => {
                        const Icon = cat.icon;
                        const liveThumbnail = categoryThumbnails[cat.id];
                        return (
                            <FadeIn key={cat.id} delay={i * 0.07}>
                                <div
                                    className={cn(
                                        'group relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 cursor-default',
                                        'bg-white/[0.03] hover:bg-white/[0.055] backdrop-blur-sm',
                                        cat.border,
                                        // Make the 5th card span full width on lg if odd count
                                        i === 4 && 'sm:col-span-2 lg:col-span-1'
                                    )}
                                >
                                    {/* Live thumbnail background */}
                                    {liveThumbnail && (
                                        <div
                                            className="absolute inset-0 opacity-[0.12] group-hover:opacity-[0.18] transition-opacity duration-500"
                                            style={{
                                                backgroundImage: `url(${liveThumbnail})`,
                                                backgroundSize: 'cover',
                                                backgroundPosition: 'center',
                                            }}
                                        />
                                    )}

                                    {/* Gradient fill */}
                                    <div className={cn('absolute inset-0 bg-gradient-to-br opacity-100', cat.gradient)} />

                                    {/* Glow on hover */}
                                    <div
                                        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"
                                        style={{ boxShadow: `inset 0 0 60px ${cat.accent}15` }}
                                    />

                                    <div className="relative z-10">
                                        {/* Icon */}
                                        <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center mb-5', cat.iconBg)}>
                                            <Icon className={cn('h-5 w-5', cat.iconColor)} />
                                        </div>

                                        {/* Text */}
                                        <h3 className="text-base font-semibold text-white mb-2">{cat.label}</h3>
                                        <p className="text-sm text-white/45 leading-relaxed mb-5">{cat.description}</p>

                                        {/* Feature chips */}
                                        <div className="flex flex-wrap gap-1.5 mb-5">
                                            {cat.features.map(f => (
                                                <span
                                                    key={f}
                                                    className="text-[10px] px-2.5 py-1 rounded-full border border-white/10 text-white/40 bg-white/[0.04]"
                                                >
                                                    {f}
                                                </span>
                                            ))}
                                        </div>

                                        {/* CTA */}
                                        <Link
                                            href={cat.href}
                                            className={cn(
                                                'inline-flex items-center gap-1.5 text-xs font-medium transition-colors',
                                                cat.iconColor, 'hover:brightness-125'
                                            )}
                                        >
                                            Sign in to explore
                                            <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                                        </Link>
                                    </div>
                                </div>
                            </FadeIn>
                        );
                    })}
                </div>
            </section>

            {/* ══════════════════════════════════════════════
                SECTION 3 — FEATURE HIGHLIGHTS GRID
            ══════════════════════════════════════════════ */}
            <section className="px-6 md:px-10 py-20 border-y border-white/[0.05] bg-white/[0.01]">
                <div className="max-w-6xl mx-auto">
                    <FadeIn className="text-center mb-14">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/30 mb-3">
                            What&apos;s Inside
                        </p>
                        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                            Built for your growth
                        </h2>
                    </FadeIn>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {HIGHLIGHTS.map((item, i) => {
                            const Icon = item.icon;
                            return (
                                <FadeIn key={item.label} delay={i * 0.05}>
                                    <div className="group rounded-xl border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.045] p-5 transition-all duration-200">
                                        <div className="mb-3">
                                            <Icon className={cn('h-5 w-5', item.color)} />
                                        </div>
                                        <p className="text-sm font-semibold text-white mb-1">{item.label}</p>
                                        <p className="text-xs text-white/35 leading-relaxed">{item.desc}</p>
                                    </div>
                                </FadeIn>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ══════════════════════════════════════════════
                SECTION 4 — LIVE FEATURED CONTENT CAROUSEL
            ══════════════════════════════════════════════ */}
            <section className="px-6 md:px-10 py-24 max-w-6xl mx-auto">
                <FadeIn className="text-center mb-14">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/30 mb-3">
                        Featured
                    </p>
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
                        Latest from the community
                    </h2>
                    <p className="text-white/40 text-sm">
                        Live content from the admin Content Studio.
                    </p>
                </FadeIn>

                {featuredContent === null ? (
                    /* Loading state */
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[0, 1, 2].map(i => (
                            <div key={i} className="relative rounded-2xl border border-white/[0.07] overflow-hidden aspect-[4/3] bg-white/[0.02]">
                                <motion.div
                                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent"
                                    animate={{ x: ['-100%', '200%'] }}
                                    transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 0.5 + i * 0.3, ease: 'easeInOut' }}
                                />
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <Loader2 className="h-5 w-5 text-white/20 animate-spin" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : featuredContent.length === 0 ? (
                    /* Empty state */
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[
                            { color: 'from-violet-900/40 to-violet-950/60', tag: 'Academy', TypeIcon: Play },
                            { color: 'from-amber-900/40 to-amber-950/60', tag: 'Community', TypeIcon: Mic },
                            { color: 'from-sky-900/40 to-sky-950/60', tag: 'AI Edge', TypeIcon: Bot },
                        ].map((card, i) => (
                            <FadeIn key={i} delay={i * 0.1}>
                                <div className={cn(
                                    'relative rounded-2xl border border-white/[0.07] overflow-hidden aspect-[4/3]',
                                    'bg-gradient-to-br', card.color
                                )}>
                                    <motion.div
                                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent"
                                        animate={{ x: ['-100%', '200%'] }}
                                        transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 + i, ease: 'easeInOut' }}
                                    />
                                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                                        <div className="h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center mb-3">
                                            <card.TypeIcon className="h-5 w-5 text-white/50 ml-0.5" />
                                        </div>
                                        <p className="text-xs text-white/25 uppercase tracking-widest">Coming Soon</p>
                                    </div>
                                    <div className="absolute top-4 left-4">
                                        <span className="text-[10px] px-2.5 py-1 rounded-full bg-white/10 border border-white/10 text-white/50 backdrop-blur-sm">
                                            {card.tag}
                                        </span>
                                    </div>
                                </div>
                            </FadeIn>
                        ))}
                    </div>
                ) : (
                    /* Live content cards */
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {featuredContent.map((item, i) => {
                            const TypeIcon = TYPE_ICON[item.type] ?? FileText;
                            return (
                                <FadeIn key={item.id} delay={i * 0.1}>
                                    <Link
                                        href={`/discover/${item.category}/${item.id}`}
                                        className="group block rounded-2xl border border-white/[0.07] overflow-hidden transition-all duration-200 hover:border-white/20"
                                    >
                                        {item.thumbnailURL ? (
                                            /* eslint-disable-next-line @next/next/no-img-element */
                                            <img
                                                src={item.thumbnailURL}
                                                alt={item.title}
                                                className="w-full aspect-[16/9] object-cover opacity-75 group-hover:opacity-100 transition-opacity duration-300"
                                            />
                                        ) : (
                                            <div className="aspect-[16/9] bg-white/[0.03] flex items-center justify-center relative overflow-hidden">
                                                <motion.div
                                                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent"
                                                    animate={{ x: ['-100%', '200%'] }}
                                                    transition={{ duration: 3, repeat: Infinity, repeatDelay: 2, ease: 'easeInOut' }}
                                                />
                                                <TypeIcon className="h-8 w-8 text-white/15" />
                                            </div>
                                        )}
                                        <div className="p-4 bg-white/[0.02] group-hover:bg-white/[0.04] transition-colors">
                                            <div className="flex items-center gap-2 mb-2">
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/8 border border-white/10 text-white/40 capitalize flex items-center gap-1">
                                                    <TypeIcon className="h-2.5 w-2.5" />
                                                    {item.type}
                                                </span>
                                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/8 border border-white/10 text-white/35 capitalize">
                                                    {item.category}
                                                </span>
                                            </div>
                                            <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2 group-hover:text-white/80 transition-colors">
                                                {item.title}
                                            </h3>
                                            <p className="text-xs text-white/35 mt-1.5 line-clamp-2 leading-relaxed">
                                                {item.description}
                                            </p>
                                            <div className="flex items-center gap-1 mt-3 text-[10px] text-white/30 group-hover:text-white/60 transition-colors">
                                                View <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                                            </div>
                                        </div>
                                    </Link>
                                </FadeIn>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* ══════════════════════════════════════════════
                SECTION 5 — JOIN CTA
            ══════════════════════════════════════════════ */}
            <section className="px-6 md:px-10 py-28">
                <FadeIn>
                    <div className="max-w-2xl mx-auto text-center">
                        <div
                            className="relative rounded-3xl overflow-hidden border border-white/[0.08] p-12"
                            style={{ background: 'radial-gradient(ellipse at center, rgba(124,58,237,0.12) 0%, transparent 70%), rgba(255,255,255,0.02)' }}
                        >
                            <motion.div
                                className="absolute inset-0 rounded-3xl"
                                animate={{ opacity: [0.4, 0.7, 0.4] }}
                                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                                style={{ boxShadow: 'inset 0 0 80px rgba(124,58,237,0.08)' }}
                            />
                            <div className="relative z-10">
                                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
                                    Ready to join?
                                </h2>
                                <p className="text-white/45 text-base leading-relaxed mb-8">
                                    Sign in to your account or speak to a member to get access to the full ecosystem.
                                </p>
                                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                                    <Button
                                        asChild
                                        size="lg"
                                        className="rounded-full px-10 h-12 bg-white text-black hover:bg-white/90 font-semibold text-sm shadow-2xl shadow-white/10"
                                    >
                                        <Link href="/">
                                            Sign In
                                            <ArrowRight className="ml-2 h-4 w-4" />
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </FadeIn>
            </section>

        </div>
    );
}
