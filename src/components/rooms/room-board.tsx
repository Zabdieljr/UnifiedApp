'use client';

import { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import {
    RoomStage,
    RoomRecommendation,
    RoomPoll,
    RoomFile,
} from '@/types/rooms';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
    ClipboardList,
    BarChart3,
    MessageSquare,
    FileText,
    Presentation,
    MonitorUp,
    Palette,
    ShoppingBag,
    LinkIcon,
    ChevronRight,
    Plus,
    Radio,
    Trash2,
    Paintbrush,
} from 'lucide-react';

interface BoardMessage {
    id: string;
    displayName: string;
    photoURL?: string;
    content: string;
}

interface RoomBoardProps {
    roomTitle: string;
    stage?: RoomStage;
    recommendations: RoomRecommendation[];
    polls: RoomPoll[];
    files: RoomFile[];
    messages: BoardMessage[];
    canManage: boolean;
    accentColor?: string;
    logoUrl?: string;
    onBrandClick?: () => void;
    onOpenRecommendations: () => void;
    onAddRecommendation: () => void;
    onOpenPolls: () => void;
    onOpenChat: () => void;
    onOpenRecommendationItem: (rec: RoomRecommendation) => void;
    onOpenFile: (file: RoomFile) => void;
    onPresentFile: (file: RoomFile) => void;
    onDeleteFile: (file: RoomFile) => void;
}

// A single elegant module card with one accent color.
function Module({
    icon,
    title,
    accent,
    count,
    action,
    onClick,
    children,
    delay = 0,
}: {
    icon: ReactNode;
    title: string;
    accent: string;      // tailwind chip classes, e.g. 'bg-amber-500/15 text-amber-600'
    count?: number;
    action?: ReactNode;
    onClick?: () => void;
    children: ReactNode;
    delay?: number;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, duration: 0.25 }}
            className="rounded-2xl border bg-background/80 backdrop-blur-sm overflow-hidden"
        >
            <button
                type="button"
                onClick={onClick}
                disabled={!onClick}
                className={cn(
                    'w-full flex items-center gap-2.5 px-3.5 pt-3 pb-2 text-left',
                    onClick && 'group hover:bg-muted/40 transition-colors cursor-pointer',
                )}
            >
                <span className={cn('h-7 w-7 rounded-lg flex items-center justify-center shrink-0', accent)}>
                    {icon}
                </span>
                <span className="text-sm font-semibold flex-1">{title}</span>
                {typeof count === 'number' && count > 0 && (
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">{count}</span>
                )}
                {action}
                {onClick && <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />}
            </button>
            <div className="px-3.5 pb-3.5">{children}</div>
        </motion.div>
    );
}

