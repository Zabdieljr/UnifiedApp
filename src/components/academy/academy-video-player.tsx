'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, SkipForward, SkipBack, CheckCircle, Rewind, FastForward, PictureInPicture2, Clock, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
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
    onProgress?: (progress: number) => void;
    onNextLesson?: () => void;
    onPreviousLesson?: () => void;
    hasNextLesson?: boolean;
    hasPreviousLesson?: boolean;
    autoAdvanceDelay?: number;
    lessonNumber?: number;
    totalLessons?: number;
    estimatedDuration?: number; // in seconds, for YouTube time-based completion
}

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function AcademyVideoPlayer({
    url,
    title,
    poster,
    onComplete,
    onProgress,
    onNextLesson,
    onPreviousLesson,
    hasNextLesson = false,
    hasPreviousLesson = false,
    autoAdvanceDelay = 5,
    lessonNumber,
    totalLessons,
    estimatedDuration = 600 // default 10 minutes
}: AcademyVideoPlayerProps) {
    const t = useTranslations('academy.player');
    const tc = useTranslations('common');
    const videoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const progressBarRef = useRef<HTMLDivElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [buffered, setBuffered] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [volume, setVolume] = useState(1);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [showControls, setShowControls] = useState(true);
    const [playbackSpeed, setPlaybackSpeed] = useState(1);
    const [hasMarkedComplete, setHasMarkedComplete] = useState(false);
    const [showAutoAdvance, setShowAutoAdvance] = useState(false);
    const [autoAdvanceCountdown, setAutoAdvanceCountdown] = useState(autoAdvanceDelay);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showSeekPreview, setShowSeekPreview] = useState(false);
    const [seekPreviewTime, setSeekPreviewTime] = useState(0);
    const [showTapFeedback, setShowTapFeedback] = useState<'left' | 'right' | null>(null);
    const [showXpPopup, setShowXpPopup] = useState(false);
    const [youtubeWatchTime, setYoutubeWatchTime] = useState(0);
    const [youtubeCompleted, setYoutubeCompleted] = useState(false);
    const controlsTimeoutRef = useRef<NodeJS.Timeout>(undefined);
    const autoAdvanceRef = useRef<NodeJS.Timeout>(undefined);
    const youtubeTimerRef = useRef<NodeJS.Timeout>(null);
    const doubleTapRef = useRef<NodeJS.Timeout>(null);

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
            const newTime = Math.max(0, Math.min(videoRef.current.currentTime + seconds, videoRef.current.duration));
            videoRef.current.currentTime = newTime;
            setShowTapFeedback(seconds > 0 ? 'right' : 'left');
            setTimeout(() => setShowTapFeedback(null), 500);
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
                case 'KeyN':
                    if (hasNextLesson) onNextLesson?.();
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [togglePlay, seek, adjustVolume, togglePictureInPicture, hasNextLesson, onNextLesson]);

    // Fullscreen change listener
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            const current = videoRef.current.currentTime;
            const total = videoRef.current.duration;
            const progressPercent = (current / total) * 100;
            setProgress(progressPercent);
            setCurrentTime(current);

            // Update buffered
            if (videoRef.current.buffered.length > 0) {
                const bufferedEnd = videoRef.current.buffered.end(videoRef.current.buffered.length - 1);
                setBuffered((bufferedEnd / total) * 100);
            }

            // Auto-mark complete at 90%
            if (progressPercent >= 90 && !hasMarkedComplete && onComplete) {
                setHasMarkedComplete(true);
                setShowXpPopup(true);
                setTimeout(() => setShowXpPopup(false), 2500);
                onComplete();
            }

            // Report progress
            if (onProgress) {
                onProgress(progressPercent);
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
        }, 3000);
    };

    const handleProgressHover = (e: React.MouseEvent<HTMLDivElement>) => {
        if (progressBarRef.current && duration) {
            const rect = progressBarRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const percent = x / rect.width;
            setSeekPreviewTime(percent * duration);
            setShowSeekPreview(true);
        }
    };

    const handleDoubleTap = (side: 'left' | 'right') => {
        seek(side === 'right' ? 10 : -10);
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

    // YouTube watch time tracker - starts when component mounts for YouTube videos
    useEffect(() => {
        if (isYouTube && !youtubeCompleted) {
            youtubeTimerRef.current = setInterval(() => {
                setYoutubeWatchTime(prev => {
                    const newTime = prev + 1;
                    // Report progress based on estimated duration
                    const progressPercent = Math.min((newTime / estimatedDuration) * 100, 100);
                    if (onProgress) {
                        onProgress(progressPercent);
                    }
                    // Auto-complete after watching 80% of estimated duration
                    if (newTime >= estimatedDuration * 0.8 && !youtubeCompleted) {
                        setYoutubeCompleted(true);
                        setHasMarkedComplete(true);
                        setShowXpPopup(true);
                        setTimeout(() => setShowXpPopup(false), 2500);
                        if (onComplete) onComplete();
                    }
                    return newTime;
                });
            }, 1000);

            return () => {
                if (youtubeTimerRef.current) {
                    clearInterval(youtubeTimerRef.current);
                }
            };
        }
    }, [isYouTube, estimatedDuration, onComplete, onProgress, youtubeCompleted]);

    if (isYouTube) {
        const getYouTubeId = (url: string) => {
            // Handle various YouTube URL formats
            const patterns = [
                /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
                /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
                /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
                /(?:youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
            ];
            for (const pattern of patterns) {
                const match = url.match(pattern);
                if (match) return match[1];
            }
            return '';
        };

        const youtubeProgress = Math.min((youtubeWatchTime / estimatedDuration) * 100, 100);

        return (
            <TooltipProvider>
                <div className="relative aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl border border-white/10 group">
                    <iframe
                        width="100%"
                        height="100%"
                        src={`https://www.youtube.com/embed/${getYouTubeId(url)}?enablejsapi=1&rel=0&modestbranding=1&autoplay=1`}
                        title={title}
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="absolute inset-0 w-full h-full"
                    ></iframe>

                    {/* XP Popup */}
                    <AnimatePresence>
                        {showXpPopup && (
                            <motion.div
                                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -20 }}
                                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50"
                            >
                                <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-3">
                                    <Zap className="w-8 h-8" />
                                    <div>
                                        <p className="text-2xl font-bold">{t('xp')}</p>
                                        <p className="text-sm opacity-80">{t('lessonComplete')}</p>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Lesson counter */}
                    {lessonNumber && totalLessons && (
                        <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-full text-white text-sm font-medium z-10">
                            Lesson {lessonNumber} of {totalLessons}
                        </div>
                    )}

                    {/* Completion badge */}
                    <AnimatePresence>
                        {hasMarkedComplete && !showXpPopup && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.5 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="absolute top-4 right-4 bg-green-500/20 backdrop-blur-sm px-4 py-2 rounded-full flex items-center gap-2 border border-green-500/30 z-10"
                            >
                                <CheckCircle className="w-5 h-5 text-green-500" />
                                <span className="text-sm text-green-500 font-medium">{t('completed')}</span>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Watch Progress Bar */}
                    <div className="absolute bottom-0 left-0 right-0 z-10">
                        <div className="h-1 bg-white/20">
                            <motion.div
                                className="h-full bg-gradient-to-r from-primary to-purple-500"
                                initial={{ width: '0%' }}
                                animate={{ width: `${youtubeProgress}%` }}
                                transition={{ duration: 0.5 }}
                            />
                        </div>
                        <div className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-sm px-2 py-1 rounded text-xs text-white">
                            {Math.round(youtubeProgress)}% watched
                        </div>
                    </div>
                </div>
            </TooltipProvider>
        );
    }

    return (
        <TooltipProvider>
            <div
                ref={containerRef}
                className={cn(
                    "relative aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl group",
                    isFullscreen ? "rounded-none" : "border border-white/10"
                )}
                onMouseMove={handleMouseMove}
                onMouseLeave={() => { isPlaying && setShowControls(false); setShowSeekPreview(false); }}
                tabIndex={0}
            >
                <video
                    ref={videoRef}
                    src={url}
                    className="w-full h-full object-contain bg-black"
                    poster={poster}
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                    onClick={togglePlay}
                    onEnded={() => hasNextLesson && setShowAutoAdvance(true)}
                />

                {/* Double-tap seek zones */}
                <div className="absolute inset-0 flex pointer-events-none">
                    <div
                        className="w-1/3 h-full pointer-events-auto cursor-pointer"
                        onDoubleClick={() => handleDoubleTap('left')}
                    />
                    <div className="w-1/3 h-full" />
                    <div
                        className="w-1/3 h-full pointer-events-auto cursor-pointer"
                        onDoubleClick={() => handleDoubleTap('right')}
                    />
                </div>

                {/* Seek feedback */}
                <AnimatePresence>
                    {showTapFeedback && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            className={cn(
                                "absolute top-1/2 -translate-y-1/2 flex items-center gap-2 text-white bg-black/50 px-4 py-2 rounded-full backdrop-blur-sm",
                                showTapFeedback === 'left' ? 'left-8' : 'right-8'
                            )}
                        >
                            {showTapFeedback === 'left' ? <Rewind className="w-5 h-5" /> : <FastForward className="w-5 h-5" />}
                            <span className="font-medium">10s</span>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* XP Popup */}
                <AnimatePresence>
                    {showXpPopup && (
                        <motion.div
                            initial={{ opacity: 0, y: 20, scale: 0.8 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50"
                        >
                            <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-3">
                                <Zap className="w-8 h-8" />
                                <div>
                                    <p className="text-2xl font-bold">{t('xp')}</p>
                                    <p className="text-sm opacity-80">{t('lessonComplete')}</p>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Lesson counter badge */}
                {lessonNumber && totalLessons && (
                    <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-full text-white text-sm font-medium">
                        Lesson {lessonNumber} of {totalLessons}
                    </div>
                )}

                {/* Completion indicator */}
                <AnimatePresence>
                    {hasMarkedComplete && !showXpPopup && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="absolute top-4 right-4 bg-green-500/20 backdrop-blur-sm px-4 py-2 rounded-full flex items-center gap-2 border border-green-500/30"
                        >
                            <CheckCircle className="w-5 h-5 text-green-500" />
                            <span className="text-sm text-green-500 font-medium">{t('completed')}</span>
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
                            className="absolute inset-0 bg-gradient-to-t from-black via-black/90 to-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-6"
                        >
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: "spring", stiffness: 300 }}
                            >
                                <CheckCircle className="w-16 h-16 text-green-500" />
                            </motion.div>
                            <h3 className="text-2xl font-bold text-white">{t('lessonComplete')}</h3>
                            <p className="text-white/70">{t('nextStarting')}</p>
                            <div className="relative w-24 h-24">
                                <svg className="w-full h-full -rotate-90">
                                    <circle cx="48" cy="48" r="42" stroke="white" strokeWidth="4" fill="transparent" opacity="0.2" />
                                    <motion.circle
                                        cx="48" cy="48" r="42"
                                        stroke="url(#gradient)"
                                        strokeWidth="4"
                                        fill="transparent"
                                        strokeDasharray={264}
                                        initial={{ strokeDashoffset: 0 }}
                                        animate={{ strokeDashoffset: 264 }}
                                        transition={{ duration: autoAdvanceDelay, ease: "linear" }}
                                    />
                                    <defs>
                                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                            <stop offset="0%" stopColor="#8b5cf6" />
                                            <stop offset="100%" stopColor="#d946ef" />
                                        </linearGradient>
                                    </defs>
                                </svg>
                                <span className="absolute inset-0 flex items-center justify-center text-3xl font-bold text-white">
                                    {autoAdvanceCountdown}
                                </span>
                            </div>
                            <div className="flex gap-4">
                                <Button variant="outline" onClick={cancelAutoAdvance} className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                                    {tc('cancel')}
                                </Button>
                                <Button onClick={onNextLesson} className="bg-gradient-to-r from-primary to-purple-600">
                                    <SkipForward className="w-4 h-4 mr-2" />
                                    {t('playNow')}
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
                            className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer"
                            onClick={togglePlay}
                        >
                            <motion.div
                                className="w-24 h-24 rounded-full bg-gradient-to-br from-primary/80 to-purple-600/80 backdrop-blur-md flex items-center justify-center shadow-2xl"
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.95 }}
                            >
                                <Play className="w-10 h-10 text-white fill-white ml-1" />
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Custom Controls */}
                <AnimatePresence>
                    {showControls && !showAutoAdvance && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/80 to-transparent px-4 md:px-6 pb-4 pt-20"
                        >
                            <div className="space-y-3">
                                {/* Progress bar */}
                                <div
                                    ref={progressBarRef}
                                    className="relative group/progress cursor-pointer"
                                    onMouseMove={handleProgressHover}
                                    onMouseLeave={() => setShowSeekPreview(false)}
                                >
                                    {/* Seek preview */}
                                    {showSeekPreview && (
                                        <div
                                            className="absolute -top-8 bg-black/90 text-white text-xs px-2 py-1 rounded pointer-events-none transform -translate-x-1/2"
                                            style={{ left: `${(seekPreviewTime / duration) * 100}%` }}
                                        >
                                            {formatTime(seekPreviewTime)}
                                        </div>
                                    )}

                                    <div className="h-1.5 bg-white/20 rounded-full overflow-hidden group-hover/progress:h-2 transition-all">
                                        {/* Buffered */}
                                        <div className="absolute h-full bg-white/30 rounded-full" style={{ width: `${buffered}%` }} />
                                        {/* Progress */}
                                        <div
                                            className="absolute h-full bg-gradient-to-r from-primary to-purple-500 rounded-full transition-all"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>

                                    <Slider
                                        value={[progress]}
                                        max={100}
                                        step={0.1}
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                        onValueChange={(val) => {
                                            if (videoRef.current) {
                                                videoRef.current.currentTime = (val[0] / 100) * duration;
                                            }
                                        }}
                                    />
                                </div>

                                <div className="flex items-center justify-between text-white">
                                    <div className="flex items-center gap-2 md:gap-4">
                                        {/* Previous */}
                                        {hasPreviousLesson && (
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <button onClick={onPreviousLesson} className="hover:text-primary transition-colors p-1">
                                                        <SkipBack className="w-5 h-5" />
                                                    </button>
                                                </TooltipTrigger>
                                                <TooltipContent>{t('prev')}</TooltipContent>
                                            </Tooltip>
                                        )}

                                        {/* Play/Pause */}
                                        <button onClick={togglePlay} className="hover:text-primary transition-colors p-1">
                                            {isPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7 fill-current" />}
                                        </button>

                                        {/* Next */}
                                        {hasNextLesson && (
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <button onClick={onNextLesson} className="hover:text-primary transition-colors p-1">
                                                        <SkipForward className="w-5 h-5" />
                                                    </button>
                                                </TooltipTrigger>
                                                <TooltipContent>{t('next')}</TooltipContent>
                                            </Tooltip>
                                        )}

                                        {/* Volume */}
                                        <div className="flex items-center gap-2 group/vol">
                                            <button onClick={() => setIsMuted(!isMuted)} className="p-1">
                                                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                                            </button>
                                            <div className="w-0 group-hover/vol:w-16 transition-all overflow-hidden">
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

                                        {/* Time */}
                                        <span className="text-sm font-medium opacity-80 font-mono hidden sm:block">
                                            {formatTime(currentTime)} / {formatTime(duration)}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 md:gap-3">
                                        {/* Playback Speed */}
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <button className="text-sm font-medium hover:text-primary transition-colors px-2 py-1 rounded bg-white/10 hidden sm:block">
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

                                        {/* PiP */}
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <button onClick={togglePictureInPicture} className="hover:text-primary transition-colors p-1 hidden md:block">
                                                    <PictureInPicture2 className="w-5 h-5" />
                                                </button>
                                            </TooltipTrigger>
                                            <TooltipContent>{t('pip')}</TooltipContent>
                                        </Tooltip>

                                        {/* Fullscreen */}
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <button onClick={toggleFullscreen} className="hover:text-primary transition-colors p-1">
                                                    {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                                                </button>
                                            </TooltipTrigger>
                                            <TooltipContent>{t('fullscreen')}</TooltipContent>
                                        </Tooltip>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Keyboard shortcuts hint */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 backdrop-blur-sm text-xs text-white/70 px-3 py-1.5 rounded-full hidden lg:block">
                    Space: Play • ←/→: 10s • M: Mute • F: Fullscreen • N: Next
                </div>
            </div>
        </TooltipProvider>
    );
}
