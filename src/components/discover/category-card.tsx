'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CategoryCardProps {
    id: string;
    label: string;
    description: string;
    icon: React.ElementType;
    /** Tailwind gradient classes e.g. "from-violet-600/25 via-violet-500/8 to-transparent" */
    gradient?: string;
    /** Tailwind border classes e.g. "border-violet-500/20 hover:border-violet-500/50" */
    border?: string;
    /** Tailwind icon container bg e.g. "bg-violet-500/15" */
    iconBg?: string;
    /** Tailwind icon color e.g. "text-violet-400" */
    iconColor?: string;
    /** Hex accent for glow */
    accent?: string;
    features?: string[];
    thumbnailURL?: string;
    href?: string;
    /** Extra classes for the root element */
    className?: string;
}

export function CategoryCard({
    label,
    description,
    icon: Icon,
    gradient = 'from-primary/20 to-transparent',
    border = 'border-border hover:border-primary/40',
    iconBg = 'bg-primary/10',
    iconColor = 'text-primary',
    accent = '#7c3aed',
    features = [],
    thumbnailURL,
    href = '/',
    className,
}: CategoryCardProps) {
    const cardRef = useRef<HTMLDivElement>(null);

    // 3-D tilt on mouse move
    const x = useMotionValue(0);
    const y = useMotionValue(0);
    const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [4, -4]), { stiffness: 300, damping: 30 });
    const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-4, 4]), { stiffness: 300, damping: 30 });

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        const rect = cardRef.current?.getBoundingClientRect();
        if (!rect) return;
        x.set((e.clientX - rect.left) / rect.width - 0.5);
        y.set((e.clientY - rect.top)  / rect.height - 0.5);
    };

    const handleMouseLeave = () => {
        x.set(0);
        y.set(0);
    };

    return (
        <motion.div
            ref={cardRef}
            style={{ rotateX, rotateY, transformStyle: 'preserve-3d', perspective: 800 }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className={cn(
                'group relative overflow-hidden rounded-2xl border transition-all duration-300 cursor-default',
                'bg-black/30 backdrop-blur-sm',
                border,
                className
            )}
        >
            {/* Gradient background */}
            <div className={cn('absolute inset-0 bg-gradient-to-br opacity-100', gradient)} />

            {/* Hover glow */}
            <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl pointer-events-none"
                style={{ boxShadow: `inset 0 0 60px ${accent}18` }}
            />

            {/* Thumbnail */}
            {thumbnailURL && (
                <div className="relative h-36 w-full overflow-hidden">
                    <Image src={thumbnailURL} alt={label} fill sizes="400px" className="object-cover opacity-60 group-hover:opacity-80 transition-opacity duration-300 scale-105 group-hover:scale-100" />
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/60" />
                </div>
            )}

            {/* Content */}
            <div className={cn('relative z-10 p-6', thumbnailURL && 'pt-4')}>
                <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center mb-5', iconBg)}>
                    <Icon className={cn('h-5 w-5', iconColor)} />
                </div>

                <h3 className="text-base font-semibold text-white mb-2">{label}</h3>
                <p className="text-sm text-white/45 leading-relaxed mb-5">{description}</p>

                {features.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-5">
                        {features.map(f => (
                            <span
                                key={f}
                                className="text-[10px] px-2.5 py-1 rounded-full border border-white/10 text-white/40 bg-white/[0.04]"
                            >
                                {f}
                            </span>
                        ))}
                    </div>
                )}

                <Link
                    href={href}
                    className={cn('inline-flex items-center gap-1.5 text-xs font-medium transition-all', iconColor, 'hover:brightness-125')}
                >
                    Explore
                    <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                </Link>
            </div>
        </motion.div>
    );
}
