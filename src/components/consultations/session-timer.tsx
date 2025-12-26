'use client';

import { useState, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Clock, AlertTriangle, Timer } from 'lucide-react';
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
    /** Compact mode for smaller displays */
    compact?: boolean;
}

export function SessionTimer({
    bookedDuration,
    startTime,
    onTimeUp,
    onTick,
    showRemaining = true,
    compact = false,
}: SessionTimerProps) {
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [isWarning, setIsWarning] = useState(false);
    const [isOvertime, setIsOvertime] = useState(false);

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

    if (!startTime) {
        return (
            <div className={cn(
                "flex items-center gap-2 text-zinc-400",
                compact ? "text-sm" : "text-base"
            )}>
                <Timer className={compact ? "h-4 w-4" : "h-5 w-5"} />
                <span>Waiting to start...</span>
            </div>
        );
    }

    if (compact) {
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

    return (
        <div className="relative">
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
                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2 text-zinc-400 text-sm">
                        <Clock className="h-4 w-4" />
                        <span>Session Time</span>
                    </div>
                    <div className={cn(
                        "px-2 py-0.5 rounded-full text-xs font-medium",
                        isOvertime && "bg-red-500/30 text-red-300",
                        isWarning && !isOvertime && "bg-amber-500/30 text-amber-300",
                        !isWarning && !isOvertime && "bg-green-500/30 text-green-300"
                    )}>
                        {isOvertime ? 'OVERTIME' : isWarning ? 'ENDING SOON' : 'IN PROGRESS'}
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
        </div>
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
