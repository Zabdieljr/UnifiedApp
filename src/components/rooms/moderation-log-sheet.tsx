'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    Shield,
    VolumeX,
    ArrowDown,
    UserMinus,
    Ban,
    Clock,
    FileText,
    ShieldCheck,
    ShieldOff,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ModerationLogEntry, ModerationAction, MODERATION_REASONS } from '@/types/rooms';
import { getRoomModerationLogsAction } from '@/app/actions/live-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface ModerationLogSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    roomId: string;
}

const actionIcons: Record<ModerationAction, typeof VolumeX> = {
    muted: VolumeX,
    demoted: ArrowDown,
    kicked: UserMinus,
    banned: Ban,
    assigned_moderator: ShieldCheck,
    removed_moderator: ShieldOff,
};

const actionLabels: Record<ModerationAction, string> = {
    muted: 'Muted',
    demoted: 'Demoted to Listener',
    kicked: 'Removed from Room',
    banned: 'Banned from Room',
    assigned_moderator: 'Assigned as Moderator',
    removed_moderator: 'Removed as Moderator',
};

const actionColors: Record<ModerationAction, string> = {
    muted: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30',
    demoted: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
    kicked: 'bg-orange-500/10 text-orange-600 border-orange-500/30',
    banned: 'bg-red-500/10 text-red-600 border-red-500/30',
    assigned_moderator: 'bg-blue-500/10 text-blue-500 border-blue-500/30',
    removed_moderator: 'bg-zinc-500/10 text-zinc-500 border-zinc-500/30',
};

export function ModerationLogSheet({
    open,
    onOpenChange,
    roomId,
}: ModerationLogSheetProps) {
    const t = useTranslations('room.tools');
    const ta = useTranslations('room.modActions');
    const tr = useTranslations('room.modReasons');
    const [logs, setLogs] = useState<ModerationLogEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!open) return;

        const fetchLogs = async () => {
            setIsLoading(true);
            try {
                const data = await getRoomModerationLogsAction(await getIdTokenOrThrow(), roomId);
                setLogs(data);
            } catch (error) {
                console.error('Error fetching moderation logs:', error);
                setLogs([]);
            }
            setIsLoading(false);
        };

        fetchLogs();
    }, [open, roomId]);

    const getReasonLabel = (reason: string) => {
        const found = MODERATION_REASONS.find(r => r.value === reason);
        if (found && tr.has(found.value)) return tr(found.value);
        return found?.label || reason;
    };

    const formatTimestamp = (date: Date) => {
        const now = new Date();
        const diff = now.getTime() - new Date(date).getTime();
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return t('justNow');
        if (minutes < 60) return t('minutesAgo', { n: minutes });
        if (hours < 24) return t('hoursAgo', { n: hours });
        return t('daysAgo', { n: days });
    };

    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="w-96 p-0">
                <SheetHeader className="p-4 border-b">
                    <SheetTitle className="flex items-center gap-2">
                        <Shield className="h-5 w-5 text-primary" />
                        {t('logTitle')}
                    </SheetTitle>
                    <SheetDescription>
                        {t('logBody')}
                    </SheetDescription>
                </SheetHeader>

                <ScrollArea className="h-[calc(100vh-120px)]">
                    {isLoading ? (
                        <div className="p-4 space-y-4">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <div key={i} className="space-y-2 p-3 border rounded-lg">
                                    <div className="flex items-center gap-2">
                                        <Skeleton className="h-8 w-8 rounded-full" />
                                        <Skeleton className="h-4 w-24" />
                                        <Skeleton className="h-5 w-16 ml-auto" />
                                    </div>
                                    <Skeleton className="h-3 w-32" />
                                </div>
                            ))}
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-64 text-center p-4">
                            <FileText className="h-12 w-12 text-muted-foreground/50 mb-3" />
                            <p className="text-muted-foreground">
                                {t('noLog')}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                                {t('noLogHint')}
                            </p>
                        </div>
                    ) : (
                        <div className="p-4 space-y-3">
                            {logs.map((log, index) => {
                                const Icon = actionIcons[log.action];

                                return (
                                    <motion.div
                                        key={log.id}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                        className="p-3 border rounded-lg space-y-2 bg-card"
                                    >
                                        {/* Action Header */}
                                        <div className="flex items-center gap-2">
                                            <div className={cn(
                                                "p-1.5 rounded-md border",
                                                actionColors[log.action]
                                            )}>
                                                <Icon className="h-4 w-4" />
                                            </div>
                                            <Badge
                                                variant="outline"
                                                className={cn("text-xs", actionColors[log.action])}
                                            >
                                                {ta.has(log.action) ? ta(log.action) : actionLabels[log.action]}
                                            </Badge>
                                            <span className="text-xs text-muted-foreground ml-auto flex items-center gap-1">
                                                <Clock className="h-3 w-3" />
                                                {formatTimestamp(log.timestamp)}
                                            </span>
                                        </div>

                                        {/* Target User */}
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="text-muted-foreground">{t('target')}</span>
                                            <span className="font-medium">{log.targetUserName}</span>
                                        </div>

                                        {/* Moderator */}
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="text-muted-foreground">By:</span>
                                            <span className="font-medium">{log.moderatorName}</span>
                                        </div>

                                        {/* Reason */}
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="text-muted-foreground">{t('reason')}</span>
                                            <Badge variant="secondary" className="text-xs">
                                                {getReasonLabel(log.reason)}
                                            </Badge>
                                        </div>

                                        {/* Custom Note */}
                                        {log.customNote && (
                                            <div className="text-sm p-2 rounded bg-muted/50">
                                                <p className="text-xs text-muted-foreground mb-1">{t('note')}</p>
                                                <p className="text-sm">{log.customNote}</p>
                                            </div>
                                        )}
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}
                </ScrollArea>
            </SheetContent>
        </Sheet>
    );
}
