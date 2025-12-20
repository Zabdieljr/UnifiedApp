'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { X, Maximize2, Minimize2, Play, Pause, Volume2, VolumeX } from 'lucide-react';

interface MiniPlayerProps {
    url: string;
    title: string;
    isOpen: boolean;
    onClose: () => void;
    onExpand: () => void;
}

export function MiniPlayer({ url, title, isOpen, onClose, onExpand }: MiniPlayerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(true);
    const [isMuted, setIsMuted] = useState(false);
    const [position, setPosition] = useState({ x: 20, y: 20 });
    const dragControls = useDragControls();

    useEffect(() => {
        if (videoRef.current && isOpen) {
            if (isPlaying) {
                videoRef.current.play();
            } else {
                videoRef.current.pause();
            }
        }
    }, [isPlaying, isOpen]);

    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.muted = isMuted;
        }
    }, [isMuted]);

    const isYouTube = url.includes('youtube.com') || url.includes('youtu.be');

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, scale: 0.8, y: 100 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8, y: 100 }}
                drag
                dragControls={dragControls}
                dragMomentum={false}
                dragElastic={0.1}
                dragConstraints={{
                    left: 0,
                    right: typeof window !== 'undefined' ? window.innerWidth - 320 : 0,
                    top: 0,
                    bottom: typeof window !== 'undefined' ? window.innerHeight - 200 : 0,
                }}
                className="fixed bottom-6 right-6 w-80 z-50 rounded-xl overflow-hidden shadow-2xl border border-border/50 bg-card"
            >
                {/* Video Container */}
                <div className="relative aspect-video bg-black">
                    {isYouTube ? (
                        <iframe
                            src={url.replace('watch?v=', 'embed/') + '?autoplay=1&mute=' + (isMuted ? 1 : 0)}
                            title={title}
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="absolute inset-0 w-full h-full"
                        />
                    ) : (
                        <video
                            ref={videoRef}
                            src={url}
                            className="w-full h-full object-cover"
                            autoPlay
                            loop
                        />
                    )}

                    {/* Controls Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/50 opacity-0 hover:opacity-100 transition-opacity">
                        {/* Top Controls */}
                        <div className="absolute top-2 right-2 flex gap-1">
                            <button
                                onClick={onExpand}
                                className="p-1.5 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
                            >
                                <Maximize2 className="w-3 h-3 text-white" />
                            </button>
                            <button
                                onClick={onClose}
                                className="p-1.5 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
                            >
                                <X className="w-3 h-3 text-white" />
                            </button>
                        </div>

                        {/* Bottom Controls */}
                        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                            <div className="flex gap-1">
                                {!isYouTube && (
                                    <button
                                        onClick={() => setIsPlaying(!isPlaying)}
                                        className="p-1.5 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
                                    >
                                        {isPlaying ? (
                                            <Pause className="w-3 h-3 text-white" />
                                        ) : (
                                            <Play className="w-3 h-3 text-white" />
                                        )}
                                    </button>
                                )}
                                <button
                                    onClick={() => setIsMuted(!isMuted)}
                                    className="p-1.5 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
                                >
                                    {isMuted ? (
                                        <VolumeX className="w-3 h-3 text-white" />
                                    ) : (
                                        <Volume2 className="w-3 h-3 text-white" />
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Title Bar */}
                <div
                    className="px-3 py-2 bg-card cursor-move"
                    onPointerDown={(e) => dragControls.start(e)}
                >
                    <p className="text-xs font-medium truncate">{title}</p>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}

// Theater Mode Context/Hook
import { createContext, useContext } from 'react';

interface TheaterModeContextType {
    isTheaterMode: boolean;
    toggleTheaterMode: () => void;
    miniPlayer: {
        isOpen: boolean;
        url: string;
        title: string;
    };
    openMiniPlayer: (url: string, title: string) => void;
    closeMiniPlayer: () => void;
}

const TheaterModeContext = createContext<TheaterModeContextType | null>(null);

export function TheaterModeProvider({ children }: { children: React.ReactNode }) {
    const [isTheaterMode, setIsTheaterMode] = useState(false);
    const [miniPlayer, setMiniPlayer] = useState({ isOpen: false, url: '', title: '' });

    const toggleTheaterMode = () => setIsTheaterMode(prev => !prev);

    const openMiniPlayer = (url: string, title: string) => {
        setMiniPlayer({ isOpen: true, url, title });
    };

    const closeMiniPlayer = () => {
        setMiniPlayer({ isOpen: false, url: '', title: '' });
    };

    return (
        <TheaterModeContext.Provider value={{
            isTheaterMode,
            toggleTheaterMode,
            miniPlayer,
            openMiniPlayer,
            closeMiniPlayer,
        }}>
            {children}
            <MiniPlayer
                url={miniPlayer.url}
                title={miniPlayer.title}
                isOpen={miniPlayer.isOpen}
                onClose={closeMiniPlayer}
                onExpand={() => {
                    closeMiniPlayer();
                    // Navigate back to full player - can be customized
                }}
            />
        </TheaterModeContext.Provider>
    );
}

export function useTheaterMode() {
    const context = useContext(TheaterModeContext);
    if (!context) {
        throw new Error('useTheaterMode must be used within TheaterModeProvider');
    }
    return context;
}
