'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Heart, Square, VideoOff } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type StreamLayout = 'auto' | 'vertical' | 'horizontal';

/**
 * Width / height of the picture frame. The frame always takes the camera's real shape, so the
 * picture is never cropped or zoomed (phone cameras often send a wide picture even when held
 * upright; cropping that to 9:16 kept only a third of it). The layout only decides the shape
 * shown before the video arrives, and which shape the camera is asked for.
 */
export function layoutRatio(layout: StreamLayout | undefined, videoRatio: number | null): number {
    if (videoRatio) return videoRatio;
    if (layout === 'vertical') return 3 / 4;
    return 16 / 9;
}

/**
 * Camera request for a stream layout: upright or wide, in the camera's native shapes (no
 * cropping, so the full field of view). 'auto' follows how the device is held.
 */
export function streamCameraConstraints(layout: StreamLayout): MediaTrackConstraints {
    const upright = layout === 'vertical' || (layout === 'auto' && window.innerHeight > window.innerWidth);
    return upright
        ? { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } }
        : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } };
}

interface FloatingHeart {
    id: number;
    x: number; // % from the left
    y: number; // % from the top where it starts
    big: boolean;
}

let heartId = 0;
const MAX_HEARTS = 40;

/**
 * The big picture of a Live Stream: the host's camera (their own preview for the host).
 * - The frame follows the stream layout (vertical like TikTok, horizontal, or the camera's shape)
 *   and always fits the screen: tall streams fill a phone's height, wide ones its width.
 * - Tap anywhere to send hearts; hearts from everyone float up (driven by the shared count).
 * Audio is played by useRoomMedia, so the video element is always muted.
 */
