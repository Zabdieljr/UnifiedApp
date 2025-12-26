'use client';

import { useState, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Clock, AlertTriangle, Timer, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SessionTimerProps {
    /** Booked duration in minutes */
    bookedDuration: number;
    /** When the session actually started */
    startTime: Date | null;
    /** Callback when session time is up */
    onTimeUp?: () => void;
    /** Callback with elapsed seconds (for tracking) */
    onTick?: (elapsedSeconds: number) => void;
    /** Show remaining time instead of elapsed */
    showRemaining?: boolean;
    /** Display mode: 'full' | 'mini' | 'compact' */
    displayMode?: 'full' | 'mini' | 'compact';
    /** Allow expanding mini mode to full (default true) */
    expandable?: boolean;
}

// Circular progress ring for mini mode
function CircularProgress({
    progress,
    size = 48,
    strokeWidth = 4,
    color = 'violet'
}: {
    progress: number;
    size?: number;
    strokeWidth?: number;
    color?: 'violet' | 'amber' | 'red';
}) {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (progress / 100) * circumference;

    const colorClasses = {
        violet: 'stroke-violet-500',
        amber: 'stroke-amber-500',
        red: 'stroke-red-500',
    };

    return (
        <svg width={size} height={size} className="-rotate-90">
            {/* Background circle */}
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                strokeWidth={strokeWidth}
                fill="none"
                className="stroke-zinc-700/50"
            />
            {/* Progress circle */}
            <motion.circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                strokeWidth={strokeWidth}
                fill="none"
                strokeLinecap="round"
                className={colorClasses[color]}
                style={{
                    strokeDasharray: circumference,
                    strokeDashoffset: offset,
                }}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: offset }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
            />
        </svg>
    );
}

