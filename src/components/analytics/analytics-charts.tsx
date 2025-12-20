'use client';

import {
    StatCard,
    TimeSeriesDataPoint,
    formatAnalyticsNumber,
} from '@/types/creator-analytics';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    TrendingUp,
    TrendingDown,
    Minus,
    ArrowUpRight,
    ArrowDownRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

// ============================================
// Stat Card Component
// ============================================

interface AnalyticsStatCardProps {
    stat: StatCard;
    icon?: React.ReactNode;
    animationDelay?: number;
}

export function AnalyticsStatCard({ stat, icon, animationDelay = 0 }: AnalyticsStatCardProps) {
    const formattedValue = formatAnalyticsNumber(stat.value, stat.format);
    const isPositive = stat.trend === 'up';
    const isNegative = stat.trend === 'down';

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: animationDelay }}
        >
            <Card className="relative overflow-hidden">
                {/* Background gradient based on trend */}
                <div className={cn(
                    "absolute inset-0 opacity-5 pointer-events-none",
                    isPositive && "bg-gradient-to-br from-green-500 to-emerald-500",
                    isNegative && "bg-gradient-to-br from-red-500 to-rose-500"
                )} />

                <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                        {icon && (
                            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                {icon}
                            </div>
                        )}

                        {stat.change !== undefined && (
                            <Badge
                                variant="secondary"
                                className={cn(
                                    "text-xs",
                                    isPositive && "bg-green-500/10 text-green-600 border-green-500/20",
                                    isNegative && "bg-red-500/10 text-red-600 border-red-500/20"
                                )}
                            >
                                {isPositive && <ArrowUpRight className="h-3 w-3 mr-0.5" />}
                                {isNegative && <ArrowDownRight className="h-3 w-3 mr-0.5" />}
                                {Math.abs(stat.change).toFixed(1)}%
                            </Badge>
                        )}
                    </div>

                    <div className="mt-4">
                        <motion.p
                            initial={{ scale: 0.5 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: animationDelay + 0.1, type: 'spring' }}
                            className="text-3xl font-bold"
                        >
                            {formattedValue}
                        </motion.p>
                        <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}

// ============================================
// Mini Sparkline Chart
// ============================================

interface SparklineChartProps {
    data: TimeSeriesDataPoint[];
    color?: string;
    height?: number;
    showArea?: boolean;
}

