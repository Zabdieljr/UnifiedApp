'use client';

import { useMemo } from 'react';
import { ActivityHeatmapData, ANALYTICS_COLORS } from '@/types/analytics';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface ActivityHeatmapProps {
    data: ActivityHeatmapData[];
    className?: string;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

// Color scale for heatmap (cool to hot)
const getHeatColor = (value: number): string => {
    if (value === 0) return 'rgba(139, 92, 246, 0.05)'; // Very light violet
    if (value < 0.25) return 'rgba(139, 92, 246, 0.2)';
    if (value < 0.5) return 'rgba(139, 92, 246, 0.4)';
    if (value < 0.75) return 'rgba(139, 92, 246, 0.6)';
    return 'rgba(139, 92, 246, 0.9)';
};

// Format hour for display
const formatHour = (hour: number): string => {
    if (hour === 0) return '12am';
    if (hour === 12) return '12pm';
    if (hour < 12) return `${hour}am`;
    return `${hour - 12}pm`;
};

export function ActivityHeatmap({ data, className }: ActivityHeatmapProps) {
    // Create a lookup map for quick data access
    const dataMap = useMemo(() => {
        const map = new Map<string, ActivityHeatmapData>();
        data.forEach((d) => {
            map.set(`${d.day}-${d.hour}`, d);
        });
        return map;
    }, [data]);

    // Find peak hours
    const peakHour = useMemo(() => {
        if (data.length === 0) return null;
        return data.reduce((max, curr) => curr.value > max.value ? curr : max, data[0]);
    }, [data]);

    return (
        <TooltipProvider>
            <div className={cn("space-y-4", className)}>
                {/* Legend */}
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Activity Distribution</span>
                    <div className="flex items-center gap-2">
                        <span>Less</span>
                        <div className="flex gap-0.5">
                            {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                                <div
                                    key={v}
                                    className="w-3 h-3 rounded-sm"
                                    style={{ backgroundColor: getHeatColor(v) }}
                                />
                            ))}
                        </div>
                        <span>More</span>
                    </div>
                </div>

                {/* Heatmap grid */}
                <div className="relative overflow-x-auto">
                    <div className="min-w-[600px]">
                        {/* Hour labels */}
                        <div className="flex ml-12 mb-1">
                            {HOURS.filter((h) => h % 3 === 0).map((hour) => (
                                <div
                                    key={hour}
                                    className="text-xs text-muted-foreground"
                                    style={{ width: '48px', marginLeft: hour === 0 ? 0 : '48px' }}
                                >
                                    {formatHour(hour)}
                                </div>
                            ))}
                        </div>

                        {/* Day rows */}
                        {DAYS.map((day, dayIndex) => (
                            <div key={day} className="flex items-center gap-2">
                                {/* Day label */}
                                <div className="w-10 text-xs text-muted-foreground text-right">
                                    {day}
                                </div>

                                {/* Hour cells */}
                                <div className="flex gap-0.5">
                                    {HOURS.map((hour) => {
                                        const cellData = dataMap.get(`${dayIndex}-${hour}`);
                                        const value = cellData?.value ?? 0;
                                        const actualValue = cellData?.actualValue ?? 0;
                                        const isPeak = peakHour && peakHour.day === dayIndex && peakHour.hour === hour;

                                        return (
                                            <Tooltip key={`${dayIndex}-${hour}`}>
                                                <TooltipTrigger asChild>
                                                    <motion.div
                                                        initial={{ scale: 0, opacity: 0 }}
                                                        animate={{ scale: 1, opacity: 1 }}
                                                        transition={{
                                                            delay: (dayIndex * 24 + hour) * 0.002,
                                                            type: 'spring',
                                                            stiffness: 300,
                                                        }}
                                                        className={cn(
                                                            "w-5 h-5 rounded-sm cursor-pointer transition-all duration-200",
                                                            "hover:ring-2 hover:ring-primary hover:ring-offset-1",
                                                            isPeak && "ring-2 ring-amber-400 ring-offset-1"
                                                        )}
                                                        style={{ backgroundColor: getHeatColor(value) }}
                                                    />
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <div className="text-xs">
                                                        <p className="font-semibold">{day} at {formatHour(hour)}</p>
                                                        <p className="text-muted-foreground">
                                                            {actualValue} {actualValue === 1 ? 'activity' : 'activities'}
                                                        </p>
                                                        {isPeak && (
                                                            <p className="text-amber-500 font-medium">🔥 Peak time!</p>
                                                        )}
                                                    </div>
                                                </TooltipContent>
                                            </Tooltip>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Peak time indicator */}
                {peakHour && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20"
                    >
                        <span className="text-amber-500 text-lg">🔥</span>
                        <div>
                            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                                Peak Activity Time
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {DAYS[peakHour.day]} at {formatHour(peakHour.hour)} — {peakHour.actualValue} activities
                            </p>
                        </div>
                    </motion.div>
                )}
            </div>
        </TooltipProvider>
    );
}

// Helper function to generate mock heatmap data for testing
export function generateMockHeatmapData(): ActivityHeatmapData[] {
    const data: ActivityHeatmapData[] = [];

    for (let day = 0; day < 7; day++) {
        for (let hour = 0; hour < 24; hour++) {
            // Simulate realistic activity patterns
            let baseValue = 0;

            // More activity during work hours
            if (hour >= 9 && hour <= 17) {
                baseValue += 0.3;
            }

            // Lunch peak
            if (hour >= 12 && hour <= 13) {
                baseValue += 0.2;
            }

            // Evening peak
            if (hour >= 19 && hour <= 22) {
                baseValue += 0.3;
            }

            // Weekend adjustment
            if (day === 0 || day === 6) {
                baseValue *= 0.6;
                // Weekend mornings are slower
                if (hour >= 8 && hour <= 11) {
                    baseValue += 0.15;
                }
            }

            // Add randomness
            const randomFactor = Math.random() * 0.3;
            const value = Math.min(1, Math.max(0, baseValue + randomFactor));
            const actualValue = Math.round(value * 50);

            data.push({
                day,
                hour,
                value,
                actualValue,
            });
        }
    }

    return data;
}