export function SessionTimer({
    bookedDuration,
    startTime,
    onTimeUp,
    onTick,
    showRemaining = true,
    displayMode = 'mini',
    expandable = true,
}: SessionTimerProps) {
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [isWarning, setIsWarning] = useState(false);
    const [isOvertime, setIsOvertime] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);

    const bookedSeconds = bookedDuration * 60;
    const remainingSeconds = Math.max(0, bookedSeconds - elapsedSeconds);
    const warningThreshold = 5 * 60; // 5 minutes warning

    // Calculate progress percentage
    const progressPercent = Math.min(100, (elapsedSeconds / bookedSeconds) * 100);

    // Timer tick
    useEffect(() => {
        if (!startTime) return;

        const interval = setInterval(() => {
            const now = new Date();
            const elapsed = Math.floor((now.getTime() - startTime.getTime()) / 1000);
            setElapsedSeconds(elapsed);
            onTick?.(elapsed);

            // Check warning threshold
            const remaining = bookedSeconds - elapsed;
            if (remaining <= warningThreshold && remaining > 0) {
                setIsWarning(true);
            }

            // Check overtime
            if (remaining <= 0) {
                setIsOvertime(true);
                onTimeUp?.();
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [startTime, bookedSeconds, onTimeUp, onTick, warningThreshold]);

    const formatTime = useCallback((seconds: number) => {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;

        if (hrs > 0) {
            return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }, []);

    const getStatusColor = () => {
        if (isOvertime) return 'red';
        if (isWarning) return 'amber';
        return 'violet';
    };

    if (!startTime) {
        return (
            <div className={cn(
                "flex items-center gap-2 text-zinc-400",
                displayMode === 'compact' ? "text-sm" : "text-base"
            )}>
                <Timer className={displayMode === 'compact' ? "h-4 w-4" : "h-5 w-5"} />
                <span>Waiting to start...</span>
            </div>
        );
    }

    // Compact mode - just the basics
    if (displayMode === 'compact') {
        return (
            <div className={cn(
                "inline-flex items-center gap-1.5 font-mono text-xs px-2.5 py-1.5 rounded-full backdrop-blur-md",
                isOvertime && "bg-red-500/20 text-red-400 border border-red-500/30",
                isWarning && !isOvertime && "bg-amber-500/20 text-amber-400 border border-amber-500/30",
                !isWarning && !isOvertime && "bg-zinc-900/80 text-white border border-zinc-700/50"
            )}>
                <Clock className="h-3 w-3" />
                <span className="font-semibold">{formatTime(showRemaining ? remainingSeconds : elapsedSeconds)}</span>
                {isWarning && !isOvertime && (
                    <AlertTriangle className="h-3 w-3 animate-pulse" />
                )}
            </div>
        );
    }

    // Mini mode - beautiful circular progress with time, expandable
    if (displayMode === 'mini' && !isExpanded) {
        return (
            <motion.button
                onClick={() => expandable && setIsExpanded(true)}
                className={cn(
                    "relative flex items-center gap-3 px-4 py-3 rounded-2xl backdrop-blur-md border transition-all cursor-pointer hover:scale-105",
                    isOvertime && "bg-red-500/20 border-red-500/40 hover:bg-red-500/30",
                    isWarning && !isOvertime && "bg-amber-500/20 border-amber-500/40 hover:bg-amber-500/30",
                    !isWarning && !isOvertime && "bg-zinc-900/90 border-zinc-700/50 hover:bg-zinc-800/90"
                )}
                whileHover={{ scale: expandable ? 1.02 : 1 }}
                whileTap={{ scale: expandable ? 0.98 : 1 }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
            >
                {/* Circular Progress Ring */}
                <div className="relative">
                    <CircularProgress
                        progress={progressPercent}
                        size={48}
                        strokeWidth={4}
                        color={getStatusColor()}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Clock className={cn(
                            "h-4 w-4",
                            isOvertime ? "text-red-400" : isWarning ? "text-amber-400" : "text-violet-400"
                        )} />
                    </div>
                </div>

                {/* Time and Status */}
                <div className="flex flex-col items-start">
                    <span className={cn(
                        "text-lg font-bold font-mono tracking-tight",
                        isOvertime ? "text-red-400" : isWarning ? "text-amber-400" : "text-white"
                    )}>
                        {formatTime(showRemaining ? remainingSeconds : elapsedSeconds)}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <span className={cn(
                            "text-[10px] font-medium uppercase tracking-wider",
                            isOvertime ? "text-red-300" : isWarning ? "text-amber-300" : "text-zinc-400"
                        )}>
                            {isOvertime ? 'Overtime' : isWarning ? 'Ending Soon' : showRemaining ? 'Remaining' : 'Elapsed'}
                        </span>
                        {isWarning && !isOvertime && (
                            <AlertTriangle className="h-3 w-3 text-amber-400 animate-pulse" />
                        )}
                    </div>
                </div>

                {/* Expand indicator */}
                {expandable && (
                    <ChevronDown className="h-4 w-4 text-zinc-500 ml-1" />
                )}

                {/* Warning pulse animation */}
                {isWarning && !isOvertime && (
                    <motion.div
                        className="absolute inset-0 rounded-2xl border-2 border-amber-500"
                        animate={{ opacity: [0.5, 0, 0.5] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                    />
                )}
            </motion.button>
        );
    }

    // Full/Expanded mode - rich display with all details
    return (
        <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
        >
            {/* Main Timer Display */}
            <motion.div
                className={cn(
                    "rounded-2xl p-4 backdrop-blur-md border transition-all duration-300",
                    isOvertime && "bg-red-500/20 border-red-500/50",
                    isWarning && !isOvertime && "bg-amber-500/20 border-amber-500/50",
                    !isWarning && !isOvertime && "bg-zinc-900/80 border-zinc-700/50"
                )}
                animate={isWarning ? { scale: [1, 1.02, 1] } : {}}
                transition={{ repeat: isWarning ? Infinity : 0, duration: 1 }}
            >
                {/* Header with collapse button */}
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2 text-zinc-400 text-sm">
                        <Clock className="h-4 w-4" />
                        <span>Session Time</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className={cn(
                            "px-2 py-0.5 rounded-full text-xs font-medium",
                            isOvertime && "bg-red-500/30 text-red-300",
                            isWarning && !isOvertime && "bg-amber-500/30 text-amber-300",
                            !isWarning && !isOvertime && "bg-green-500/30 text-green-300"
                        )}>
                            {isOvertime ? 'OVERTIME' : isWarning ? 'ENDING SOON' : 'IN PROGRESS'}
                        </div>
                        {expandable && isExpanded && (
                            <button
                                onClick={() => setIsExpanded(false)}
                                className="p-1 hover:bg-zinc-700/50 rounded-full transition-colors"
                            >
                                <ChevronUp className="h-4 w-4 text-zinc-400" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Time Display */}
                <div className="flex items-end justify-between">
                    <div>
                        <div className={cn(
                            "text-3xl font-bold font-mono tracking-tight",
                            isOvertime && "text-red-400",
                            isWarning && !isOvertime && "text-amber-400",
                            !isWarning && !isOvertime && "text-white"
                        )}>
                            {showRemaining ? formatTime(remainingSeconds) : formatTime(elapsedSeconds)}
                        </div>
                        <div className="text-xs text-zinc-500 mt-1">
                            {showRemaining ? 'remaining' : 'elapsed'} / {bookedDuration} min booked
                        </div>
                    </div>

                    {/* Toggle Button */}
                    <button
                        onClick={() => {/* Could toggle showRemaining */ }}
                        className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
                    >
                        {showRemaining ? 'Show elapsed' : 'Show remaining'}
                    </button>
                </div>

                {/* Progress Bar */}
                <div className="mt-4 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div
                        className={cn(
                            "h-full rounded-full",
                            isOvertime && "bg-red-500",
                            isWarning && !isOvertime && "bg-amber-500",
                            !isWarning && !isOvertime && "bg-gradient-to-r from-violet-500 to-fuchsia-500"
                        )}
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(progressPercent, 100)}%` }}
                        transition={{ duration: 0.5 }}
                    />
                </div>
            </motion.div>

            {/* Warning Overlay */}
            <AnimatePresence>
                {isWarning && !isOvertime && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute -top-2 left-1/2 -translate-x-1/2 px-3 py-1 bg-amber-500 text-black text-xs font-bold rounded-full flex items-center gap-1"
                    >
                        <AlertTriangle className="h-3 w-3" />
                        5 minutes left!
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}


// Hook for session tracking
export function useSessionTracking(consultationId: string) {
    const [sessionData, setSessionData] = useState({
        startTime: null as Date | null,
        endTime: null as Date | null,
        totalSeconds: 0,
        isActive: false,
    });

    const startSession = useCallback(() => {
        const now = new Date();
        setSessionData(prev => ({
            ...prev,
            startTime: now,
            isActive: true,
        }));
        // TODO: Update Firestore with actualStartTime
        console.log('[Session] Started at:', now);
    }, []);

    const endSession = useCallback(() => {
        const now = new Date();
        setSessionData(prev => {
            const duration = prev.startTime
                ? Math.floor((now.getTime() - prev.startTime.getTime()) / 1000)
                : 0;
            return {
                ...prev,
                endTime: now,
                totalSeconds: duration,
                isActive: false,
            };
        });
        // TODO: Update Firestore with actualEndTime and actualDuration
        console.log('[Session] Ended at:', now);
    }, []);

    const updateElapsed = useCallback((seconds: number) => {
        setSessionData(prev => ({
            ...prev,
            totalSeconds: seconds,
        }));
    }, []);

    return {
        ...sessionData,
        startSession,
        endSession,
        updateElapsed,
    };
}
