'use client';

import { TimeSeriesDataPoint, CHART_COLORS, ANALYTICS_COLORS } from '@/types/analytics';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    TrendingUp,
    TrendingDown,
    BarChart3,
    LineChart as LineChartIcon,
    ArrowUpRight,
    ArrowDownRight,
    Minus
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useState, useMemo } from 'react';

interface EngagementChartProps {
    data: TimeSeriesDataPoint[];
    title: string;
    description?: string;
    color?: string;
    showTrend?: boolean;
    className?: string;
}

type ChartType = 'line' | 'bar';

// Calculate trend from data
function calculateTrend(data: TimeSeriesDataPoint[]): {
    direction: 'up' | 'down' | 'stable';
    percentage: number;
    current: number;
    previous: number;
} {
    if (data.length < 2) {
        return { direction: 'stable', percentage: 0, current: 0, previous: 0 };
    }

    const current = data[data.length - 1].value;
    const previous = data[Math.max(0, data.length - 8)].value; // Compare with ~week ago
    const diff = current - previous;
    const percentage = previous > 0 ? Math.abs((diff / previous) * 100) : 0;

    return {
        direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'stable',
        percentage: Math.round(percentage),
        current,
        previous,
    };
}

// Sparkline component for mini charts in stat cards
export function Sparkline({
    data,
    color = ANALYTICS_COLORS.primary,
    height = 40,
    width = 100,
}: {
    data: number[];
    color?: string;
    height?: number;
    width?: number;
}) {
    if (data.length < 2) return null;

    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;

    const points = data.map((value, i) => {
        const x = (i / (data.length - 1)) * width;
        const y = height - ((value - min) / range) * (height - 4);
        return `${x},${y}`;
    }).join(' ');

    // Create gradient area
    const areaPoints = `0,${height} ${points} ${width},${height}`;

    return (
        <svg width={width} height={height} className="overflow-visible">
            <defs>
                <linearGradient id={`gradient-${color}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={color} stopOpacity="0.3" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>

            {/* Area */}
            <motion.polygon
                points={areaPoints}
                fill={`url(#gradient-${color})`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
            />

            {/* Line */}
            <motion.polyline
                points={points}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1, ease: 'easeOut' }}
            />

            {/* End dot */}
            <motion.circle
                cx={width}
                cy={height - ((data[data.length - 1] - min) / range) * (height - 4)}
                r="3"
                fill={color}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 1, type: 'spring' }}
            />
        </svg>
    );
}

