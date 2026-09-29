'use client';

import { useState, useEffect, useRef } from 'react';
import { useFirestore, useUser } from '@/firebase';
import {
    collection,
    query,
    orderBy,
    onSnapshot,
    Timestamp,
} from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
    Headphones,
    Search,
    Send,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    Loader2,
    MessageSquareDiff,
    ChevronLeft,
    User,
    Mail,
    Tag,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import {
    updateSupportRequestStatusAction,
    addSupportReplyAction,
} from '@/app/actions/support-actions';
import { useToast } from '@/hooks/use-toast';
import { getIdTokenOrThrow } from '@/firebase/id-token';

// ============================================
// Types
// ============================================

type SupportStatus = 'pending' | 'in_progress' | 'resolved' | 'closed';

interface SupportRequest {
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: SupportStatus;
    createdAt: Date;
    updatedAt: Date;
    lastReplyAt?: Date;
    lastReplyBy?: string;
}

interface SupportReply {
    id: string;
    adminId: string;
    adminName: string;
    content: string;
    timestamp: Date;
}

// ============================================
// Helpers
// ============================================

function toDate(val: any): Date {
    if (!val) return new Date();
    if (val instanceof Date) return val;
    if (typeof val.toDate === 'function') return val.toDate();
    return new Date(val);
}

const STATUS_CONFIG: Record<SupportStatus, { label: string; color: string; icon: React.ReactNode }> = {
    pending: {
        label: 'Pending',
        color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
        icon: <Clock className="h-3 w-3" />,
    },
    in_progress: {
        label: 'In Progress',
        color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
        icon: <AlertCircle className="h-3 w-3" />,
    },
    resolved: {
        label: 'Resolved',
        color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
        icon: <CheckCircle2 className="h-3 w-3" />,
    },
    closed: {
        label: 'Closed',
        color: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
        icon: <XCircle className="h-3 w-3" />,
    },
};

function StatusBadge({ status }: { status: SupportStatus }) {
    const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
    return (
        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium', cfg.color)}>
            {cfg.icon}
            {cfg.label}
        </span>
    );
}

function getInitials(name: string) {
    return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2);
}

// ============================================
// Request List Item
// ============================================

function RequestListItem({
    req,
    isSelected,
    onClick,
}: {
    req: SupportRequest;
    isSelected: boolean;
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className={cn(
                'w-full text-left px-4 py-3 border-b transition-colors hover:bg-muted/50',
                isSelected && 'bg-emerald-50 dark:bg-emerald-900/10 border-l-2 border-l-emerald-500'
            )}
        >
            <div className="flex items-start justify-between gap-2 mb-1">
                <span className="font-medium text-sm line-clamp-1">{req.name}</span>
                <StatusBadge status={req.status} />
            </div>
            <p className="text-xs text-muted-foreground line-clamp-1 mb-1">{req.subject}</p>
            <p className="text-xs text-muted-foreground/70">
                {formatDistanceToNow(req.createdAt, { addSuffix: true })}
            </p>
        </button>
    );
}

// ============================================
// Detail Panel
// ============================================

