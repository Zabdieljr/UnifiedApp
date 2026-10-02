'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRoomWhiteboard } from '@/hooks/use-room-whiteboard';
import {
    WhiteboardStroke,
    WhiteboardTool,
    WHITEBOARD_COLORS,
    WHITEBOARD_WIDTHS,
} from '@/types/rooms';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Pencil, Eraser, Undo2, Trash2, X, Presentation, Palette } from 'lucide-react';

interface RoomWhiteboardProps {
    roomId: string;
    userId: string;
    ownerName: string;
    /** Speakers may draw; listeners view only */
    canDraw: boolean;
    /** Owner / host / moderator may clear + stop */
    canControl: boolean;
    onStop: () => void;
}

const RTDB_WRITE_THROTTLE_MS = 60;

export function RoomWhiteboard({ roomId, userId, ownerName, canDraw, canControl, onStop }: RoomWhiteboardProps) {
    const t = useTranslations('room.tools');
    const { strokes, putStroke, removeStroke, clear } = useRoomWhiteboard(roomId);

    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [size, setSize] = useState({ w: 0, h: 0 });

    const [tool, setTool] = useState<WhiteboardTool>('pen');
    const [color, setColor] = useState(WHITEBOARD_COLORS[0]);
    const [width, setWidth] = useState(WHITEBOARD_WIDTHS[1]);

    // In-progress local stroke (rendered immediately for the drawer)
    const liveStrokeRef = useRef<WhiteboardStroke | null>(null);
    const lastWriteRef = useRef(0);
    const [, forceTick] = useState(0);
    const redraw = () => forceTick(t => (t + 1) % 1_000_000);

    // ── Keep canvas sized to its container ────────────────────
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // ── Paint whenever strokes / size / live stroke change ────
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || size.w === 0 || size.h === 0) return;

        const dpr = window.devicePixelRatio || 1;
        canvas.width = size.w * dpr;
        canvas.height = size.h * dpr;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size.w, size.h);

        const live = liveStrokeRef.current;
        const toPaint: WhiteboardStroke[] = live
            ? [...strokes.filter(s => s.id !== live.id), live]
            : strokes;

        for (const stroke of toPaint) drawStroke(ctx, stroke, size.w, size.h);
    });

    const drawStroke = (ctx: CanvasRenderingContext2D, stroke: WhiteboardStroke, w: number, h: number) => {
        const pts = stroke.points;
        if (!pts || pts.length === 0) return;
        ctx.strokeStyle = stroke.color;
        ctx.fillStyle = stroke.color;
        ctx.lineWidth = stroke.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (pts.length === 1) {
            ctx.beginPath();
            ctx.arc(pts[0].x * w, pts[0].y * h, stroke.width / 2, 0, Math.PI * 2);
            ctx.fill();
            return;
        }
        ctx.beginPath();
        ctx.moveTo(pts[0].x * w, pts[0].y * h);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x * w, pts[i].y * h);
        ctx.stroke();
    };

    // ── Pointer → normalized point ────────────────────────────
    const pointFromEvent = (e: React.PointerEvent) => {
        const rect = canvasRef.current!.getBoundingClientRect();
        return {
            x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
            y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
        };
    };

    const handlePointerDown = (e: React.PointerEvent) => {
        if (!canDraw) return;
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        const stroke: WhiteboardStroke = {
            id: `${userId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            authorId: userId,
            tool,
            color: tool === 'eraser' ? '#ffffff' : color,
            width: tool === 'eraser' ? width * 4 : width,
            points: [pointFromEvent(e)],
            createdAt: Date.now(),
        };
        liveStrokeRef.current = stroke;
        lastWriteRef.current = 0;
        putStroke(stroke);
        redraw();
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        const live = liveStrokeRef.current;
        if (!canDraw || !live) return;
        live.points.push(pointFromEvent(e));
        redraw();
        const now = Date.now();
        if (now - lastWriteRef.current > RTDB_WRITE_THROTTLE_MS) {
            lastWriteRef.current = now;
            putStroke({ ...live, points: [...live.points] });
        }
    };

    const endStroke = () => {
        const live = liveStrokeRef.current;
        if (!live) return;
        putStroke({ ...live, points: [...live.points] }); // final flush
        liveStrokeRef.current = null;
        redraw();
    };

    const handleUndo = useCallback(() => {
        // Remove the current user's most recent stroke
        const mine = strokes.filter(s => s.authorId === userId);
        if (mine.length === 0) return;
        const last = mine.reduce((a, b) => (a.createdAt >= b.createdAt ? a : b));
        removeStroke(last.id);
    }, [strokes, userId, removeStroke]);

    return (
        <div className="mb-8 rounded-2xl border overflow-hidden bg-background">
            {/* Header */}
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b">
                <div className="flex items-center gap-2 min-w-0">
                    <Palette className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{t('whiteboard')}</p>
                        <p className="text-xs text-muted-foreground truncate">{t('openedBy', { name: ownerName })}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {!canDraw && (
                        <Badge variant="secondary" className="text-xs gap-1">
                            <Presentation className="h-3 w-3" /> View only
                        </Badge>
                    )}
                    {canControl && (
                        <Button variant="outline" size="sm" onClick={onStop} className="h-7 gap-1 text-xs">
                            <X className="h-3.5 w-3.5" /> {t('stopSharing')}
                        </Button>
                    )}
                </div>
            </div>

            {/* Toolbar (drawers only) */}
            {canDraw && (
                <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b bg-muted/30">
                    <div className="flex items-center gap-1">
                        <Button
                            variant={tool === 'pen' ? 'default' : 'ghost'}
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setTool('pen')}
                        >
                            <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                            variant={tool === 'eraser' ? 'default' : 'ghost'}
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setTool('eraser')}
                        >
                            <Eraser className="h-4 w-4" />
                        </Button>
                    </div>

                    <div className="w-px h-6 bg-border" />

                    {/* Colors */}
                    <div className="flex items-center gap-1">
                        {WHITEBOARD_COLORS.map(c => (
                            <button
                                key={c}
                                type="button"
                                onClick={() => { setColor(c); setTool('pen'); }}
                                className={cn(
                                    'h-6 w-6 rounded-full border-2 transition-transform hover:scale-110',
                                    color === c && tool === 'pen' ? 'border-foreground' : 'border-transparent',
                                )}
                                style={{ backgroundColor: c }}
                                aria-label={t('color', { c })}
                            />
                        ))}
                    </div>

                    <div className="w-px h-6 bg-border" />

                    {/* Widths */}
                    <div className="flex items-center gap-1">
                        {WHITEBOARD_WIDTHS.map(wd => (
                            <button
                                key={wd}
                                type="button"
                                onClick={() => setWidth(wd)}
                                className={cn(
                                    'h-8 w-8 rounded-lg flex items-center justify-center hover:bg-muted transition-colors',
                                    width === wd && 'bg-muted ring-1 ring-border',
                                )}
                                aria-label={t('width', { w: wd })}
                            >
                                <span className="rounded-full bg-foreground" style={{ width: wd + 2, height: wd + 2 }} />
                            </button>
                        ))}
                    </div>

                    <div className="w-px h-6 bg-border" />

                    <Button variant="ghost" size="sm" className="h-8 gap-1 text-xs" onClick={handleUndo}>
                        <Undo2 className="h-4 w-4" /> {t('undo')}
                    </Button>
                    {canControl && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 gap-1 text-xs text-destructive hover:text-destructive"
                            onClick={clear}
                        >
                            <Trash2 className="h-4 w-4" /> {t('clear')}
                        </Button>
                    )}
                </div>
            )}

            {/* Canvas */}
            <div ref={containerRef} className="relative w-full aspect-[16/9] bg-white">
                <canvas
                    ref={canvasRef}
                    className={cn('absolute inset-0 h-full w-full touch-none', canDraw ? 'cursor-crosshair' : 'cursor-default')}
                    style={{ width: '100%', height: '100%' }}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endStroke}
                    onPointerLeave={endStroke}
                    onPointerCancel={endStroke}
                />
            </div>
        </div>
    );
}
