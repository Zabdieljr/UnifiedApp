'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Volume2, VolumeX, Maximize2, Minimize2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface VideoPlayerProps {
    src: string;
    poster?: string;
    title?: string;
    autoPlay?: boolean;
    muted?: boolean;
    loop?: boolean;
    /** Extra classes for the root wrapper */
    className?: string;
    /** Accent color for progress bar (hex) */
    accent?: string;
}

function formatTime(s: number) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
}

export function VideoPlayer({
    src,
    poster,
    title,
    autoPlay = false,
    muted = false,
    loop = false,
    className,
    accent = '#f59e0b',
}: VideoPlayerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const progressRef = useRef<HTMLDivElement>(null);
    const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const [playing, setPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(muted);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [showControls, setShowControls] = useState(true);
    const [volume, setVolume] = useState(muted ? 0 : 1);

    const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

    // Auto-hide controls
    const resetHideTimer = useCallback(() => {
        setShowControls(true);
        clearTimeout(hideTimer.current);
        if (playing) {
            hideTimer.current = setTimeout(() => setShowControls(false), 2500);
        }
    }, [playing]);

    useEffect(() => () => clearTimeout(hideTimer.current), []);
    useEffect(() => { if (playing) resetHideTimer(); else setShowControls(true); }, [playing, resetHideTimer]);

    const togglePlay = useCallback(() => {
        const v = videoRef.current;
        if (!v) return;
        if (v.paused) { v.play(); setPlaying(true); }
        else { v.pause(); setPlaying(false); }
    }, []);

    const toggleMute = useCallback(() => {
        const v = videoRef.current;
        if (!v) return;
        const newMuted = !isMuted;
        v.muted = newMuted;
        setIsMuted(newMuted);
        setVolume(newMuted ? 0 : 1);
    }, [isMuted]);

    const toggleFullscreen = useCallback(() => {
        const el = videoRef.current?.parentElement;
        if (!el) return;
        if (!document.fullscreenElement) {
            el.requestFullscreen?.();
            setIsFullscreen(true);
        } else {
            document.exitFullscreen?.();
            setIsFullscreen(false);
        }
    }, []);

    const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
        const bar = progressRef.current;
        const v = videoRef.current;
        if (!bar || !v) return;
        const rect = bar.getBoundingClientRect();
        const pct = (e.clientX - rect.left) / rect.width;
        v.currentTime = pct * duration;
    };

    return (
        <div
            className={cn(
                'group relative w-full overflow-hidden rounded-2xl bg-black',
                'aspect-video',
                className
            )}
            onMouseMove={resetHideTimer}
            onClick={togglePlay}
        >
            {/* Video element */}
            <video
                ref={videoRef}
                src={src}
                poster={poster}
                autoPlay={autoPlay}
                muted={isMuted}
                loop={loop}
                playsInline
                className="w-full h-full object-cover"
                onTimeUpdate={() => setCurrentTime(videoRef.current?.currentTime ?? 0)}
                onDurationChange={() => setDuration(videoRef.current?.duration ?? 0)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                onWaiting={() => setIsLoading(true)}
                onCanPlay={() => setIsLoading(false)}
                onLoadedData={() => setIsLoading(false)}
            />

            {/* Loading spinner */}
            <AnimatePresence>
                {isLoading && (
                    <motion.div
                        className="absolute inset-0 flex items-center justify-center bg-black/40"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        <Loader2 className="h-8 w-8 animate-spin text-white/60" />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Big play button (center, when paused) */}
            <AnimatePresence>
                {!playing && !isLoading && (
                    <motion.div
                        className="absolute inset-0 flex items-center justify-center pointer-events-none"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.15 }}
                    >
                        <div className="h-16 w-16 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center border border-white/20">
                            <Play className="h-7 w-7 text-white ml-0.5" fill="white" />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Controls overlay */}
            <AnimatePresence>
                {showControls && (
                    <motion.div
                        className="absolute inset-x-0 bottom-0 pointer-events-auto"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        transition={{ duration: 0.15 }}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Gradient fade */}
                        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />

                        <div className="relative px-4 pb-3 pt-8 space-y-2">
                            {/* Title */}
                            {title && (
                                <p className="text-xs text-white/70 font-medium truncate">{title}</p>
                            )}

                            {/* Progress bar */}
                            <div
                                ref={progressRef}
                                className="h-1 rounded-full bg-white/20 cursor-pointer"
                                onClick={handleProgressClick}
                            >
                                <div
                                    className="h-full rounded-full transition-all duration-100"
                                    style={{ width: `${progress}%`, background: accent }}
                                />
                            </div>

                            {/* Buttons row */}
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={togglePlay}
                                    className="text-white/80 hover:text-white transition-colors"
                                >
                                    {playing
                                        ? <Pause className="h-4 w-4" fill="currentColor" />
                                        : <Play  className="h-4 w-4 ml-0.5" fill="currentColor" />
                                    }
                                </button>

                                <button onClick={toggleMute} className="text-white/60 hover:text-white transition-colors">
                                    {isMuted
                                        ? <VolumeX className="h-3.5 w-3.5" />
                                        : <Volume2  className="h-3.5 w-3.5" />
                                    }
                                </button>

                                <span className="text-[10px] text-white/40 tabular-nums">
                                    {formatTime(currentTime)} / {formatTime(duration)}
                                </span>

                                <div className="ml-auto">
                                    <button onClick={toggleFullscreen} className="text-white/60 hover:text-white transition-colors">
                                        {isFullscreen
                                            ? <Minimize2 className="h-3.5 w-3.5" />
                                            : <Maximize2 className="h-3.5 w-3.5" />
                                        }
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
