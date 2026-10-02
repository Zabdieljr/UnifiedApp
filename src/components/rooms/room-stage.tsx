'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Document, Page, pdfjs } from 'react-pdf';
import { RoomStage as RoomStageType } from '@/types/rooms';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ChevronLeft,
    ChevronRight,
    Loader2,
    FileText,
    X,
    MonitorUp,
    Presentation,
} from 'lucide-react';

// Same worker setup as the academy viewer: bundle & serve from same origin
// (avoids CDN/CSP failures).
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
).toString();

interface RoomStageProps {
    stage: RoomStageType;
    /** True when the current user owns the stage (or is host/moderator) */
    canControl: boolean;
    /** The live screen-share MediaStream to render (kind === 'screen') */
    screenStream?: MediaStream | null;
    onPageChange: (page: number) => void;
    onStopSharing: () => void;
}

export function RoomStage({ stage, canControl, screenStream, onPageChange, onStopSharing }: RoomStageProps) {
    const t = useTranslations('room.tools');
    const videoRef = useRef<HTMLVideoElement>(null);

    // Attach the screen MediaStream to the <video> element
    useEffect(() => {
        const el = videoRef.current;
        if (el && el.srcObject !== (screenStream ?? null)) {
            el.srcObject = screenStream ?? null;
            if (screenStream) el.play().catch(() => {});
        }
    }, [screenStream]);
    const containerRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState<number>(0);
    const [numPages, setNumPages] = useState<number>(0);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const page = Math.max(1, stage.pdfPage || 1);

    // Track container width so the PDF fits responsively
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const update = () => setWidth(el.clientWidth);
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const onLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
        setNumPages(numPages);
        setIsLoading(false);
        setError(null);
    }, []);

    const onLoadError = useCallback((err: Error) => {
        console.error('[RoomStage] PDF load error:', err);
        setError(t('docLoadFailed'));
        setIsLoading(false);
    }, [t]);

    const goPrev = () => canControl && onPageChange(Math.max(1, page - 1));
    const goNext = () => canControl && onPageChange(numPages ? Math.min(numPages, page + 1) : page + 1);

    // ── Screen share ─────────────────────────────────────────
    if (stage.kind === 'screen') {
        return (
            <div className="mb-8 rounded-2xl border bg-black overflow-hidden">
                <StageHeader
                    icon={<MonitorUp className="h-4 w-4" />}
                    label={t('sharingScreen', { name: stage.ownerName })}
                    canControl={canControl}
                    onStop={onStopSharing}
                    dark
                />
                <div className="relative aspect-video bg-black">
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="absolute inset-0 h-full w-full object-contain"
                    />
                    {!screenStream && (
                        <div className="absolute inset-0 flex items-center justify-center text-white/60">
                            <div className="text-center">
                                <MonitorUp className="h-10 w-10 mx-auto mb-2 opacity-40" />
                                <p className="text-sm">{t('waitingScreen')}</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (stage.kind !== 'pdf' || !stage.pdfUrl) return null;

    // Proxy the Storage URL to sidestep CORS with react-pdf
    const proxyUrl = `/api/library/pdf-proxy?url=${encodeURIComponent(stage.pdfUrl)}`;

    return (
        <div className="mb-8 rounded-2xl border bg-neutral-950 overflow-hidden">
            <StageHeader
                icon={<FileText className="h-4 w-4" />}
                label={stage.pdfName || t('sharedDoc')}
                sublabel={t('presentedBy', { name: stage.ownerName })}
                canControl={canControl}
                onStop={onStopSharing}
                dark
            />

            <div ref={containerRef} className="relative flex items-center justify-center bg-neutral-950 min-h-[300px] max-h-[70vh] overflow-auto py-4">
                {isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2 className="h-7 w-7 animate-spin text-white/50" />
                    </div>
                )}
                {error && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <p className="text-red-400 text-sm">{error}</p>
                    </div>
                )}

                <Document
                    file={proxyUrl}
                    onLoadSuccess={onLoadSuccess}
                    onLoadError={onLoadError}
                    loading=""
                    className="flex justify-center"
                >
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={page}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                        >
                            <Page
                                pageNumber={page}
                                width={width ? Math.min(width - 24, 900) : undefined}
                                renderTextLayer={false}
                                renderAnnotationLayer={false}
                                className="shadow-2xl"
                            />
                        </motion.div>
                    </AnimatePresence>
                </Document>
            </div>

            {/* Page bar */}
            <div className="flex items-center justify-center gap-3 py-2.5 bg-black/60 border-t border-white/10">
                {canControl ? (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={goPrev}
                        disabled={page <= 1}
                        className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-30"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                ) : null}

                <span className="text-sm text-white/80 tabular-nums">
                    {numPages ? t('pageOf', { page, total: numPages }) : t('page', { page })}
                </span>

                {canControl ? (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={goNext}
                        disabled={!!numPages && page >= numPages}
                        className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-30"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                ) : (
                    <Badge variant="secondary" className="text-xs gap-1">
                        <Presentation className="h-3 w-3" /> Following presenter
                    </Badge>
                )}
            </div>
        </div>
    );
}

function StageHeader({
    icon,
    label,
    sublabel,
    canControl,
    onStop,
    dark = false,
}: {
    icon: React.ReactNode;
    label: string;
    sublabel?: string;
    canControl: boolean;
    onStop: () => void;
    dark?: boolean;
}) {
    const t = useTranslations('room.tools');
    return (
        <div
            className={cn(
                'flex items-center justify-between gap-2 px-4 py-2.5 border-b',
                dark ? 'bg-black/60 border-white/10 text-white' : 'border-border',
            )}
        >
            <div className="flex items-center gap-2 min-w-0">
                <span className={cn('shrink-0', dark ? 'text-white/70' : 'text-muted-foreground')}>{icon}</span>
                <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{label}</p>
                    {sublabel && (
                        <p className={cn('text-xs truncate', dark ? 'text-white/50' : 'text-muted-foreground')}>
                            {sublabel}
                        </p>
                    )}
                </div>
            </div>
            {canControl && (
                <Button
                    variant={dark ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={onStop}
                    className="h-7 gap-1 text-xs shrink-0"
                >
                    <X className="h-3.5 w-3.5" /> {t('stopSharing')}
                </Button>
            )}
        </div>
    );
}
