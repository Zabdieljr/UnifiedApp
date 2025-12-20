'use client';

import { useState, useEffect } from 'react';
import { CommunityHealthScore, getHealthScoreLabel, getHealthScoreColor, HEALTH_SCORE_THRESHOLDS } from '@/types/analytics';
import { motion, AnimatePresence } from 'framer-motion';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus, Sparkles } from 'lucide-react';

interface HealthScoreRingProps {
    score: CommunityHealthScore;
    previousScore?: number;
    size?: 'sm' | 'md' | 'lg';
    showBreakdown?: boolean;
    className?: string;
}

const SIZE_CONFIG = {
    sm: { outer: 120, stroke: 8, fontSize: 'text-2xl', labelSize: 'text-xs' },
    md: { outer: 180, stroke: 12, fontSize: 'text-4xl', labelSize: 'text-sm' },
    lg: { outer: 240, stroke: 16, fontSize: 'text-5xl', labelSize: 'text-base' },
};

// Animated counter hook
function useAnimatedValue(target: number, duration: number = 1000) {
    const [value, setValue] = useState(0);

    useEffect(() => {
        let startTime: number;
        let animationFrame: number;

        const animate = (timestamp: number) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);

            // Easing function (ease-out-cubic)
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(Math.round(target * eased));

            if (progress < 1) {
                animationFrame = requestAnimationFrame(animate);
            }
        };

        animationFrame = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animationFrame);
    }, [target, duration]);

    return value;
}

// Sub-score indicator component
function SubScoreIndicator({
    label,
    value,
    color,
    delay,
}: {
    label: string;
    value: number;
    color: string;
    delay: number;
}) {
    const animatedValue = useAnimatedValue(value, 1200);

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, duration: 0.4 }}
            className="flex items-center gap-2"
        >
            <div
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: color }}
            />
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className="text-xs font-semibold ml-auto">{animatedValue}</span>
        </motion.div>
    );
}

export function HealthScoreRing({
    score,
    previousScore,
    size = 'md',
    showBreakdown = true,
    className,
}: HealthScoreRingProps) {
    const config = SIZE_CONFIG[size];
    const radius = (config.outer - config.stroke) / 2;
    const circumference = 2 * Math.PI * radius;

    const animatedScore = useAnimatedValue(score.overall, 1500);
    const scoreColor = getHealthScoreColor(score.overall);
    const scoreLabel = getHealthScoreLabel(score.overall);

    // Calculate trend
    const trend = previousScore !== undefined
        ? score.overall > previousScore
            ? 'up'
            : score.overall < previousScore
                ? 'down'
                : 'stable'
        : undefined;

    const trendDiff = previousScore !== undefined
        ? Math.abs(score.overall - previousScore)
        : 0;

    // Calculate stroke dash for animation
    const [strokeDashoffset, setStrokeDashoffset] = useState(circumference);

    useEffect(() => {
        const timer = setTimeout(() => {
            setStrokeDashoffset(circumference - (circumference * score.overall) / 100);
        }, 100);
        return () => clearTimeout(timer);
    }, [circumference, score.overall]);

    return (
        <TooltipProvider>
            <div className={cn("flex flex-col items-center gap-4", className)}>
                {/* Main ring */}
                <div className="relative" style={{ width: config.outer, height: config.outer }}>
                    {/* Background ring */}
                    <svg
                        width={config.outer}
                        height={config.outer}
                        viewBox={`0 0 ${config.outer} ${config.outer}`}
                        className="transform -rotate-90"
                    >
                        <circle
                            cx={config.outer / 2}
                            cy={config.outer / 2}
                            r={radius}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={config.stroke}
                            className="text-muted/30"
                        />

                        {/* Animated score ring */}
                        <motion.circle
                            cx={config.outer / 2}
                            cy={config.outer / 2}
                            r={radius}
                            fill="none"
                            stroke={scoreColor}
                            strokeWidth={config.stroke}
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            style={{
                                transition: 'stroke-dashoffset 1.5s ease-out',
                                filter: `drop-shadow(0 0 8px ${scoreColor}40)`,
                            }}
                        />
                    </svg>

                    {/* Center content */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <motion.div
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
                            className="flex items-baseline gap-0.5"
                        >
                            <span className={cn("font-bold", config.fontSize)} style={{ color: scoreColor }}>
                                {animatedScore}
                            </span>
                            <span className="text-muted-foreground text-sm">/100</span>
                        </motion.div>

                        <motion.span
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 1 }}
                            className={cn("font-medium", config.labelSize)}
                            style={{ color: scoreColor }}
                        >
                            {scoreLabel}
                        </motion.span>

                        {/* Trend indicator */}
                        {trend && (
                            <motion.div
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 1.2 }}
                                className={cn(
                                    "flex items-center gap-1 text-xs mt-1 px-2 py-0.5 rounded-full",
                                    trend === 'up' && "bg-green-500/20 text-green-600",
                                    trend === 'down' && "bg-red-500/20 text-red-600",
                                    trend === 'stable' && "bg-gray-500/20 text-gray-600"
                                )}
                            >
                                {trend === 'up' && <TrendingUp className="h-3 w-3" />}
                                {trend === 'down' && <TrendingDown className="h-3 w-3" />}
                                {trend === 'stable' && <Minus className="h-3 w-3" />}
                                {trendDiff > 0 && (
                                    <span>{trend === 'up' ? '+' : '-'}{trendDiff}</span>
                                )}
                            </motion.div>
                        )}
                    </div>

                    {/* Sparkle effects for excellent scores */}
                    {score.overall >= HEALTH_SCORE_THRESHOLDS.excellent && (
                        <motion.div
                            className="absolute top-0 right-0"
                            initial={{ scale: 0 }}
                            animate={{ scale: 1, rotate: [0, 10, -10, 0] }}
                            transition={{ delay: 1.5, duration: 0.5 }}
                        >
                            <Sparkles className="h-6 w-6 text-amber-400" />
                        </motion.div>
                    )}
                </div>

                {/* Breakdown metrics */}
                {showBreakdown && (
                    <div className="w-full max-w-[200px] space-y-2">
                        <SubScoreIndicator
                            label="Engagement"
                            value={score.engagement}
                            color="#8B5CF6"
                            delay={0.8}
                        />
                        <SubScoreIndicator
                            label="Growth"
                            value={score.growth}
                            color="#06B6D4"
                            delay={0.9}
                        />
                        <SubScoreIndicator
                            label="Retention"
                            value={score.retention}
                            color="#10B981"
                            delay={1.0}
                        />
                        <SubScoreIndicator
                            label="Content"
                            value={score.contentQuality}
                            color="#F59E0B"
                            delay={1.1}
                        />
                    </div>
                )}
            </div>
        </TooltipProvider>
    );
}
