'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Play, Pause, Volume2, VolumeX, Maximize, SkipForward, CheckCircle, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface AcademyVideoPlayerProps {
    url: string;
    title: string;
    poster?: string;
    onComplete?: () => void;
    onNextLesson?: () => void;
    hasNextLesson?: boolean;
    autoAdvanceDelay?: number; // seconds before auto-advancing
}

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function AcademyVideoPlayer({
    url,
    title,
    poster,
    onComplete,
    onNextLesson,
    hasNextLesson = false,
    autoAdvanceDelay = 5
}: AcademyVideoPlayerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [volume, setVolume] = useState(1);
    const [duration, setDuration] = useState(0);
    const [showControls, setShowControls] = useState(true);
    const [playbackSpeed, setPlaybackSpeed] = useState(1);
    const [hasMarkedComplete, setHasMarkedComplete] = useState(false);
    const [showAutoAdvance, setShowAutoAdvance] = useState(false);
    const [autoAdvanceCountdown, setAutoAdvanceCountdown] = useState(autoAdvanceDelay);
    const controlsTimeoutRef = useRef<NodeJS.Timeout>(undefined);
    const autoAdvanceRef = useRef<NodeJS.Timeout>(undefined);

    const togglePlay = useCallback(() => {
        if (videoRef.current) {
            if (isPlaying) {
                videoRef.current.pause();
            } else {
                videoRef.current.play();
            }
            setIsPlaying(!isPlaying);
        }
    }, [isPlaying]);

    const seek = useCallback((seconds: number) => {
        if (videoRef.current) {
            videoRef.current.currentTime = Math.max(0, Math.min(
                videoRef.current.currentTime + seconds,
                videoRef.current.duration
            ));
        }
    }, []);

    const adjustVolume = useCallback((delta: number) => {
        if (videoRef.current) {
            const newVolume = Math.max(0, Math.min(1, volume + delta));
            setVolume(newVolume);
            videoRef.current.volume = newVolume;
            setIsMuted(newVolume === 0);
        }
    }, [volume]);

    const togglePictureInPicture = useCallback(async () => {
        if (!videoRef.current) return;

        try {
            if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
            } else {
                await videoRef.current.requestPictureInPicture();
            }
        } catch (error) {
            console.error('PiP not supported:', error);
        }
    }, []);

    // Keyboard controls
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Only handle if not typing in an input
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    togglePlay();
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    seek(-10);
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    seek(10);
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    adjustVolume(0.1);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    adjustVolume(-0.1);
                    break;
                case 'KeyF':
                    e.preventDefault();
                    toggleFullscreen();
                    break;
                case 'KeyM':
                    e.preventDefault();
                    setIsMuted(m => !m);
                    break;
                case 'KeyP':
                    e.preventDefault();
                    togglePictureInPicture();
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [togglePlay, seek, adjustVolume, togglePictureInPicture]);

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            const current = videoRef.current.currentTime;
            const total = videoRef.current.duration;
            const progressPercent = (current / total) * 100;
            setProgress(progressPercent);

            // Auto-mark complete at 90%
            if (progressPercent >= 90 && !hasMarkedComplete && onComplete) {
                setHasMarkedComplete(true);
                onComplete();
            }

            // Show auto-advance when video ends
            if (current >= total && hasNextLesson && onNextLesson) {
                setShowAutoAdvance(true);
            }
        }
    };

    // Auto-advance countdown
    useEffect(() => {
        if (showAutoAdvance && hasNextLesson) {
            autoAdvanceRef.current = setInterval(() => {
                setAutoAdvanceCountdown(c => {
                    if (c <= 1) {
                        clearInterval(autoAdvanceRef.current);
                        onNextLesson?.();
                        return 0;
                    }
                    return c - 1;
                });
            }, 1000);

            return () => clearInterval(autoAdvanceRef.current);
        }
    }, [showAutoAdvance, hasNextLesson, onNextLesson]);

    const cancelAutoAdvance = () => {
        clearInterval(autoAdvanceRef.current);
        setShowAutoAdvance(false);
        setAutoAdvanceCountdown(autoAdvanceDelay);
    };

    const toggleFullscreen = () => {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            containerRef.current?.requestFullscreen();
        }
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const handleMouseMove = () => {
        setShowControls(true);
        clearTimeout(controlsTimeoutRef.current);
        controlsTimeoutRef.current = setTimeout(() => {
            if (isPlaying) setShowControls(false);
        }, 2500);
    };

    // Apply playback speed
    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.playbackRate = playbackSpeed;
        }
    }, [playbackSpeed]);

    // Apply mute/volume
    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.muted = isMuted;
            videoRef.current.volume = volume;
        }
    }, [isMuted, volume]);

    // YouTube check
    const isYouTube = url.includes('youtube.com') || url.includes('youtu.be');

    if (isYouTube) {
        return (
            <div className="relative aspect-video rounded-xl overflow-hidden bg-black shadow-2xl border border-white/10 group">
                <iframe
                    width="100%"
                    height="100%"
                    src={url.replace('watch?v=', 'embed/') + '?enablejsapi=1'}
                    title={title}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 w-full h-full"
                ></iframe>
            </div>
        );
    }

    return (
        <div
            ref={containerRef}
            className="relative aspect-video rounded-xl overflow-hidden bg-black shadow-2xl border border-white/10 group"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => isPlaying && setShowControls(false)}
            tabIndex={0}
        >
            <video
                ref={videoRef}
                src={url}
                className="w-full h-full object-cover"
                poster={poster}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                onClick={togglePlay}
                onEnded={() => hasNextLesson && setShowAutoAdvance(true)}
            />

            {/* Completion indicator */}
            <AnimatePresence>
                {hasMarkedComplete && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute top-4 right-4 bg-green-500/20 backdrop-blur-sm px-3 py-1.5 rounded-full flex items-center gap-2 border border-green-500/30"
                    >
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        <span className="text-sm text-green-500 font-medium">Completed</span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Auto-advance overlay */}
            <AnimatePresence>
                {showAutoAdvance && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4"
                    >
                        <h3 className="text-xl font-bold text-white">Up Next</h3>
                        <div className="relative w-20 h-20">
                            <svg className="w-full h-full -rotate-90">
                                <circle
                                    cx="40"
                                    cy="40"
                                    r="36"
                                    stroke="white"
                                    strokeWidth="4"
                                    fill="transparent"
                                    opacity="0.2"
                                />
                                <motion.circle
                                    cx="40"
                                    cy="40"
                                    r="36"
                                    stroke="white"
                                    strokeWidth="4"
                                    fill="transparent"
                                    strokeDasharray={226}
                                    initial={{ strokeDashoffset: 0 }}
                                    animate={{ strokeDashoffset: 226 }}
                                    transition={{ duration: autoAdvanceDelay, ease: "linear" }}
                                />
                            </svg>
                            <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-white">
                                {autoAdvanceCountdown}
                            </span>
                        </div>
                        <div className="flex gap-3">
                            <Button variant="outline" onClick={cancelAutoAdvance}>
                                Cancel
                            </Button>
                            <Button onClick={onNextLesson}>
                                <SkipForward className="w-4 h-4 mr-2" />
                                Play Now
                            </Button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Overlay Play Button (Big) */}
            <AnimatePresence>
                {!isPlaying && !showAutoAdvance && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.2 }}
                        className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm cursor-pointer"
                        onClick={togglePlay}
                    >
                        <div className="w-20 h-20 rounded-full bg-white/10 border border-white/20 flex items-center justify-center backdrop-blur-md shadow-2xl hover:scale-110 transition-transform duration-300">
                            <Play className="w-8 h-8 text-white fill-current ml-1" />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Custom Controls */}
            <AnimatePresence>
                {showControls && !showAutoAdvance && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-6 pb-6 pt-12"
                    >
                        <div className="space-y-4">
                            <Slider
                                value={[progress]}
                                max={100}
                                step={0.1}
                                className="cursor-pointer"
                                onValueChange={(val) => {
                                    if (videoRef.current) {
                                        videoRef.current.currentTime = (val[0] / 100) * duration;
                                    }
                                }}
                            />

                            <div className="flex items-center justify-between text-white">
                                <div className="flex items-center gap-4">
                                    <button onClick={togglePlay} className="hover:text-primary transition-colors">
                                        {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 fill-current" />}
                                    </button>

                                    {hasNextLesson && (
                                        <button onClick={onNextLesson} className="hover:text-primary transition-colors">
                                            <SkipForward className="w-5 h-5" />
                                        </button>
                                    )}

                                    <div className="flex items-center gap-2 group/vol">
                                        <button onClick={() => setIsMuted(!isMuted)}>
                                            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                                        </button>
                                        <div className="w-20 opacity-0 group-hover/vol:opacity-100 transition-opacity">
                                            <Slider
                                                value={[isMuted ? 0 : volume * 100]}
                                                max={100}
                                                step={1}
                                                onValueChange={(val) => {
                                                    setVolume(val[0] / 100);
                                                    setIsMuted(val[0] === 0);
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <span className="text-sm font-medium opacity-80 font-mono">
                                        {formatTime(videoRef.current?.currentTime || 0)} / {formatTime(duration)}
                                    </span>
                                </div>

                                <div className="flex items-center gap-3">
                                    {/* Playback Speed */}
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <button className="text-sm font-medium hover:text-primary transition-colors px-2 py-1 rounded bg-white/10">
                                                {playbackSpeed}x
                                            </button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            {PLAYBACK_SPEEDS.map(speed => (
                                                <DropdownMenuItem
                                                    key={speed}
                                                    onClick={() => setPlaybackSpeed(speed)}
                                                    className={cn(speed === playbackSpeed && "bg-primary/20")}
                                                >
                                                    {speed}x
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>

                                    <h3 className="text-sm font-medium mr-4 hidden md:block opacity-70">{title}</h3>

                                    <button onClick={toggleFullscreen}>
                                        <Maximize className="w-5 h-5 hover:scale-110 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Keyboard shortcuts hint */}
            <div className="absolute top-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity text-xs text-white/50">
                Space: Play/Pause • ←/→: Seek • ↑/↓: Volume • F: Fullscreen • M: Mute
            </div>
        </div>
    );
}