function RequestDetail({
    req,
    onBack,
}: {
    req: SupportRequest;
    onBack: () => void;
}) {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();

    const [replies, setReplies] = useState<SupportReply[]>([]);
    const [isRepliesLoading, setIsRepliesLoading] = useState(true);
    const [replyText, setReplyText] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Real-time replies subscription
    useEffect(() => {
        if (!firestore) return;
        setIsRepliesLoading(true);

        const repliesQuery = query(
            collection(firestore, 'support_requests', req.id, 'replies'),
            orderBy('timestamp', 'asc')
        );

        const unsub = onSnapshot(repliesQuery, (snap) => {
            const data: SupportReply[] = snap.docs.map(d => ({
                id: d.id,
                adminId: d.data().adminId,
                adminName: d.data().adminName,
                content: d.data().content,
                timestamp: toDate(d.data().timestamp),
            }));
            setReplies(data);
            setIsRepliesLoading(false);
        }, (err) => {
            console.error('[SupportInbox] replies snapshot error:', err);
            setIsRepliesLoading(false);
        });

        return () => unsub();
    }, [firestore, req.id]);

    // Auto-scroll replies to bottom on new reply
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [replies]);

    const handleStatusChange = async (status: SupportStatus) => {
        setIsUpdatingStatus(true);
        const result = await updateSupportRequestStatusAction(await getIdTokenOrThrow(), req.id, status);
        setIsUpdatingStatus(false);
        if (result.error) {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        }
    };

    const handleSendReply = async () => {
        if (!replyText.trim() || !user) return;
        setIsSending(true);
        const result = await addSupportReplyAction(
            req.id,
            await getIdTokenOrThrow(),
            user.displayName || user.email || 'Admin',
            replyText
        );
        setIsSending(false);
        if (result.error) {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        } else {
            setReplyText('');
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            handleSendReply();
        }
    };

    return (
        <div className="flex flex-col h-full">
            {/* Top bar */}
            <div className="flex items-center gap-3 px-4 py-3 border-b shrink-0">
                <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden h-8 w-8"
                    onClick={onBack}
                >
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm line-clamp-1">{req.subject}</h3>
                    <p className="text-xs text-muted-foreground">{req.name} · {req.email}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {isUpdatingStatus && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
                    <Select
                        value={req.status}
                        onValueChange={(v) => handleStatusChange(v as SupportStatus)}
                        disabled={isUpdatingStatus}
                    >
                        <SelectTrigger className="h-8 text-xs w-36">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Scrollable content */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Original request bubble */}
                <div className="rounded-xl bg-muted/60 p-4 text-sm space-y-3">
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><User className="h-3 w-3" />{req.name}</span>
                        <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{req.email}</span>
                        <span className="flex items-center gap-1"><Tag className="h-3 w-3" />{req.subject}</span>
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatDistanceToNow(req.createdAt, { addSuffix: true })}</span>
                    </div>
                    <Separator />
                    <p className="whitespace-pre-wrap leading-relaxed">{req.message}</p>
                </div>

                {/* Replies */}
                {isRepliesLoading ? (
                    <div className="flex items-center justify-center py-4">
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                ) : replies.length === 0 ? (
                    <p className="text-center text-xs text-muted-foreground py-4">No replies yet. Be the first to respond.</p>
                ) : (
                    replies.map(reply => (
                        <div key={reply.id} className="flex gap-3">
                            <Avatar className="h-8 w-8 shrink-0">
                                <AvatarFallback className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                                    {getInitials(reply.adminName)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                                <div className="flex items-baseline gap-2 mb-1">
                                    <span className="text-xs font-medium">{reply.adminName}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {formatDistanceToNow(reply.timestamp, { addSuffix: true })}
                                    </span>
                                </div>
                                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/30 px-3 py-2 text-sm whitespace-pre-wrap">
                                    {reply.content}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Reply input */}
            <div className="border-t p-3 space-y-2 shrink-0">
                <Textarea
                    placeholder="Type a reply… (Ctrl+Enter to send)"
                    value={replyText}
                    onChange={e => setReplyText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={3}
                    className="resize-none text-sm"
                    disabled={isSending || req.status === 'closed'}
                />
                <div className="flex justify-end">
                    <Button
                        size="sm"
                        className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700"
                        onClick={handleSendReply}
                        disabled={!replyText.trim() || isSending || req.status === 'closed'}
                    >
                        {isSending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Send className="h-4 w-4" />
                        )}
                        Send Reply
                    </Button>
                </div>
                {req.status === 'closed' && (
                    <p className="text-xs text-muted-foreground text-center">This request is closed. Change the status to reply.</p>
                )}
            </div>
        </div>
    );
}

// ============================================
// Main SupportInbox Component
// ============================================

export function SupportInbox() {
    const firestore = useFirestore();
    const [requests, setRequests] = useState<SupportRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<SupportStatus | 'all'>('all');

    // Real-time subscription to all support requests
    useEffect(() => {
        if (!firestore) return;

        const q = query(
            collection(firestore, 'support_requests'),
            orderBy('createdAt', 'desc')
        );

        const unsub = onSnapshot(q, (snap) => {
            const data: SupportRequest[] = snap.docs.map(d => ({
                id: d.id,
                name: d.data().name,
                email: d.data().email,
                subject: d.data().subject,
                message: d.data().message,
                status: d.data().status ?? 'pending',
                createdAt: toDate(d.data().createdAt),
                updatedAt: toDate(d.data().updatedAt),
                lastReplyAt: d.data().lastReplyAt ? toDate(d.data().lastReplyAt) : undefined,
                lastReplyBy: d.data().lastReplyBy,
            }));
            setRequests(data);
            setIsLoading(false);
        }, (err) => {
            console.error('[SupportInbox] snapshot error:', err);
            setIsLoading(false);
        });

        return () => unsub();
    }, [firestore]);

    const pendingCount = requests.filter(r => r.status === 'pending').length;

    const filtered = requests.filter(req => {
        const matchesStatus = statusFilter === 'all' || req.status === statusFilter;
        const q = searchQuery.toLowerCase();
        const matchesSearch =
            !q ||
            req.name.toLowerCase().includes(q) ||
            req.email.toLowerCase().includes(q) ||
            req.subject.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
    });

    const selectedRequest = requests.find(r => r.id === selectedId) ?? null;

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-full text-muted-foreground gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                Loading support requests…
            </div>
        );
    }

    return (
        <div className="flex h-full">
            {/* Left panel: request list */}
            <div className={cn(
                'w-full md:w-80 lg:w-96 flex flex-col border-r bg-background shrink-0',
                selectedId && 'hidden md:flex'
            )}>
                {/* Panel header */}
                <div className="bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-zinc-800 dark:to-zinc-900 text-white px-4 py-3">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="font-semibold flex items-center gap-2">
                            <Headphones className="h-4 w-4" />
                            Support Inbox
                            {pendingCount > 0 && (
                                <Badge className="bg-white/20 text-white border-0 h-5 px-1.5 text-xs">
                                    {pendingCount}
                                </Badge>
                            )}
                        </h2>
                    </div>
                    {/* Search */}
                    <div className="relative mb-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/50" />
                        <Input
                            placeholder="Search requests…"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="pl-9 h-8 text-sm bg-white/10 border-0 text-white placeholder:text-white/50 focus-visible:ring-white/30"
                        />
                    </div>
                    {/* Status filter */}
                    <Select
                        value={statusFilter}
                        onValueChange={(v) => setStatusFilter(v as SupportStatus | 'all')}
                    >
                        <SelectTrigger className="h-7 text-xs bg-white/10 border-0 text-white [&>svg]:text-white/70">
                            <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All statuses</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* List */}
                <ScrollArea className="flex-1">
                    {filtered.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                            <MessageSquareDiff className="h-10 w-10 text-muted-foreground/30 mb-3" />
                            <p className="text-sm text-muted-foreground">No requests found</p>
                        </div>
                    ) : (
                        filtered.map(req => (
                            <RequestListItem
                                key={req.id}
                                req={req}
                                isSelected={req.id === selectedId}
                                onClick={() => setSelectedId(req.id)}
                            />
                        ))
                    )}
                </ScrollArea>
            </div>

            {/* Right panel: detail */}
            <div className={cn(
                'flex-1 flex flex-col',
                !selectedId && 'hidden md:flex'
            )}>
                {selectedRequest ? (
                    <RequestDetail
                        key={selectedRequest.id}
                        req={selectedRequest}
                        onBack={() => setSelectedId(null)}
                    />
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center bg-muted/30 text-center p-8">
                        <Headphones className="h-16 w-16 text-muted-foreground/20 mb-4" />
                        <h3 className="text-lg font-semibold mb-1">Support Inbox</h3>
                        <p className="text-sm text-muted-foreground max-w-xs">
                            Select a request from the list to view details and reply.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
