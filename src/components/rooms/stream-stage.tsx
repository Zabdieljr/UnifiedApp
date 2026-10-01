'use client';

import { useEffect, useRef } from 'react';
import { Eye, VideoOff } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

/**
 * The big picture of a Live Stream: the host's camera (their own preview for the host).
 * Audio is played by useRoomMedia, so the video element is always muted.
 */
export function StreamStage({
    stream,
    isSelf,
    hostName,
    hostPhotoURL,
    viewerCount,
}: {
    stream: MediaStream | null;
    isSelf: boolean;
    hostName: string;
    hostPhotoURL?: string;
    viewerCount: number;
}) {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        const el = videoRef.current;
        if (el && el.srcObject !== stream) {
            el.srcObject = stream;
            if (stream) el.play().catch(() => {});
        }
    }, [stream]);

    return (
        <div
            data-testid="stream-stage"
            data-has-video={stream ? 'true' : 'false'}
            className="relative mb-6 aspect-video w-full overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 shadow-lg"
        >
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={cn('h-full w-full object-cover', isSelf && '-scale-x-100', !stream && 'invisible')}
            />
            {!stream && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-white/70">
                    <Avatar className="h-20 w-20 ring-4 ring-white/10">
                        <AvatarImage src={hostPhotoURL} />
                        <AvatarFallback className="bg-primary/30 text-2xl text-white">{hostName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <p className="flex items-center gap-2 text-sm">
                        <VideoOff className="h-4 w-4" />
                        {isSelf ? 'Your camera is off. Turn it on with the camera button below.' : `${hostName}'s camera is off. You can still listen.`}
                    </p>
                </div>
            )}
            <div className="absolute left-3 top-3 flex items-center gap-2">
                <span className="flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                    LIVE
                </span>
                <span className="flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white" data-testid="stream-viewers">
                    <Eye className="h-3.5 w-3.5" />
                    {viewerCount} watching
                </span>
            </div>
        </div>
    );
}
