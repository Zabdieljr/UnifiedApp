'use client';

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { es as esDates } from 'date-fns/locale';
import { useLocale, useTranslations } from 'next-intl';
import { Loader2, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { AGENTS, AgentId, CHAT_LIMITS } from '@/lib/agents/definitions';
import { askAgentAction, getAgentChatStatusAction, type AgentChatStatus } from '@/app/actions/agent-actions';

interface ChatMessage {
    role: 'user' | 'agent';
    text: string;
}


/** 1:1 chat with an advisor agent. Questions are limited per member per day and week. */
export function AgentChat({ agentId = 'recruiting' }: { agentId?: AgentId }) {
    const agent = AGENTS.find(a => a.id === agentId)!;
    const t = useTranslations('advisor');
    const locale = useLocale();
    const suggestions = [t('suggestion1'), t('suggestion2'), t('suggestion3')];
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [status, setStatus] = useState<AgentChatStatus | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [sending, setSending] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    const loadStatus = useCallback(async () => {
        try {
            const result = await getAgentChatStatusAction(await getIdTokenOrThrow(), agentId);
            if (result.status) setStatus(result.status);
            if (result.error) setError(result.error);
        } catch {
            setError(t('unreachable'));
        }
    }, [agentId, t]);

    useEffect(() => { loadStatus(); }, [loadStatus]);
    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, sending]);

    const outOfQuestions = !!status && (status.remainingToday === 0 || status.remainingWeek === 0);
    const canSend = !!status?.available && !outOfQuestions && !sending && input.trim().length > 0;

    const send = async (question: string) => {
        const text = question.trim();
        if (!text || sending) return;
        setSending(true);
        setError(null);
        const history = messages.slice(-CHAT_LIMITS.historyTurns * 2);
        setMessages(m => [...m, { role: 'user', text }]);
        setInput('');
        try {
            const result = await askAgentAction(await getIdTokenOrThrow(), agentId, text, history);
            if (result.status) setStatus(result.status);
            if (result.answer) setMessages(m => [...m, { role: 'agent', text: result.answer! }]);
            if (result.error) setError(result.error);
        } catch {
            setError(t('unreachable'));
        } finally {
            setSending(false);
        }
    };

    const onSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (canSend) send(input);
    };

    return (
        <div className="flex h-full min-h-[480px] flex-col">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b pb-3">
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full text-xl" style={{ backgroundColor: `${agent.color}22` }}>
                        {agent.emoji}
                    </div>
                    <div>
                        <p className="font-semibold leading-tight">{agent.name}</p>
                        <p className="text-xs text-muted-foreground">{t('role')}</p>
                    </div>
                    <Badge variant="outline" className="gap-1"><Sparkles className="h-3 w-3" />{t('aiAgent')}</Badge>
                </div>
                {status && (
                    <div className="text-left text-xs text-muted-foreground sm:text-right" data-testid="agent-chat-remaining">
                        <p>{t.rich('leftToday', { remaining: status.remainingToday, max: status.maxToday, strong: chunks => <span className="font-medium text-foreground">{chunks}</span> })}</p>
                        <p>{t('leftWeek', { remaining: status.remainingWeek, max: status.maxWeek })}</p>
                    </div>
                )}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto py-4">
                {messages.length === 0 && (
                    <div className="space-y-3 text-sm">
                        <p className="text-muted-foreground">{t('greeting', { name: agent.name })}</p>
                        <div className="flex flex-wrap gap-2">
                            {suggestions.map(s => (
                                <Button key={s} type="button" variant="outline" size="sm" className="h-auto whitespace-normal text-left"
                                    disabled={!status?.available || outOfQuestions || sending} onClick={() => send(s)}>
                                    {s}
                                </Button>
                            ))}
                        </div>
                    </div>
                )}
                {messages.map((m, i) => (
                    <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                        <div className={m.role === 'user'
                            ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2 text-sm text-primary-foreground'
                            : 'max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-muted px-4 py-2 text-sm'}>
                            {m.text}
                        </div>
                    </div>
                ))}
                {sending && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" /> {t('typing', { name: agent.name })}
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {error && <p className="pb-2 text-sm text-destructive" role="alert">{error}</p>}
            {status && !status.available && (
                <p className="pb-2 text-sm text-muted-foreground">{t('offline')}</p>
            )}
            {outOfQuestions && status?.resetAt && (
                <p className="pb-2 text-sm text-muted-foreground">
                    {t('usedUp', { when: formatDistanceToNow(new Date(status.resetAt), { addSuffix: true, locale: locale === 'es' ? esDates : undefined }) })}
                </p>
            )}

            <form onSubmit={onSubmit} className="flex items-end gap-2 border-t pt-3">
                <Textarea
                    value={input}
                    onChange={e => setInput(e.target.value.slice(0, CHAT_LIMITS.questionMaxChars))}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (canSend) send(input); } }}
                    placeholder={outOfQuestions ? t('placeholderUsed') : t('placeholder')}
                    disabled={!status?.available || outOfQuestions || sending}
                    rows={2}
                    className="resize-none"
                    aria-label={t('yourQuestion')}
                />
                <Button type="submit" size="icon" disabled={!canSend} aria-label={t('send')}>
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
            </form>
            <p className="pt-1 text-right text-[11px] text-muted-foreground">{input.length}/{CHAT_LIMITS.questionMaxChars}</p>
        </div>
    );
}
