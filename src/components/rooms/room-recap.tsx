'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
    LiveRoom,
    RoomRecommendation,
    RoomPoll,
    RoomFile,
} from '@/types/rooms';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import {
    ChevronLeft,
    Clock,
    Users,
    ShoppingBag,
    LinkIcon,
    ExternalLink,
    ClipboardList,
    BarChart3,
    Radio,
    FileText,
    MessageSquare,
} from 'lucide-react';

interface RecapMessage {
    id: string;
    displayName: string;
    photoURL?: string;
    content: string;
}

interface RoomRecapProps {
    room: LiveRoom;
    recommendations: RoomRecommendation[];
    polls: RoomPoll[];
    files: RoomFile[];
    messages: RecapMessage[];
    onOpenRecommendation: (rec: RoomRecommendation) => void;
    onOpenFile: (file: RoomFile) => void;
}

function endedDuration(startedAt?: Date, endedAt?: Date): string {
    if (!startedAt || !endedAt) return '—';
    const secs = Math.max(0, Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000));
    if (secs < 60) return `${secs}s`;
    if (secs < 3600) return `${Math.floor(secs / 60)}m`;
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    return `${h}h ${m}m`;
}

function RecapCard({ rec, onOpen }: { rec: RoomRecommendation; onOpen: (r: RoomRecommendation) => void }) {
    const isProduct = rec.kind === 'product';
    return (
        <div className="rounded-xl border p-3 flex gap-3 bg-background">
            <div className="h-14 w-14 rounded-lg bg-muted overflow-hidden shrink-0 flex items-center justify-center">
                {rec.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={rec.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                ) : isProduct ? (
                    <ShoppingBag className="h-6 w-6 text-muted-foreground" />
                ) : (
                    <LinkIcon className="h-6 w-6 text-muted-foreground" />
                )}
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium leading-snug line-clamp-2">{rec.title}</p>
                    {isProduct && typeof rec.price === 'number' && (
                        <span className="text-sm font-semibold shrink-0">${rec.price}</span>
                    )}
                </div>
                {rec.note && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{rec.note}</p>}
                <div className="flex items-center justify-between gap-2 mt-2">
                    <span className="text-[10px] text-muted-foreground">by {rec.pinnedByName}</span>
                    <Button size="sm" variant="secondary" className="h-7 gap-1 text-xs" onClick={() => onOpen(rec)}>
                        {isProduct ? <ShoppingBag className="h-3 w-3" /> : <ExternalLink className="h-3 w-3" />}
                        {isProduct ? 'View' : 'Open'}
                    </Button>
                </div>
            </div>
        </div>
    );
}