export function RoomBoard({
    roomTitle,
    stage,
    recommendations,
    polls,
    files,
    messages,
    canManage,
    accentColor,
    logoUrl,
    onBrandClick,
    onOpenRecommendations,
    onAddRecommendation,
    onOpenPolls,
    onOpenChat,
    onOpenRecommendationItem,
    onOpenFile,
    onPresentFile,
    onDeleteFile,
}: RoomBoardProps) {
    const t = useTranslations('room.board');
    const activePoll = polls.find(p => p.status === 'open');
    const topRecs = recommendations.slice(0, 3);
    const recentFiles = files.slice(0, 3);
    const recentMessages = messages.slice(-3);

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="px-4 pt-4 pb-3" style={accentColor ? { borderTop: `2px solid ${accentColor}` } : undefined}>
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute h-full w-full rounded-full" style={{ backgroundColor: accentColor || '#4ade80' }} />
                            <span className="relative rounded-full h-2 w-2" style={{ backgroundColor: accentColor || '#22c55e' }} />
                        </span>
                        {t('title')}
                    </div>
                    {canManage && onBrandClick && (
                        <button
                            onClick={onBrandClick}
                            title={t('branding')}
                            className="h-6 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted"
                        >
                            <Paintbrush className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>
                <div className="flex items-center gap-2 mt-1">
                    {logoUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logoUrl} alt="" className="h-6 w-6 rounded-md object-cover shrink-0" style={accentColor ? { boxShadow: `0 0 0 1.5px ${accentColor}` } : undefined} />
                    )}
                    <p className="text-sm font-semibold truncate">{roomTitle}</p>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-3">
                {/* On stage */}
                {stage && stage.kind !== 'none' && (
                    <Module
                        icon={
                            stage.kind === 'pdf' ? <FileText className="h-4 w-4" />
                                : stage.kind === 'whiteboard' ? <Palette className="h-4 w-4" />
                                    : <MonitorUp className="h-4 w-4" />
                        }
                        title={t('onStage')}
                        accent="bg-violet-500/15 text-violet-600"
                        delay={0}
                    >
                        <div className="flex items-center gap-2 text-sm">
                            <Presentation className="h-4 w-4 text-muted-foreground shrink-0" />
                            <span className="truncate">
                                {stage.kind === 'pdf' ? (stage.pdfName || t('document'))
                                    : stage.kind === 'whiteboard' ? t('whiteboard')
                                        : t('screenOf', { name: stage.ownerName })}
                            </span>
                        </div>
                    </Module>
                )}

                {/* Recommendations */}
                <Module
                    icon={<ClipboardList className="h-4 w-4" />}
                    title={t('recommendations')}
                    accent="bg-amber-500/15 text-amber-600"
                    count={recommendations.length}
                    onClick={onOpenRecommendations}
                    action={canManage ? (
                        <span
                            role="button"
                            onClick={(e) => { e.stopPropagation(); onAddRecommendation(); }}
                            className="h-6 w-6 rounded-md flex items-center justify-center hover:bg-muted"
                        >
                            <Plus className="h-4 w-4" />
                        </span>
                    ) : undefined}
                    delay={0.04}
                >
                    {topRecs.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                            {canManage ? t('pinHint') : t('nothingPinned')}
                        </p>
                    ) : (
                        <div className="space-y-1.5">
                            {topRecs.map(rec => (
                                <button
                                    key={rec.id}
                                    onClick={() => onOpenRecommendationItem(rec)}
                                    className="w-full flex items-center gap-2 text-left rounded-lg p-1 hover:bg-muted/50 transition-colors"
                                >
                                    <span className="h-8 w-8 rounded-md bg-muted overflow-hidden shrink-0 flex items-center justify-center">
                                        {rec.thumbnailUrl ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={rec.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                                        ) : rec.kind === 'product' ? <ShoppingBag className="h-3.5 w-3.5 text-muted-foreground" /> : <LinkIcon className="h-3.5 w-3.5 text-muted-foreground" />}
                                    </span>
                                    <span className="flex-1 min-w-0">
                                        <span className="block text-xs font-medium truncate">{rec.title}</span>
                                        {rec.kind === 'product' && typeof rec.price === 'number' && (
                                            <span className="block text-[11px] text-muted-foreground">${rec.price}</span>
                                        )}
                                    </span>
                                </button>
                            ))}
                            {recommendations.length > 3 && (
                                <p className="text-[11px] text-muted-foreground pl-1">+{recommendations.length - 3} more</p>
                            )}
                        </div>
                    )}
                </Module>

                {/* Polls */}
                <Module
                    icon={<BarChart3 className="h-4 w-4" />}
                    title={t('polls')}
                    accent="bg-emerald-500/15 text-emerald-600"
                    count={polls.filter(p => p.status === 'open').length}
                    onClick={onOpenPolls}
                    delay={0.08}
                >
                    {activePoll ? (
                        <div>
                            <p className="text-xs font-medium line-clamp-2">{activePoll.question}</p>
                            <p className="text-[11px] text-muted-foreground mt-1">
                                {activePoll.totalVotes} vote{activePoll.totalVotes === 1 ? '' : 's'} · tap to vote
                            </p>
                        </div>
                    ) : (
                        <p className="text-xs text-muted-foreground">{t('noPolls')}</p>
                    )}
                </Module>

                {/* Files */}
                {recentFiles.length > 0 && (
                    <Module
                        icon={<FileText className="h-4 w-4" />}
                        title={t('files')}
                        accent="bg-sky-500/15 text-sky-600"
                        count={files.length}
                        delay={0.12}
                    >
                        <div className="space-y-1">
                            {recentFiles.map(file => (
                                <div key={file.id} className="group/file flex items-center gap-1 rounded-lg p-1 hover:bg-muted/50 transition-colors">
                                    <button
                                        onClick={() => onOpenFile(file)}
                                        className="flex items-center gap-2 text-left flex-1 min-w-0"
                                    >
                                        <FileText className="h-4 w-4 text-sky-600 shrink-0" />
                                        <span className="text-xs truncate">{file.name}</span>
                                    </button>
                                    {canManage && (
                                        <div className="flex items-center gap-0.5 shrink-0">
                                            {/* Present this file to the whole room */}
                                            <button
                                                title={t('present')}
                                                onClick={() => onPresentFile(file)}
                                                className="h-6 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-sky-600 hover:bg-sky-500/10"
                                            >
                                                <Presentation className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                                title={t('deleteFile')}
                                                onClick={() => onDeleteFile(file)}
                                                className="h-6 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </Module>
                )}

                {/* Latest messages */}
                <Module
                    icon={<MessageSquare className="h-4 w-4" />}
                    title={t('chat')}
                    accent="bg-slate-500/15 text-slate-600"
                    onClick={onOpenChat}
                    delay={0.16}
                >
                    {recentMessages.length === 0 ? (
                        <p className="text-xs text-muted-foreground">{t('noMessages')}</p>
                    ) : (
                        <div className="space-y-1.5">
                            {recentMessages.map(m => (
                                <div key={m.id} className="flex items-start gap-2">
                                    <Avatar className="h-5 w-5 shrink-0">
                                        <AvatarImage src={m.photoURL} />
                                        <AvatarFallback className="text-[9px]">{m.displayName?.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <p className="text-xs leading-snug min-w-0">
                                        <span className="font-medium">{m.displayName}</span>{' '}
                                        <span className="text-muted-foreground">{m.content}</span>
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </Module>
            </div>
        </div>
    );
}