export function SparklineChart({
    data,
    color = 'hsl(var(--primary))',
    height = 40,
    showArea = true,
}: SparklineChartProps) {
    if (data.length < 2) return null;

    const values = data.map(d => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    const points = data.map((d, i) => {
        const x = (i / (data.length - 1)) * 100;
        const y = height - ((d.value - min) / range) * height;
        return `${x},${y}`;
    }).join(' ');

    const areaPoints = `0,${height} ${points} 100,${height}`;

    return (
        <svg
            viewBox={`0 0 100 ${height}`}
            className="w-full"
            style={{ height }}
            preserveAspectRatio="none"
        >
            {showArea && (
                <polygon
                    points={areaPoints}
                    fill={color}
                    fillOpacity={0.1}
                />
            )}
            <polyline
                points={points}
                fill="none"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

// ============================================
// Bar Chart Component
// ============================================

interface BarChartProps {
    data: { label: string; value: number; color?: string }[];
    height?: number;
    showLabels?: boolean;
}

export function SimpleBarChart({ data, height = 200, showLabels = true }: BarChartProps) {
    const max = Math.max(...data.map(d => d.value));

    return (
        <div className="flex items-end justify-between gap-2" style={{ height }}>
            {data.map((item, i) => {
                const barHeight = (item.value / max) * 100;
                return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-2">
                        <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${barHeight}%` }}
                            transition={{ delay: i * 0.05, duration: 0.4 }}
                            className="w-full rounded-t-md"
                            style={{
                                backgroundColor: item.color || 'hsl(var(--primary))',
                                minHeight: 4,
                            }}
                        />
                        {showLabels && (
                            <span className="text-xs text-muted-foreground truncate max-w-full">
                                {item.label}
                            </span>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

// ============================================
// Donut Chart Component
// ============================================

interface DonutChartProps {
    data: { label: string; value: number; color: string }[];
    size?: number;
    thickness?: number;
    centerLabel?: string;
    centerValue?: string;
}

export function DonutChart({
    data,
    size = 160,
    thickness = 20,
    centerLabel,
    centerValue,
}: DonutChartProps) {
    const total = data.reduce((sum, d) => sum + d.value, 0);
    const radius = (size - thickness) / 2;
    const circumference = 2 * Math.PI * radius;

    let accumulatedPercentage = 0;

    return (
        <div className="relative" style={{ width: size, height: size }}>
            <svg viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90">
                {data.map((item, i) => {
                    const percentage = item.value / total;
                    const strokeDasharray = `${circumference * percentage} ${circumference}`;
                    const strokeDashoffset = -circumference * accumulatedPercentage;
                    accumulatedPercentage += percentage;

                    return (
                        <motion.circle
                            key={i}
                            initial={{ strokeDashoffset: -circumference }}
                            animate={{ strokeDashoffset }}
                            transition={{ delay: i * 0.1, duration: 0.5 }}
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            fill="none"
                            stroke={item.color}
                            strokeWidth={thickness}
                            strokeDasharray={strokeDasharray}
                            strokeLinecap="round"
                        />
                    );
                })}
            </svg>

            {(centerLabel || centerValue) && (
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    {centerValue && (
                        <span className="text-2xl font-bold">{centerValue}</span>
                    )}
                    {centerLabel && (
                        <span className="text-xs text-muted-foreground">{centerLabel}</span>
                    )}
                </div>
            )}
        </div>
    );
}

// ============================================
// Progress Bar Component
// ============================================

interface ProgressBarProps {
    value: number;
    max?: number;
    label?: string;
    color?: string;
    showPercentage?: boolean;
}

export function AnalyticsProgressBar({
    value,
    max = 100,
    label,
    color = 'hsl(var(--primary))',
    showPercentage = true,
}: ProgressBarProps) {
    const percentage = Math.min((value / max) * 100, 100);

    return (
        <div className="space-y-2">
            {(label || showPercentage) && (
                <div className="flex justify-between text-sm">
                    {label && <span className="text-muted-foreground">{label}</span>}
                    {showPercentage && <span className="font-medium">{percentage.toFixed(0)}%</span>}
                </div>
            )}
            <div className="h-2 bg-muted rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 0.5 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: color }}
                />
            </div>
        </div>
    );
}

// ============================================
// Metric Card with Sparkline
// ============================================

interface MetricCardProps {
    title: string;
    value: string | number;
    change?: number;
    trend?: 'up' | 'down' | 'neutral';
    sparklineData?: TimeSeriesDataPoint[];
    icon?: React.ReactNode;
}

export function MetricCard({
    title,
    value,
    change,
    trend = 'neutral',
    sparklineData,
    icon,
}: MetricCardProps) {
    return (
        <Card>
            <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">{title}</span>
                    {icon}
                </div>

                <div className="flex items-end justify-between">
                    <div>
                        <p className="text-2xl font-bold">{value}</p>
                        {change !== undefined && (
                            <p className={cn(
                                "text-xs flex items-center gap-0.5",
                                trend === 'up' && "text-green-600",
                                trend === 'down' && "text-red-600"
                            )}>
                                {trend === 'up' && <TrendingUp className="h-3 w-3" />}
                                {trend === 'down' && <TrendingDown className="h-3 w-3" />}
                                {trend === 'neutral' && <Minus className="h-3 w-3" />}
                                {change > 0 ? '+' : ''}{change.toFixed(1)}%
                            </p>
                        )}
                    </div>

                    {sparklineData && sparklineData.length > 0 && (
                        <div className="w-20">
                            <SparklineChart
                                data={sparklineData}
                                height={32}
                                color={trend === 'up' ? '#10B981' : trend === 'down' ? '#EF4444' : 'hsl(var(--primary))'}
                            />
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
