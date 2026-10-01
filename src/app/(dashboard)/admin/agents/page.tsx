'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { Bot, CheckCircle2, ExternalLink, Loader2, Play, RefreshCw, XCircle, Sparkles } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';
import { getIdTokenOrThrow } from '@/firebase/id-token';
import { encodeUserId } from '@/lib/user-id-encoder';
import { AGENTS, AgentId, CHAT_AGENTS } from '@/lib/agents/definitions';
import {
    listAgentsAction,
    listAgentActivityAction,
    setAgentEnabledAction,
    setAgentChatEnabledAction,
    runAgentAction,
    getDemoContentSummaryAction,
    type AgentStatus,
    type AgentActivity,
} from '@/app/actions/agent-actions';

const ago = (iso: string | null) => (iso ? formatDistanceToNow(new Date(iso), { addSuffix: true }) : 'never');

function AgentsDashboard() {
    const { toast } = useToast();
    const [agents, setAgents] = useState<AgentStatus[] | null>(null);
    const [activity, setActivity] = useState<AgentActivity[]>([]);
    const [demo, setDemo] = useState<{ label: string; count: number; href: string }[]>([]);
    const [busy, setBusy] = useState<Partial<Record<AgentId, 'toggle' | 'run'>>>({});
    const [loading, setLoading] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const token = await getIdTokenOrThrow();
            const [a, act, d] = await Promise.all([
                listAgentsAction(token),
                listAgentActivityAction(token, 30),
                getDemoContentSummaryAction(token),
            ]);
            if (a.error) toast({ variant: 'destructive', title: 'Could not load agents', description: a.error });
            setAgents(a.agents ?? []);
            setActivity(act.activity ?? []);
            setDemo(d.items ?? []);
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Could not load agents', description: error?.message });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => { load(); }, [load]);

    // field 'enabled' = "Run now" allowed; 'chatEnabled' = members can chat with it
    const toggle = async (id: AgentId, field: 'enabled' | 'chatEnabled', value: boolean) => {
        setBusy(b => ({ ...b, [id]: 'toggle' }));
        const token = await getIdTokenOrThrow();
        const result = field === 'chatEnabled'
            ? await setAgentChatEnabledAction(token, id, value)
            : await setAgentEnabledAction(token, id, value);
        setBusy(b => ({ ...b, [id]: undefined }));
        if (!result.success) {
            toast({ variant: 'destructive', title: 'Could not update the agent', description: result.error });
            return;
        }
        setAgents(list => list?.map(a => (a.id === id ? { ...a, [field]: value } : a)) ?? null);
        toast(field === 'chatEnabled'
            ? { title: value ? 'Member chat is on' : 'Member chat is off', description: value ? 'Members can ask it questions now.' : 'Members see "offline" in the chat.' }
            : { title: value ? 'Run now is on' : 'Run now is off', description: value ? 'Press "Run now" to have it act once.' : 'It will not post or act.' });
    };

    const run = async (id: AgentId) => {
        setBusy(b => ({ ...b, [id]: 'run' }));
        const result = await runAgentAction(await getIdTokenOrThrow(), id);
        setBusy(b => ({ ...b, [id]: undefined }));
        toast(result.success
            ? { title: 'Done', description: result.summary }
            : { variant: 'destructive', title: 'The agent could not finish', description: result.error });
        await load();
    };

    return (
        <div className="space-y-6">
            <div className="rounded-2xl bg-gradient-to-br from-violet-600 via-indigo-600 to-sky-600 p-6 text-white shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-white/15 p-3"><Bot className="h-7 w-7" /></div>
                        <div>
                            <h1 className="text-2xl font-bold">AI Agents</h1>
                            <p className="text-white/80 text-sm">
                                AI members that keep the community active. They post only when you press “Run now”; advisors also chat with members when “Member chat” is on. Members always see an “AI Agent” badge.
                            </p>
                        </div>
                    </div>
                    <Button variant="secondary" onClick={load} disabled={loading} className="gap-2">
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                        Refresh
                    </Button>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {AGENTS.map(def => {
                    const status = agents?.find(a => a.id === def.id);
                    const state = busy[def.id];
                    const lastChecks = def.id === 'tester' ? activity.find(a => a.agentId === 'tester')?.checks : null;
                    const canChat = CHAT_AGENTS.includes(def.id);
                    const active = !!status && (status.enabled || (canChat && status.chatEnabled));
                    return (
                        <Card key={def.id} data-testid={`agent-card-${def.id}`} className="flex flex-col">
                            <CardHeader className="pb-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full text-2xl" style={{ backgroundColor: `${def.color}22` }}>
                                            {def.emoji}
                                        </div>
                                        <div>
                                            <CardTitle className="text-lg">{def.name}</CardTitle>
                                            <CardDescription>{def.role}</CardDescription>
                                        </div>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="flex flex-1 flex-col gap-3 text-sm">
                                <div className="flex items-center gap-2">
                                    <Badge variant={active ? 'default' : 'secondary'}>{active ? 'Active' : 'Off'}</Badge>
                                    <Badge variant="outline" className="gap-1"><Sparkles className="h-3 w-3" />AI Agent</Badge>
                                </div>
                                <p className="text-muted-foreground">{def.description}</p>
                                <p><span className="font-medium">Run now:</span> <span className="text-muted-foreground">{def.action}</span></p>
                                {canChat && (
                                    <p>
                                        <span className="font-medium">Chat:</span>{' '}
                                        <span className="text-muted-foreground">
                                            Members can ask it career questions (3 per day, 10 per week) in{' '}
                                            <Link href="/career-advisor" className="underline">Career Advisor</Link>.
                                            {' '}{status?.chatCount ?? 0} answered so far.
                                        </span>
                                    </p>
                                )}
                                {/* Independent switches: "Run now" and, for advisors, member chat */}
                                <div className="divide-y rounded-lg border">
                                    <label className="flex items-center justify-between gap-3 p-3">
                                        <span>
                                            <span className="block font-medium">Run now</span>
                                            <span className="block text-xs text-muted-foreground">Lets you press “Run now” to have it act once.</span>
                                        </span>
                                        {status ? (
                                            <Switch
                                                aria-label={`Run now for ${def.name}`}
                                                checked={status.enabled}
                                                disabled={!!state}
                                                onCheckedChange={(checked) => toggle(def.id, 'enabled', checked)}
                                            />
                                        ) : <Skeleton className="h-6 w-11 rounded-full" />}
                                    </label>
                                    {canChat && (
                                        <label className="flex items-center justify-between gap-3 p-3">
                                            <span>
                                                <span className="block font-medium">Member chat</span>
                                                <span className="block text-xs text-muted-foreground">Members can ask it questions. Works without “Run now”.</span>
                                            </span>
                                            {status ? (
                                                <Switch
                                                    aria-label={`Member chat with ${def.name}`}
                                                    checked={status.chatEnabled}
                                                    disabled={!!state}
                                                    onCheckedChange={(checked) => toggle(def.id, 'chatEnabled', checked)}
                                                />
                                            ) : <Skeleton className="h-6 w-11 rounded-full" />}
                                        </label>
                                    )}
                                </div>
                                <div className="rounded-lg bg-muted/50 p-3 space-y-1">
                                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                                        <span>Last run {ago(status?.lastRunAt ?? null)}</span>
                                        <span>{status?.runCount ?? 0} runs</span>
                                    </div>
                                    {status?.lastSummary && (
                                        <p className="flex items-start gap-1.5">
                                            {status.lastOk ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" /> : <XCircle className="h-4 w-4 shrink-0 text-destructive mt-0.5" />}
                                            <span>{status.lastSummary}</span>
                                        </p>
                                    )}
                                    {lastChecks && lastChecks.length > 0 && (
                                        <ul className="pt-1 space-y-0.5">
                                            {lastChecks.map(c => (
                                                <li key={c.name} className="flex items-start gap-1.5 text-xs break-words">
                                                    {c.ok ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500 mt-0.5" /> : <XCircle className="h-3.5 w-3.5 shrink-0 text-destructive mt-0.5" />}
                                                    <span><span className="font-medium">{c.name}:</span> {c.detail}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                                <div className="mt-auto flex items-center gap-2">
                                    <Button className="gap-2" size="sm" onClick={() => run(def.id)} disabled={!status?.enabled || !!state}>
                                        {state === 'run' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                                        {state === 'run' ? 'Working…' : 'Run now'}
                                    </Button>
                                    {status && (
                                        <Button asChild variant="ghost" size="sm" className="gap-1">
                                            <Link href={`/profile/${encodeUserId(status.uid)}`}>Profile <ExternalLink className="h-3 w-3" /></Link>
                                        </Button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Recent activity</CardTitle>
                        <CardDescription>Everything the agents did, newest first.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {activity.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No activity yet. Switch on “Run now” for an agent and press the button.</p>
                        ) : (
                            <ul className="divide-y">
                                {activity.map(item => {
                                    const def = AGENTS.find(a => a.id === item.agentId)!;
                                    return (
                                        <li key={item.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                                            <div className="flex items-start gap-2">
                                                <span className="text-lg leading-none">{def.emoji}</span>
                                                <div>
                                                    <p><span className="font-medium">{def.name}</span> · {item.summary}</p>
                                                    <p className="text-xs text-muted-foreground">{ago(item.createdAt)}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                {item.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-destructive" />}
                                                {item.link && (
                                                    <Button asChild variant="ghost" size="sm" className="h-7 px-2">
                                                        <Link href={item.link}>View</Link>
                                                    </Button>
                                                )}
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Demo content</CardTitle>
                        <CardDescription>Sample content added for demos, and what the agents created.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-2 text-sm">
                            {demo.map(item => (
                                <li key={item.label} className="flex items-center justify-between">
                                    <Link href={item.href} className="hover:underline">{item.label}</Link>
                                    <Badge variant="secondary">{item.count}</Badge>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default function AgentsPage() {
    return (
        <RoleBasedGuard allowedRoles={['Admin']}>
            <AgentsDashboard />
        </RoleBasedGuard>
    );
}
