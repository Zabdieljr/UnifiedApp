'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
    AlertCircle,
    Check,
    ChevronLeft,
    Monitor,
    Smartphone,
    Sparkles,
    Loader2,
    Mic,
    MicOff,
    Play,
    Radio,
    RefreshCw,
    Users,
    Video,
    VideoOff,
    Wand2,
    Wifi,
} from 'lucide-react';
import { StreamCategory, STREAM_CATEGORIES } from '@/types/live';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { createRoomAction } from '@/app/actions/live-actions';
import { layoutRatio, type StreamLayout } from '@/components/rooms/stream-stage';
import { openStreamCamera } from '@/lib/media/stream-camera';

const LAYOUTS: { id: StreamLayout; label: string; hint: string; icon: typeof Monitor }[] = [
    { id: 'auto', label: 'Auto', hint: 'Matches how you hold your device', icon: Sparkles },
    { id: 'vertical', label: 'Vertical', hint: 'Upright, phone style', icon: Smartphone },
    { id: 'horizontal', label: 'Horizontal', hint: 'Widescreen', icon: Monitor },
];

// Streaming Studio: check the camera and mic with a real preview, then go live.
// A Live Stream is a room in "stream" format: the host broadcasts camera/mic (and can share the
// screen); viewers watch, chat and react. Peer-to-peer, so it suits small audiences (~20).

type DeviceState = 'checking' | 'ready' | 'blocked' | 'missing';

function describeMediaError(err: unknown): DeviceState {
    const name = (err as { name?: string })?.name;
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'missing';
    return 'blocked';
}

// Category selector
function CategorySelector({
    selected,
    onSelect,
}: {
    selected: StreamCategory | null;
    onSelect: (category: StreamCategory) => void;
}) {
    const tcat = useTranslations('live.categories');
    return (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {STREAM_CATEGORIES.map((cat) => (
                <motion.button
                    key={cat.id}
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelect(cat.id)}
                    className={cn(
                        'rounded-xl border-2 p-4 text-center transition-all',
                        selected === cat.id
                            ? 'border-primary bg-primary/10'
                            : 'border-muted hover:border-muted-foreground/20 hover:bg-muted/50'
                    )}
                >
                    <div className="mb-2 text-2xl">{cat.icon}</div>
                    <p className="text-sm font-medium">{tcat.has(cat.id) ? tcat(cat.id) : cat.label}</p>
                </motion.button>
            ))}
        </div>
    );
}

// One device check row with a real status
function DeviceCheck({ id, state, label, detail }: { id: string; state: DeviceState; label: string; detail?: string }) {
    const t = useTranslations('studio');
    const ok = state === 'ready';
    return (
        <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3" data-testid={`device-${id}`} data-state={state}>
            <div className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                ok ? 'bg-green-500/20 text-green-600' : state === 'checking' ? 'bg-muted text-muted-foreground' : 'bg-amber-500/20 text-amber-600'
            )}>
                {state === 'checking' ? <Loader2 className="h-4 w-4 animate-spin" /> : ok ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            </div>
            <div className="min-w-0 flex-1">
                <p className="text-sm">{label}</p>
                {detail && <p className="truncate text-xs text-muted-foreground">{detail}</p>}
            </div>
            <Badge variant={ok ? 'default' : 'secondary'} className="shrink-0 text-xs">
                {state === 'checking' ? t('checking') : ok ? t('ready') : state === 'missing' ? t('notFound') : t('blockedBadge')}
            </Badge>
        </div>
    );
}