export function RoomRecap({ room, recommendations, polls, files, messages, onOpenRecommendation, onOpenFile }: RoomRecapProps) {
    const t = useTranslations('room.recap');
    const tb = useTranslations('room.board');
    const tr = useTranslations('room.recs');
    const closedPolls = polls;

    return (
        <div className="max-w-3xl mx-auto py-8 px-4">
            {/* Header */}
            <div className="flex items-start gap-3 mb-6">
                <Link href={room.format === 'stream' ? '/live' : '/rooms'}>
                    <Button variant="ghost" size="icon" className="shrink-0">
                        <ChevronLeft className="h-5 w-5" />
                    </Button>
                </Link>
                <div className="min-w-0">
                    <Badge variant="secondary" className="mb-1 gap-1">
                        <Radio className="h-3 w-3" /> {room.format === 'stream' ? t('streamEnded') : t('ended')}
                    </Badge>
                    <h1 className="text-2xl font-bold truncate">{room.title}</h1>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mt-2">
                        <span className="flex items-center gap-1.5">
                            <Avatar className="h-5 w-5">
                                <AvatarImage src={room.hostPhotoURL} />
                                <AvatarFallback className="text-[10px]">{room.hostName?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            {room.hostName}
                        </span>
                        <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" /> {endedDuration(room.startedAt, room.endedAt)}
                        </span>
                        {room.format !== 'stream' && (
                            <span className="flex items-center gap-1">
                                <Users className="h-4 w-4" /> {t('peakHeader', { count: room.peakParticipants || 0 })}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Live Stream: how it went */}
            {room.format === 'stream' && (
                <section className="mb-8" data-testid="stream-recap">
                    {room.endedReason === 'host_left' && (
                        <p className="mb-3 text-sm text-muted-foreground">{t('hostLeft')}</p>
                    )}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {[
                            { label: t('watched'), value: (room.viewerIds ?? []).filter(id => id !== room.hostId).length, hint: t('watchedHint') },
                            { label: t('peak'), value: room.peakViewers ?? 0, hint: t('peakHint') },
                            { label: t('reactions'), value: room.reactionsCount ?? 0, hint: t('reactionsHint') },
                            { label: t('chat'), value: messages.length, hint: t('messages', { count: messages.length }) },
                        ].map(stat => (
                            <div key={stat.label} className="rounded-xl border bg-card p-4 text-center">
                                <p className="text-2xl font-bold">{stat.value}</p>
                                <p className="text-sm font-medium">{stat.label}</p>
                                <p className="text-xs text-muted-foreground">{stat.hint}</p>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Recommendations */}
            <section className="mb-8">
                <div className="flex items-center gap-2 mb-3">
                    <ClipboardList className="h-5 w-5" />
                    <h2 className="text-lg font-semibold">{tb('recommendations')}</h2>
                    <Badge variant="secondary">{recommendations.length}</Badge>
                </div>
                {recommendations.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-6 text-center rounded-xl border border-dashed">
                        {t('nothingRecommended')}
                    </p>
                ) : (
                    <>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {recommendations.map(rec => (
                                <RecapCard key={rec.id} rec={rec} onOpen={onOpenRecommendation} />
                            ))}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-2">{tr('disclaimer')}</p>
                    </>
                )}
            </section>

            {/* Files shared */}
            {files.length > 0 && (
                <section className="mb-8">
                    <div className="flex items-center gap-2 mb-3">
                        <FileText className="h-5 w-5" />
                        <h2 className="text-lg font-semibold">{t('files')}</h2>
                        <Badge variant="secondary">{files.length}</Badge>
                    </div>
                    <div className="space-y-2">
                        {files.map(file => (
                            <button
                                key={file.id}
                                onClick={() => onOpenFile(file)}
                                className="w-full flex items-center gap-3 rounded-xl border p-3 text-left hover:border-primary/50 hover:bg-muted/30 transition-colors"
                            >
                                <div className="h-9 w-9 rounded-lg bg-sky-500/10 flex items-center justify-center shrink-0">
                                    <FileText className="h-4 w-4 text-sky-600" />
                                </div>
                                <span className="flex-1 min-w-0">
                                    <span className="block text-sm font-medium truncate">{file.name}</span>
                                    <span className="block text-xs text-muted-foreground">by {file.uploadedByName}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                </section>
            )}

            {/* Poll results */}
            {closedPolls.length > 0 && (
                <section>
                    <div className="flex items-center gap-2 mb-3">
                        <BarChart3 className="h-5 w-5" />
                        <h2 className="text-lg font-semibold">{t('polls')}</h2>
                        <Badge variant="secondary">{closedPolls.length}</Badge>
                    </div>
                    <div className="space-y-4">
                        {closedPolls.map(poll => {
                            const total = poll.totalVotes || 0;
                            return (
                                <div key={poll.id} className="rounded-xl border p-4">
                                    <p className="text-sm font-medium mb-2">{poll.question}</p>
                                    <div className="space-y-1.5">
                                        {poll.options.map(opt => {
                                            const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
                                            return (
                                                <div key={opt.id} className="relative rounded-lg border px-3 py-1.5 overflow-hidden">
                                                    <div className="absolute inset-y-0 left-0 bg-muted" style={{ width: `${pct}%` }} />
                                                    <div className="relative flex items-center justify-between text-sm">
                                                        <span className="truncate">{opt.text}</span>
                                                        <span className="text-xs text-muted-foreground shrink-0">{pct}%</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-2">{t('votes', { count: total })}</p>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* Conversation history */}
            {messages.length > 0 && (
                <section className="mt-8">
                    <div className="flex items-center gap-2 mb-3">
                        <MessageSquare className="h-5 w-5" />
                        <h2 className="text-lg font-semibold">{t('conversation')}</h2>
                        <Badge variant="secondary">{messages.length}</Badge>
                    </div>
                    <div className="rounded-xl border p-4 space-y-3 max-h-96 overflow-y-auto">
                        {messages.map(m => (
                            <div key={m.id} className="flex items-start gap-2">
                                <Avatar className="h-7 w-7 shrink-0">
                                    <AvatarImage src={m.photoURL} />
                                    <AvatarFallback className="text-[10px]">{m.displayName?.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <p className="text-sm leading-snug min-w-0">
                                    <span className="font-medium">{m.displayName}</span>{' '}
                                    <span className="text-muted-foreground">{m.content}</span>
                                </p>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
