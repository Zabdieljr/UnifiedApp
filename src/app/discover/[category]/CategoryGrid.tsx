'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Play, Mic, BookOpen, ImageIcon, FileText, ArrowRight } from 'lucide-react';
import { AIMediaPlaceholder } from '@/components/discover/ai-media-placeholder';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GridItem {
    id: string;
    title: string;
    description: string;
    type: string;
    thumbnailURL?: string;
    publishedAt?: string;
}

const TYPE_ICON: Record<string, React.ElementType> = {
    video:    Play,
    podcast:  Mic,
    tutorial: BookOpen,
    image:    ImageIcon,
    article:  FileText,
};

const ALL_TYPES = ['video', 'podcast', 'tutorial', 'image', 'article'];

// ─── Component ────────────────────────────────────────────────────────────────

export function CategoryGrid({ items, category }: { items: GridItem[]; category: string }) {
    const [query, setQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState<string | null>(null);

    const filtered = useMemo(() => {
        let result = items;
        if (typeFilter) {
            result = result.filter(item => item.type === typeFilter);
        }
        if (query.trim()) {
            const q = query.toLowerCase();
            result = result.filter(
                item =>
                    item.title.toLowerCase().includes(q) ||
                    item.description.toLowerCase().includes(q)
            );
        }
        return result;
    }, [items, query, typeFilter]);

    // Only show type filter pills for types that actually exist in items
    const availableTypes = useMemo(
        () => ALL_TYPES.filter(t => items.some(item => item.type === t)),
        [items]
    );

    if (items.length === 0) {
        return (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(3)].map((_, i) => (
                    <AIMediaPlaceholder
                        key={i}
                        type="generic"
                        description="Content coming soon"
                        comingSoon
                        aspect="aspect-[4/3]"
                    />
                ))}
            </div>
        );
    }

    return (
        <div>
            {/* ─── Search & filter bar ─────────────────────────────────────────── */}
            <div className="mb-8 space-y-4">
                {/* Search input */}
                <div className="relative max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/30 pointer-events-none" />
                    <input
                        type="text"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder="Search content…"
                        className={cn(
                            'w-full bg-white/[0.04] border border-white/[0.08] rounded-xl',
                            'pl-9 pr-10 py-2.5 text-sm text-white placeholder:text-white/25',
                            'focus:outline-none focus:border-white/20 focus:bg-white/[0.06] transition-all'
                        )}
                    />
                    {query && (
                        <button
                            onClick={() => setQuery('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>

                {/* Type filter pills */}
                {availableTypes.length > 1 && (
                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            onClick={() => setTypeFilter(null)}
                            className={cn(
                                'text-[11px] px-3 py-1.5 rounded-full border transition-colors capitalize',
                                typeFilter === null
                                    ? 'bg-white/10 border-white/20 text-white'
                                    : 'border-white/[0.08] text-white/40 hover:text-white/60 hover:border-white/15'
                            )}
                        >
                            All
                        </button>
                        {availableTypes.map(t => {
                            const Icon = TYPE_ICON[t] ?? FileText;
                            return (
                                <button
                                    key={t}
                                    onClick={() => setTypeFilter(typeFilter === t ? null : t)}
                                    className={cn(
                                        'text-[11px] px-3 py-1.5 rounded-full border transition-colors capitalize flex items-center gap-1.5',
                                        typeFilter === t
                                            ? 'bg-white/10 border-white/20 text-white'
                                            : 'border-white/[0.08] text-white/40 hover:text-white/60 hover:border-white/15'
                                    )}
                                >
                                    <Icon className="h-3 w-3" />
                                    {t}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ─── Results count ───────────────────────────────────────────────── */}
            {(query || typeFilter) && (
                <p className="text-xs text-white/30 mb-6">
                    {filtered.length} result{filtered.length !== 1 ? 's' : ''}
                    {query && <> for &ldquo;{query}&rdquo;</>}
                    {typeFilter && <> · {typeFilter}</>}
                </p>
            )}

            {/* ─── Grid ────────────────────────────────────────────────────────── */}
            <AnimatePresence mode="popLayout">
                {filtered.length === 0 ? (
                    <motion.div
                        key="empty"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="col-span-full text-center py-20 text-white/25 text-sm"
                    >
                        No content matches your search.
                    </motion.div>
                ) : (
                    <motion.div
                        key="grid"
                        layout
                        className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
                    >
                        {filtered.map((item, i) => {
                            const Icon = TYPE_ICON[item.type] ?? FileText;
                            return (
                                <motion.div
                                    key={item.id}
                                    layout
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.97 }}
                                    transition={{ duration: 0.3, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                                >
                                    <Link
                                        href={`/discover/${category}/${item.id}`}
                                        className="group block rounded-2xl border border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.045] overflow-hidden transition-all duration-200"
                                    >
                                        {item.thumbnailURL ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={item.thumbnailURL}
                                                alt={item.title}
                                                className="w-full aspect-[16/9] object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                                            />
                                        ) : (
                                            <AIMediaPlaceholder
                                                type={item.type as any}
                                                aspect="aspect-[16/9]"
                                                showBadge={false}
                                            />
                                        )}
                                        <div className="p-4">
                                            <div className="flex items-center gap-2 mb-2">
                                                <Badge className="bg-white/8 text-white/40 border-white/10 text-[10px] capitalize flex items-center gap-1">
                                                    <Icon className="h-2.5 w-2.5" />
                                                    {item.type}
                                                </Badge>
                                                {item.publishedAt && (
                                                    <span className="text-[10px] text-white/25">
                                                        {format(new Date(item.publishedAt), 'MMM d, yyyy')}
                                                    </span>
                                                )}
                                            </div>
                                            <h3 className="text-sm font-semibold text-white leading-snug mb-1 group-hover:text-white/80 transition-colors">
                                                {item.title}
                                            </h3>
                                            <p className="text-xs text-white/35 line-clamp-2 leading-relaxed">
                                                {item.description}
                                            </p>
                                            <div className="flex items-center gap-1 mt-3 text-[10px] text-white/30 group-hover:text-white/60 transition-colors">
                                                View <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                                            </div>
                                        </div>
                                    </Link>
                                </motion.div>
                            );
                        })}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
