'use client';

import { motion } from 'framer-motion';
import { Sparkles, Bot, ImageIcon, Mic, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

export type PlaceholderType = 'image' | 'video' | 'podcast' | 'generic';

export interface AIMediaPlaceholderProps {
    type?: PlaceholderType;
    label?: string;
    description?: string;
    /** Aspect ratio class e.g. "aspect-video", "aspect-square" */
    aspect?: string;
    /** Extra classes on the root */
    className?: string;
    /** Whether to show the "AI-generated" badge */
    showBadge?: boolean;
    /** When true, shows a more subtle "coming soon" treatment */
    comingSoon?: boolean;
}

const TYPE_ICON: Record<PlaceholderType, React.ElementType> = {
    image:   ImageIcon,
    video:   Play,
    podcast: Mic,
    generic: Sparkles,
};

const TYPE_LABEL: Record<PlaceholderType, string> = {
    image:   'AI Image',
    video:   'AI Video',
    podcast: 'AI Podcast',
    generic: 'AI Content',
};

export function AIMediaPlaceholder({
    type = 'generic',
    label,
    description,
    aspect = 'aspect-video',
    className,
    showBadge = true,
    comingSoon = false,
}: AIMediaPlaceholderProps) {
    const Icon = TYPE_ICON[type];
    const displayLabel = label ?? TYPE_LABEL[type];

    return (
        <div
            className={cn(
                'relative overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br from-violet-950/60 via-indigo-950/40 to-black/60',
                aspect,
                className
            )}
        >
            {/* Animated shimmer */}
            <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent pointer-events-none"
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 3.5, repeat: Infinity, repeatDelay: 2.5, ease: 'easeInOut' }}
            />

            {/* Animated radial glow */}
            <motion.div
                className="absolute inset-0 pointer-events-none"
                style={{ background: 'radial-gradient(circle at 50% 50%, rgba(124,58,237,0.12) 0%, transparent 65%)' }}
                animate={{ opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* Grid dots */}
            <div
                className="absolute inset-0 opacity-[0.04] pointer-events-none"
                style={{
                    backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)',
                    backgroundSize: '28px 28px',
                }}
            />

            {/* Center content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                {/* Pulsing icon ring */}
                <div className="relative">
                    <motion.div
                        className="absolute inset-0 rounded-full bg-violet-500/20"
                        animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                    />
                    <div className="relative h-14 w-14 rounded-2xl bg-violet-500/15 border border-violet-500/20 flex items-center justify-center">
                        <Icon className="h-6 w-6 text-violet-400" />
                    </div>
                </div>

                <div>
                    <p className="text-sm font-semibold text-white/70">{displayLabel}</p>
                    {description && (
                        <p className="text-xs text-white/30 mt-1 max-w-[180px] leading-relaxed">{description}</p>
                    )}
                    {comingSoon && (
                        <p className="text-[10px] text-white/25 mt-2 uppercase tracking-widest">Coming soon</p>
                    )}
                </div>
            </div>

            {/* AI badge */}
            {showBadge && (
                <div className="absolute top-3 left-3">
                    <div className="flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-500/20 text-violet-400 backdrop-blur-sm">
                        <Bot className="h-2.5 w-2.5" />
                        AI-Ready
                    </div>
                </div>
            )}

            {/* Bottom label strip */}
            <div className="absolute bottom-0 inset-x-0 px-4 py-3 bg-gradient-to-t from-black/60 to-transparent">
                <p className="text-[10px] text-white/25 uppercase tracking-widest text-center">
                    Awaiting AI-generated content
                </p>
            </div>
        </div>
    );
}
