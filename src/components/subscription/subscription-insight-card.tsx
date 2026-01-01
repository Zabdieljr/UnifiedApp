'use client';

import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus, Sparkles } from 'lucide-react';

interface SparklineData {
    value: number;
}

interface SubscriptionInsightCardProps {
    title: string;
    value: string | number;
    change: string;
    trend: 'up' | 'down' | 'flat';
    icon: React.ElementType;
    sparklineData?: SparklineData[];
    gradient?: 'purple' | 'green' | 'amber' | 'blue' | 'rose';
    delay?: number;
    insight?: string;
}

const gradientMap = {
    purple: {
        bg: 'from-violet-500/10 via-purple-500/5 to-transparent',
        icon: 'from-violet-500 to-purple-600',
        spark: '#8B5CF6',
    },
    green: {
        bg: 'from-emerald-500/10 via-green-500/5 to-transparent',
        icon: 'from-emerald-500 to-green-600',
        spark: '#10B981',
    },
    amber: {
        bg: 'from-amber-500/10 via-orange-500/5 to-transparent',
        icon: 'from-amber-500 to-orange-600',
        spark: '#F59E0B',
    },
    blue: {
        bg: 'from-blue-500/10 via-cyan-500/5 to-transparent',
        icon: 'from-blue-500 to-cyan-600',
        spark: '#3B82F6',
    },
    rose: {
        bg: 'from-rose-500/10 via-pink-500/5 to-transparent',
        icon: 'from-rose-500 to-pink-600',
        spark: '#F43F5E',
    },
};

function Sparkline({ data, color }: { data: SparklineData[]; color: string }) {
    if (!data || data.length < 2) return null;

    const max = Math.max(...data.map(d => d.value));
    const min = Math.min(...data.map(d => d.value));
    const range = max - min || 1;

    const width = 100;
    const height = 32;
    const padding = 4;

    const points = data.map((d, i) => {
        const x = padding + (i / (data.length - 1)) * (width - 2 * padding);
        const y = height - padding - ((d.value - min) / range) * (height - 2 * padding);
        return `${x},${y}`;
    }).join(' ');

    const pathD = `M ${points.split(' ').join(' L ')}`;

    return (
        <svg width={width} height={height} className="overflow-visible">
            {/* Gradient fill under the line */}
            <defs>
                <linearGradient id={`spark-gradient-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={color} stopOpacity="0.3" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>

            {/* Area fill */}
            <motion.path
                d={`${pathD} L ${width - padding},${height - padding} L ${padding},${height - padding} Z`}
                fill={`url(#spark-gradient-${color})`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.5 }}
            />

            {/* Line */}
            <motion.path
                d={pathD}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.2, duration: 0.8, ease: 'easeOut' }}
            />

            {/* End dot */}
            <motion.circle
                cx={width - padding}
                cy={height - padding - ((data[data.length - 1].value - min) / range) * (height - 2 * padding)}
                r="3"
                fill={color}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 1, type: 'spring' }}
            />
        </svg>
    );
}

export function SubscriptionInsightCard({
    title,
    value,
    change,
    trend,
    icon: Icon,
    sparklineData,
    gradient = 'purple',
    delay = 0,
    insight,
}: SubscriptionInsightCardProps) {
    const colors = gradientMap[gradient];

    const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
    const trendColor = trend === 'up'
        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
        : trend === 'down'
            ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
            : 'bg-gray-500/10 text-gray-600 border-gray-500/20';

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, type: 'spring', stiffness: 100 }}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="group"
        >
            <Card className="relative overflow-hidden border-0 shadow-lg hover:shadow-xl transition-shadow duration-300">
                {/* Gradient background */}
                <div className={cn(
                    "absolute inset-0 bg-gradient-to-br opacity-60 group-hover:opacity-100 transition-opacity duration-300",
                    colors.bg
                )} />

                {/* Glass morphism overlay */}
                <div className="absolute inset-0 bg-card/80 backdrop-blur-xl" />

                <CardContent className="relative p-5">
                    <div className="flex items-start justify-between mb-4">
                        {/* Icon with gradient background */}
                        <motion.div
                            className={cn(
                                "h-12 w-12 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-lg",
                                colors.icon
                            )}
                            whileHover={{ rotate: [0, -5, 5, 0], transition: { duration: 0.4 } }}
                        >
                            <Icon className="h-6 w-6 text-white" />
                        </motion.div>

                        {/* Sparkline */}
                        {sparklineData && sparklineData.length > 0 && (
                            <div className="opacity-60 group-hover:opacity-100 transition-opacity">
                                <Sparkline data={sparklineData} color={colors.spark} />
                            </div>
                        )}
                    </div>

                    {/* Value */}
                    <motion.p
                        className="text-3xl font-bold tracking-tight mb-1"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: delay + 0.1 }}
                    >
                        {value}
                    </motion.p>

                    {/* Title and change */}
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-muted-foreground font-medium">{title}</p>
                        <Badge
                            variant="outline"
                            className={cn("text-xs font-semibold flex items-center gap-1", trendColor)}
                        >
                            <TrendIcon className="h-3 w-3" />
                            {change}
                        </Badge>
                    </div>

                    {/* Insight tooltip - appears on hover */}
                    {insight && (
                        <motion.div
                            className="mt-3 pt-3 border-t border-border/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                            initial={{ height: 0, opacity: 0 }}
                            whileHover={{ height: 'auto', opacity: 1 }}
                        >
                            <div className="flex items-start gap-2 text-xs text-muted-foreground">
                                <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                                <span>{insight}</span>
                            </div>
                        </motion.div>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
}

export default SubscriptionInsightCard;