// Main engagement chart component
export function EngagementChart({
    data,
    title,
    description,
    color = ANALYTICS_COLORS.primary,
    showTrend = true,
    className,
}: EngagementChartProps) {
    const [chartType, setChartType] = useState<ChartType>('line');
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    const trend = useMemo(() => calculateTrend(data), [data]);

    const maxValue = useMemo(() => Math.max(...data.map(d => d.value)), [data]);
    const minValue = useMemo(() => Math.min(...data.map(d => d.value)), [data]);
    const valueRange = maxValue - minValue || 1;

    // Normalize data for chart
    const chartHeight = 200;
    const chartWidth = '100%';

    return (
        <Card className={cn("", className)}>
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-base">{title}</CardTitle>
                        {description && (
                            <CardDescription>{description}</CardDescription>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Trend indicator */}
                        {showTrend && (
                            <Badge
                                variant="secondary"
                                className={cn(
                                    "font-medium",
                                    trend.direction === 'up' && "bg-green-500/10 text-green-600",
                                    trend.direction === 'down' && "bg-red-500/10 text-red-600",
                                    trend.direction === 'stable' && "bg-gray-500/10 text-gray-600"
                                )}
                            >
                                {trend.direction === 'up' && <ArrowUpRight className="h-3 w-3 mr-1" />}
                                {trend.direction === 'down' && <ArrowDownRight className="h-3 w-3 mr-1" />}
                                {trend.direction === 'stable' && <Minus className="h-3 w-3 mr-1" />}
                                {trend.percentage}%
                            </Badge>
                        )}

                        {/* Chart type toggle */}
                        <div className="flex rounded-lg bg-muted p-1">
                            <Button
                                variant={chartType === 'line' ? 'default' : 'ghost'}
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => setChartType('line')}
                            >
                                <LineChartIcon className="h-4 w-4" />
                            </Button>
                            <Button
                                variant={chartType === 'bar' ? 'default' : 'ghost'}
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => setChartType('bar')}
                            >
                                <BarChart3 className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            </CardHeader>

            <CardContent>
                {/* Chart container */}
                <div
                    className="relative h-[200px] mt-4"
                    onMouseLeave={() => setHoveredIndex(null)}
                >
                    {chartType === 'line' ? (
                        // Line chart
                        <svg width="100%" height={chartHeight} className="overflow-visible">
                            <defs>
                                <linearGradient id="chartGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stopColor={color} stopOpacity="0.2" />
                                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                                </linearGradient>
                            </defs>

                            {/* Grid lines */}
                            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
                                <line
                                    key={ratio}
                                    x1="0"
                                    y1={chartHeight * ratio}
                                    x2="100%"
                                    y2={chartHeight * ratio}
                                    stroke="currentColor"
                                    strokeOpacity="0.1"
                                    strokeDasharray="4 4"
                                />
                            ))}

                            {/* Area fill */}
                            <motion.path
                                d={`
                  M 0 ${chartHeight}
                  ${data.map((d, i) => {
                                    const x = (i / (data.length - 1)) * 100;
                                    const y = chartHeight - ((d.value - minValue) / valueRange) * (chartHeight - 20);
                                    return `L ${x}% ${y}`;
                                }).join(' ')}
                  L 100% ${chartHeight}
                  Z
                `}
                                fill="url(#chartGradient)"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.5 }}
                            />

                            {/* Line */}
                            <motion.path
                                d={`
                  M ${data.map((d, i) => {
                                    const x = (i / (data.length - 1)) * 100;
                                    const y = chartHeight - ((d.value - minValue) / valueRange) * (chartHeight - 20);
                                    return `${i === 0 ? '' : 'L '}${x}% ${y}`;
                                }).join(' ')}
                `}
                                fill="none"
                                stroke={color}
                                strokeWidth="2"
                                strokeLinecap="round"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 1.5 }}
                            />

                            {/* Data points */}
                            {data.map((d, i) => {
                                const x = (i / (data.length - 1)) * 100;
                                const y = chartHeight - ((d.value - minValue) / valueRange) * (chartHeight - 20);

                                return (
                                    <g key={i}>
                                        <circle
                                            cx={`${x}%`}
                                            cy={y}
                                            r={hoveredIndex === i ? 6 : 4}
                                            fill={color}
                                            stroke="white"
                                            strokeWidth="2"
                                            className="cursor-pointer transition-all"
                                            onMouseEnter={() => setHoveredIndex(i)}
                                        />
                                    </g>
                                );
                            })}
                        </svg>
                    ) : (
                        // Bar chart
                        <div className="flex items-end justify-between h-full gap-1">
                            {data.map((d, i) => {
                                const height = ((d.value - minValue) / valueRange) * 100;

                                return (
                                    <TooltipProvider key={i}>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <motion.div
                                                    className="flex-1 rounded-t-lg cursor-pointer transition-all hover:opacity-80"
                                                    style={{
                                                        backgroundColor: color,
                                                        minWidth: 4,
                                                    }}
                                                    initial={{ height: 0 }}
                                                    animate={{ height: `${Math.max(4, height)}%` }}
                                                    transition={{ delay: i * 0.03, duration: 0.5 }}
                                                    onMouseEnter={() => setHoveredIndex(i)}
                                                    onMouseLeave={() => setHoveredIndex(null)}
                                                />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <div className="text-xs">
                                                    <p className="font-semibold">{d.label || d.date}</p>
                                                    <p className="text-muted-foreground">{d.value.toLocaleString()}</p>
                                                </div>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                );
                            })}
                        </div>
                    )}

                    {/* Hover tooltip */}
                    {hoveredIndex !== null && chartType === 'line' && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="absolute bg-popover border shadow-lg rounded-lg px-3 py-2 pointer-events-none z-10"
                            style={{
                                left: `${(hoveredIndex / (data.length - 1)) * 100}%`,
                                top: chartHeight - ((data[hoveredIndex].value - minValue) / valueRange) * (chartHeight - 20) - 60,
                                transform: 'translateX(-50%)',
                            }}
                        >
                            <p className="text-xs text-muted-foreground">{data[hoveredIndex].label || data[hoveredIndex].date}</p>
                            <p className="font-bold" style={{ color }}>{data[hoveredIndex].value.toLocaleString()}</p>
                        </motion.div>
                    )}
                </div>

                {/* X-axis labels */}
                <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                    {data
                        .filter((_, i) => i % Math.ceil(data.length / 7) === 0 || i === data.length - 1)
                        .map((d, i) => (
                            <span key={i}>{d.label || d.date}</span>
                        ))}
                </div>
            </CardContent>
        </Card>
    );
}

// Helper to generate mock time series data
export function generateMockTimeSeriesData(
    days: number,
    baseValue: number,
    variance: number
): TimeSeriesDataPoint[] {
    const data: TimeSeriesDataPoint[] = [];
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);

        // Add some trend and randomness
        const trend = (days - i) * 0.02;
        const random = (Math.random() - 0.5) * variance;
        const weekendDip = [0, 6].includes(date.getDay()) ? -variance * 0.3 : 0;

        data.push({
            date: date.toISOString().split('T')[0],
            value: Math.max(0, Math.round(baseValue * (1 + trend) + random + weekendDip)),
            label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        });
    }

    return data;
}