export function StreamStage({
    stream,
    isSelf,
    hostName,
    hostPhotoURL,
    viewerCount,
    layout = 'auto',
    reactionsCount = 0,
    onLike,
    onEnd,
}: {
    stream: MediaStream | null;
    isSelf: boolean;
    hostName: string;
    hostPhotoURL?: string;
    viewerCount: number;
    layout?: StreamLayout;
    /** Shared reaction count (from the room); increases from others show as hearts */
    reactionsCount?: number;
    /** Called once per tap; the page batches them to the server */
    onLike?: () => void;
    /** Host only: end the stream */
    onEnd?: () => void;
}) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [videoRatio, setVideoRatio] = useState<number | null>(null);
    const [hearts, setHearts] = useState<FloatingHeart[]>([]);
    // Our own taps not yet seen in the shared count (so we don't show them twice)
    const ownPendingRef = useRef(0);
    const lastCountRef = useRef(reactionsCount);

    useEffect(() => {
        const el = videoRef.current;
        if (el && el.srcObject !== stream) {
            el.srcObject = stream;
            if (stream) el.play().catch(() => {});
        }
    }, [stream]);

    // Follow the camera's real shape (rotating a phone changes it mid-stream)
    useEffect(() => {
        const el = videoRef.current;
        if (!el) return;
        const update = () => {
            if (el.videoWidth && el.videoHeight) setVideoRatio(el.videoWidth / el.videoHeight);
        };
        el.addEventListener('loadedmetadata', update);
        el.addEventListener('resize', update);
        return () => {
            el.removeEventListener('loadedmetadata', update);
            el.removeEventListener('resize', update);
        };
    }, []);

    const addHearts = useCallback((items: Omit<FloatingHeart, 'id'>[]) => {
        if (items.length === 0) return;
        setHearts(prev => [...prev, ...items.map(h => ({ ...h, id: ++heartId }))].slice(-MAX_HEARTS));
    }, []);

    // Hearts from other people: the shared count went up by more than our own taps
    useEffect(() => {
        const delta = reactionsCount - lastCountRef.current;
        lastCountRef.current = reactionsCount;
        if (delta <= 0) return;
        const mine = Math.min(delta, ownPendingRef.current);
        ownPendingRef.current -= mine;
        const others = Math.min(delta - mine, 12);
        addHearts(Array.from({ length: others }, () => ({ x: 70 + Math.random() * 22, y: 88, big: false })));
    }, [reactionsCount, addHearts]);

    const handleTap = (e: PointerEvent<HTMLDivElement>) => {
        if (!onLike) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        ownPendingRef.current += 1;
        addHearts([{ x, y, big: true }, { x: 70 + Math.random() * 22, y: 88, big: false }]);
        onLike();
        navigator.vibrate?.(6);
    };

    const ratio = layoutRatio(layout, videoRatio);

    return (
        <div
            data-testid="stream-stage"
            data-has-video={stream ? 'true' : 'false'}
            data-orientation={ratio < 1 ? 'vertical' : 'horizontal'}
            onPointerDown={handleTap}
            className={cn(
                'relative mx-auto mb-6 max-w-full touch-manipulation select-none overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 shadow-lg',
                onLike && 'cursor-pointer'
            )}
            // Fit the screen: as wide as possible, but short enough to leave room for the header
            // and the controls bar (tall streams fill a phone's height, wide ones its width)
            style={{ aspectRatio: String(ratio), width: `min(100%, calc(min(72dvh, 100dvh - 16rem) * ${ratio}))` }}
        >
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={cn('pointer-events-none h-full w-full object-cover', isSelf && '-scale-x-100', !stream && 'invisible')}
            />
            {!stream && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-white/70">
                    <Avatar className="h-20 w-20 ring-4 ring-white/10">
                        <AvatarImage src={hostPhotoURL} />
                        <AvatarFallback className="bg-primary/30 text-2xl text-white">{hostName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <p className="flex items-center gap-2 text-sm">
                        <VideoOff className="h-4 w-4 shrink-0" />
                        {isSelf ? 'Your camera is off. Turn it on with the camera button below.' : `${hostName}'s camera is off. You can still listen.`}
                    </p>
                </div>
            )}

            {/* Floating hearts */}
            <div className="pointer-events-none absolute inset-0">
                <AnimatePresence>
                    {hearts.map(h => (
                        <motion.div
                            key={h.id}
                            initial={{ opacity: 0, scale: h.big ? 0.4 : 0.6, x: '-50%', y: '-50%' }}
                            animate={{ opacity: [0, 1, 1, 0], scale: h.big ? [0.4, 1.3, 1.1, 1] : [0.6, 1, 1, 0.9], y: ['-50%', '-50%', h.big ? '-160%' : '-900%'] }}
                            transition={{ duration: h.big ? 0.9 : 2.2, ease: 'easeOut' }}
                            onAnimationComplete={() => setHearts(prev => prev.filter(x => x.id !== h.id))}
                            className="absolute"
                            style={{ left: `${h.x}%`, top: `${h.y}%` }}
                        >
                            <Heart className={cn('fill-rose-500 text-rose-500 drop-shadow-lg', h.big ? 'h-16 w-16' : 'h-7 w-7')} />
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            <div className={cn('pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2', onEnd && 'max-w-[calc(100%-9rem)]')}>
                <span className="flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                    LIVE
                </span>
                <span className="flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white" data-testid="stream-viewers">
                    <Eye className="h-3.5 w-3.5" />
                    {viewerCount} watching
                </span>
                <span className="flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white" data-testid="stream-likes">
                    <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                    {reactionsCount}
                </span>
            </div>
            {onLike && (
                <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/40 px-3 py-1 text-[11px] text-white/80">
                    Tap to send hearts
                </p>
            )}
            {onEnd && (
                <Button
                    size="sm"
                    variant="destructive"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={onEnd}
                    className="absolute right-3 top-3 gap-1.5 rounded-full shadow-lg"
                    data-testid="end-stream"
                >
                    <Square className="h-3.5 w-3.5 fill-current" /> End stream
                </Button>
            )}
        </div>
    );
}