function StudioPage() {
    const t = useTranslations('studio');
    const tl = useTranslations('studio.layouts');
    const th = useTranslations('studio.layoutHints');
    const router = useRouter();
    const { toast } = useToast();

    // Stream details
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState<StreamCategory | null>(null);
    const [layout, setLayout] = useState<StreamLayout>('auto');
    const [cameraRatio, setCameraRatio] = useState<number | null>(null);

    // Real devices
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [cameraState, setCameraState] = useState<DeviceState>('checking');
    const [micState, setMicState] = useState<DeviceState>('checking');
    const [cameraOn, setCameraOn] = useState(true);
    const [micOn, setMicOn] = useState(true);
    const [micLevel, setMicLevel] = useState(0);
    const [online, setOnline] = useState(true);
    const [isStarting, setIsStarting] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    // False after leaving the page, so devices that finish starting late are released
    const aliveRef = useRef(true);
    // Each camera request gets a number; a newer one (shape change, Try again) supersedes it
    const requestRef = useRef(0);

    const stopStream = useCallback(() => {
        streamRef.current?.getTracks().forEach(t => t.stop());
        streamRef.current = null;
    }, []);

    // Ask for the camera and mic separately so one missing device doesn't block the other
    const startDevices = useCallback(async () => {
        const request = ++requestRef.current;
        stopStream();
        setStream(null);
        setCameraState('checking');
        setMicState('checking');
        if (!navigator.mediaDevices?.getUserMedia) {
            setCameraState('missing');
            setMicState('missing');
            return;
        }
        const tracks: MediaStreamTrack[] = [];
        try {
            const cam = await openStreamCamera(layout);
            tracks.push(...cam.getVideoTracks());
            setCameraState('ready');
        } catch (err) {
            setCameraState(describeMediaError(err));
        }
        try {
            const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
            tracks.push(...mic.getAudioTracks());
            setMicState('ready');
        } catch (err) {
            setMicState(describeMediaError(err));
        }
        if (!aliveRef.current || request !== requestRef.current) {
            tracks.forEach(t => t.stop());
            return;
        }
        const combined = new MediaStream(tracks);
        streamRef.current = combined;
        setStream(combined);
    }, [stopStream, layout]);

    useEffect(() => {
        aliveRef.current = true;
        const timer = setTimeout(startDevices, 0);
        return () => {
            aliveRef.current = false;
            clearTimeout(timer);
            stopStream();
        };
    }, [startDevices, stopStream]);

    // Preview video
    useEffect(() => {
        if (videoRef.current && videoRef.current.srcObject !== stream) videoRef.current.srcObject = stream;
    }, [stream]);

    // The camera's real shape (for the Auto layout)
    useEffect(() => {
        const el = videoRef.current;
        if (!el) return;
        const update = () => { if (el.videoWidth && el.videoHeight) setCameraRatio(el.videoWidth / el.videoHeight); };
        el.addEventListener('loadedmetadata', update);
        el.addEventListener('resize', update);
        return () => {
            el.removeEventListener('loadedmetadata', update);
            el.removeEventListener('resize', update);
        };
    }, []);
    const previewRatio = layoutRatio(layout, cameraRatio);

    // Camera / mic on-off apply to the preview tracks
    useEffect(() => { stream?.getVideoTracks().forEach(t => { t.enabled = cameraOn; }); }, [stream, cameraOn]);
    useEffect(() => { stream?.getAudioTracks().forEach(t => { t.enabled = micOn; }); }, [stream, micOn]);

    // Live mic level meter (so the host can see the mic hears them)
    useEffect(() => {
        const audioTrack = stream?.getAudioTracks()[0];
        if (!audioTrack) return;
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;
        const ctx = new Ctx();
        const source = ctx.createMediaStreamSource(new MediaStream([audioTrack]));
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        let frame = 0;
        const tick = () => {
            analyser.getByteTimeDomainData(data);
            let peak = 0;
            for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
            setMicLevel(Math.min(1, peak / 64));
            frame = requestAnimationFrame(tick);
        };
        tick();
        return () => {
            cancelAnimationFrame(frame);
            source.disconnect();
            ctx.close().catch(() => {});
        };
    }, [stream]);

    // Connection
    useEffect(() => {
        const update = () => setOnline(navigator.onLine);
        update();
        window.addEventListener('online', update);
        window.addEventListener('offline', update);
        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
        };
    }, []);

    const devicesOk = cameraState === 'ready' || micState === 'ready';
    const canGoLive = !!title.trim() && !!category && devicesOk && online && !isStarting;

    const handleGoLive = async () => {
        if (!canGoLive || !category) return;
        setIsStarting(true);
        try {
            const result = await createRoomAction(await getIdTokenOrThrow(), {
                title: title.trim(),
                description: description.trim() || undefined,
                visibility: 'public',
                tags: [],
                allowRecording: false,
                format: 'stream',
                streamCategory: category,
                streamLayout: layout,
            });
            if (!result.success || !result.roomId) throw new Error(result.error || t('couldNotStart'));
            // Free the devices; the stream page turns them back on with the same choices
            aliveRef.current = false;
            stopStream();
            const cam = cameraOn && cameraState === 'ready' ? 1 : 0;
            const mic = micOn && micState === 'ready' ? 1 : 0;
            router.push(`/rooms/${result.roomId}?golive=1&cam=${cam}&mic=${mic}`);
        } catch (err) {
            toast({ variant: 'destructive', title: t('couldNotGoLive'), description: err instanceof Error ? err.message : undefined });
            setIsStarting(false);
        }
    };

    const blockedHelp = cameraState === 'blocked' || micState === 'blocked';

    return (
        <div className="min-w-0 space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center gap-4">
                <Button variant="ghost" asChild>
                    <Link href="/live">
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        {t('back')}
                    </Link>
                </Button>
                <div className="min-w-0">
                    <h1 className="flex items-center gap-2 text-2xl font-bold">
                        <Radio className="h-6 w-6 text-red-500" />
                        {t('title')}
                    </h1>
                    <p className="text-muted-foreground">{t('subtitle')}</p>
                </div>
            </div>

            <div className="grid min-w-0 gap-6 lg:grid-cols-3">
                {/* Preview + details */}
                <div className="min-w-0 space-y-4 lg:col-span-2">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg">{t('preview')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div
                                data-testid="studio-frame"
                                className="relative mx-auto max-w-full overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900"
                                style={{ aspectRatio: String(previewRatio), width: `min(100%, calc(60dvh * ${previewRatio}))` }}
                            >
                                <video
                                    ref={videoRef}
                                    autoPlay
                                    playsInline
                                    muted
                                    data-testid="studio-preview"
                                    className={cn('h-full w-full -scale-x-100 object-cover', (!cameraOn || cameraState !== 'ready') && 'invisible')}
                                />
                                {(!cameraOn || cameraState !== 'ready') && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-white/70">
                                        {cameraState === 'checking' ? <Loader2 className="mb-3 h-10 w-10 animate-spin" /> : <VideoOff className="mb-3 h-12 w-12" />}
                                        <p>
                                            {cameraState === 'checking' ? t('starting')
                                                : cameraState === 'blocked' ? t('blocked')
                                                : cameraState === 'missing' ? t('missing')
                                                : t('cameraOff')}
                                        </p>
                                    </div>
                                )}

                                {/* Mic level */}
                                {micState === 'ready' && (
                                    <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-xs text-white">
                                        {micOn ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5 text-red-400" />}
                                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/20">
                                            <div className="h-full rounded-full bg-green-400 transition-[width] duration-75" style={{ width: `${micOn ? Math.round(micLevel * 100) : 0}%` }} />
                                        </div>
                                    </div>
                                )}

                                {/* Controls */}
                                <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2">
                                    <Button
                                        size="icon"
                                        variant={micOn ? 'secondary' : 'destructive'}
                                        onClick={() => setMicOn(v => !v)}
                                        disabled={micState !== 'ready'}
                                        className="h-12 w-12 rounded-full"
                                        aria-label={micOn ? t('mute') : t('unmute')}
                                    >
                                        {micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                                    </Button>
                                    <Button
                                        size="icon"
                                        variant={cameraOn ? 'secondary' : 'destructive'}
                                        onClick={() => setCameraOn(v => !v)}
                                        disabled={cameraState !== 'ready'}
                                        className="h-12 w-12 rounded-full"
                                        aria-label={cameraOn ? t('cameraOffBtn') : t('cameraOnBtn')}
                                    >
                                        {cameraOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                                    </Button>
                                </div>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground">
                                {t('frameNote')}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-lg">
                                <Wand2 className="h-5 w-5 text-violet-500" />
                                {t('details')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="title">{t('streamTitle')}</Label>
                                <Input
                                    id="title"
                                    placeholder={t('titlePlaceholder')}
                                    value={title}
                                    maxLength={120}
                                    onChange={(e) => setTitle(e.target.value)}
                                    className="text-lg"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">{t('description')}</Label>
                                <Textarea
                                    id="description"
                                    placeholder={t('descriptionPlaceholder')}
                                    value={description}
                                    maxLength={500}
                                    onChange={(e) => setDescription(e.target.value)}
                                    rows={3}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>{t('category')}</Label>
                                <CategorySelector selected={category} onSelect={setCategory} />
                            </div>
                            <div className="space-y-2">
                                <Label>{t('shape')}</Label>
                                <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label={t('shape')}>
                                    {LAYOUTS.map(l => (
                                        <button
                                            key={l.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={layout === l.id}
                                            onClick={() => setLayout(l.id)}
                                            className={cn(
                                                'rounded-xl border-2 p-3 text-center transition-all',
                                                layout === l.id ? 'border-primary bg-primary/10' : 'border-muted hover:bg-muted/50'
                                            )}
                                        >
                                            <l.icon className="mx-auto mb-1.5 h-5 w-5" />
                                            <p className="text-sm font-medium">{tl(l.id)}</p>
                                            <p className="text-[11px] leading-tight text-muted-foreground">{th(l.id)}</p>
                                        </button>
                                    ))}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {t('shapeNote')}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Sidebar */}
                <div className="min-w-0 space-y-4">
                    <Card>
                        <CardContent className="p-6">
                            <Button
                                onClick={handleGoLive}
                                disabled={!canGoLive}
                                className="h-14 w-full gap-2 bg-gradient-to-r from-red-500 to-rose-600 text-lg hover:from-red-600 hover:to-rose-700"
                            >
                                {isStarting ? (
                                    <><Loader2 className="h-5 w-5 animate-spin" /> {t('goingLive')}</>
                                ) : (
                                    <><Play className="h-5 w-5" /> {t('goLive')}</>
                                )}
                            </Button>
                            {!canGoLive && !isStarting && (
                                <p className="mt-3 text-center text-sm text-muted-foreground">
                                    {!devicesOk ? t('allowDevices')
                                        : !online ? t('offline')
                                        : t('addTitle')}
                                </p>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">{t('deviceCheck')}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <DeviceCheck id="camera" state={cameraState} label={t('camera')} detail={stream?.getVideoTracks()[0]?.label} />
                            <DeviceCheck id="microphone" state={micState} label={t('microphone')} detail={stream?.getAudioTracks()[0]?.label} />
                            <DeviceCheck id="connection" state={online ? 'ready' : 'blocked'} label={t('connection')} detail={online ? t('online') : t('offlineShort')} />
                            {blockedHelp && (
                                <p className="pt-1 text-xs text-muted-foreground">
                                    {t('blockedHelp')}
                                </p>
                            )}
                            {cameraState !== 'checking' && (cameraState !== 'ready' || micState !== 'ready') && (
                                <Button variant="outline" size="sm" className="w-full gap-2" onClick={startDevices}>
                                    <RefreshCw className="h-4 w-4" /> {t('tryAgain')}
                                </Button>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="flex items-center gap-2 text-sm font-medium">
                                <Users className="h-4 w-4" />
                                {t('howItWorks')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm text-muted-foreground">
                            <p>{t.rich('how1', { b: chunks => <span className="font-medium text-foreground">{chunks}</span> })}</p>
                            <p>{t('how2')}</p>
                            <p className="flex items-start gap-1.5"><Wifi className="mt-0.5 h-4 w-4 shrink-0" /> {t('how3')}</p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

export default function BroadcasterStudioPage() {
    return (
        <RoleBasedGuard feature="LiveStreaming">
            <StudioPage />
        </RoleBasedGuard>
    );
}
