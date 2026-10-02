'use client';

import { RoomPoll } from '@/types/rooms';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart3, Check, Plus, Lock, Trash2, Users } from 'lucide-react';

interface RoomPollsPanelProps {
    polls: RoomPoll[];
    currentUserId: string;
    canManage: boolean; // host or moderator
    onVote: (pollId: string, optionId: string) => void;
    onClosePoll: (pollId: string) => void;
    onDeletePoll: (pollId: string) => void;
    onCreateClick: () => void;
}

function pct(votes: number, total: number): number {
    if (total <= 0) return 0;
    return Math.round((votes / total) * 100);
}

function PollCard({
    poll,
    currentUserId,
    canManage,
    onVote,
    onClosePoll,
    onDeletePoll,
}: {
    poll: RoomPoll;
    currentUserId: string;
    canManage: boolean;
    onVote: (pollId: string, optionId: string) => void;
    onClosePoll: (pollId: string) => void;
    onDeletePoll: (pollId: string) => void;
}) {
    const t = useTranslations('room.polls');
    const myChoice = poll.voters?.[currentUserId];
    const isClosed = poll.status === 'closed';
    const total = poll.totalVotes || 0;
    // Reveal the bar fills once the user has voted or the poll is closed
    const revealResults = isClosed || Boolean(myChoice);

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            className={cn(
                'rounded-xl border p-4 space-y-3',
                isClosed ? 'bg-muted/40' : 'bg-background',
            )}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="font-medium text-sm leading-snug">{poll.question}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{t('by', { name: poll.createdByName })}</p>
                </div>
                {isClosed ? (
                    <Badge variant="secondary" className="gap-1 shrink-0">
                        <Lock className="h-3 w-3" /> {t('closed')}
                    </Badge>
                ) : (
                    <Badge variant="secondary" className="bg-green-500/15 text-green-600 gap-1 shrink-0">
                        <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute h-full w-full rounded-full bg-green-400" />
                            <span className="relative rounded-full h-1.5 w-1.5 bg-green-500" />
                        </span>
                        {t('live')}
                    </Badge>
                )}
            </div>

            <div className="space-y-2">
                {poll.options.map((opt) => {
                    const percentage = pct(opt.votes, total);
                    const isMine = myChoice === opt.id;
                    const clickable = !isClosed;
                    return (
                        <button
                            key={opt.id}
                            type="button"
                            disabled={!clickable}
                            onClick={() => clickable && onVote(poll.id, opt.id)}
                            className={cn(
                                'relative w-full overflow-hidden rounded-lg border text-left transition-all',
                                'px-3 py-2 text-sm',
                                clickable && 'hover:border-primary/60 cursor-pointer',
                                isMine ? 'border-primary' : 'border-border',
                                !clickable && 'cursor-default',
                            )}
                        >
                            {/* Result fill */}
                            <div
                                className={cn(
                                    'absolute inset-y-0 left-0 transition-all duration-500',
                                    isMine ? 'bg-primary/20' : 'bg-muted',
                                )}
                                style={{ width: revealResults ? `${percentage}%` : '0%' }}
                            />
                            <div className="relative flex items-center justify-between gap-2">
                                <span className="flex items-center gap-1.5 min-w-0">
                                    {isMine && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                                    <span className="truncate">{opt.text}</span>
                                </span>
                                {revealResults && (
                                    <span className="text-xs font-medium text-muted-foreground shrink-0">
                                        {percentage}%
                                    </span>
                                )}
                            </div>
                        </button>
                    );
                })}
            </div>

            <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    {t('votes', { count: total })}
                    {!isClosed && !myChoice && <span className="ml-1">{t('tapToVote')}</span>}
                </span>
                {canManage && (
                    <div className="flex items-center gap-1">
                        {!isClosed && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => onClosePoll(poll.id)}
                            >
                                <Lock className="h-3 w-3 mr-1" /> {t('close')}
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => onDeletePoll(poll.id)}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                )}
            </div>
        </motion.div>
    );
}

export function RoomPollsPanel({
    polls,
    currentUserId,
    canManage,
    onVote,
    onClosePoll,
    onDeletePoll,
    onCreateClick,
}: RoomPollsPanelProps) {
    const t = useTranslations('room.polls');
    // Open polls first, newest within each group first
    const sorted = [...polls].sort((a, b) => {
        if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
        return (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);
    });

    return (
        <div className="flex flex-col h-[calc(100vh-80px)]">
            {canManage && (
                <div className="p-4 border-b shrink-0">
                    <Button className="w-full gap-2" onClick={onCreateClick}>
                        <Plus className="h-4 w-4" />
                        {t('create')}
                    </Button>
                </div>
            )}

            <div className="flex-1 overflow-y-auto p-4">
                {sorted.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                        <BarChart3 className="h-12 w-12 mx-auto mb-3 opacity-40" />
                        <p className="text-sm font-medium">{t('none')}</p>
                        <p className="text-xs mt-1">
                            {canManage ? t('createHint') : t('hostHasnt')}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <AnimatePresence initial={false}>
                            {sorted.map((poll) => (
                                <PollCard
                                    key={poll.id}
                                    poll={poll}
                                    currentUserId={currentUserId}
                                    canManage={canManage}
                                    onVote={onVote}
                                    onClosePoll={onClosePoll}
                                    onDeletePoll={onDeletePoll}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </div>
    );
}
