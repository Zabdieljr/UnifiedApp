'use client';

import { ReactNode, useState } from 'react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Check, CheckCheck, Trash2, Smile, Reply } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// Message status types
type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read';

interface ChatBubbleProps {
    content: ReactNode;
    timestamp: number | null;
    isSentByMe: boolean;
    isDelivered?: boolean;  // Message reached recipient's device
    isRead?: boolean;       // Message was opened/read
    showTail?: boolean;
    reactions?: Record<string, Record<string, boolean>>;
    onReact?: (reaction: string) => void;
    onReply?: () => void;
    onDelete?: () => void;
    className?: string;
}

const reactionOptions = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

// Read receipt component with triple status
function ReadReceipt({ status }: { status: MessageStatus }) {
    switch (status) {
        case 'sending':
            return (
                <span className="text-white/40">
                    <Check className="h-4 w-4" />
                </span>
            );
        case 'sent':
            // Single gray check
            return (
                <span className="text-white/60">
                    <Check className="h-4 w-4" />
                </span>
            );
        case 'delivered':
            // Double gray checks
            return (
                <span className="text-white/60">
                    <CheckCheck className="h-4 w-4" />
                </span>
            );
        case 'read':
            // Double blue/cyan checks
            return (
                <span className="text-cyan-300">
                    <CheckCheck className="h-4 w-4" />
                </span>
            );
        default:
            return null;
    }
}

export function ChatBubble({
    content,
    timestamp,
    isSentByMe,
    isDelivered = true,  // Default to delivered for existing messages
    isRead = false,
    showTail = true,
    reactions,
    onReact,
    onReply,
    onDelete,
    className,
}: ChatBubbleProps) {
    const [showReactions, setShowReactions] = useState(false);

    const isTimestampValid = timestamp && typeof timestamp === 'number';

    // Determine message status
    const getMessageStatus = (): MessageStatus => {
        if (!isTimestampValid) return 'sending';
        if (isRead) return 'read';
        if (isDelivered) return 'delivered';
        return 'sent';
    };

    const messageStatus = getMessageStatus();

    // Count total reactions
    const reactionCounts = reactions
        ? Object.entries(reactions).reduce((acc, [emoji, users]) => {
            acc[emoji] = Object.keys(users).length;
            return acc;
        }, {} as Record<string, number>)
        : {};

    const hasReactions = Object.keys(reactionCounts).length > 0;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={cn(
                'group relative max-w-[85%] md:max-w-[70%]',
                isSentByMe ? 'ml-auto' : 'mr-auto',
                className
            )}
        >
            {/* Message Bubble */}
            <div
                className={cn(
                    'relative px-3 py-2 rounded-2xl shadow-sm',
                    isSentByMe
                        ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-br-md'
                        : 'bg-white dark:bg-zinc-800 text-foreground rounded-bl-md shadow-md',
                    showTail && isSentByMe && 'rounded-br-sm',
                    showTail && !isSentByMe && 'rounded-bl-sm'
                )}
            >
                {/* Bubble Tail */}
                {showTail && (
                    <div
                        className={cn(
                            'absolute bottom-0 w-3 h-3',
                            isSentByMe
                                ? 'right-0 translate-x-1/2 bg-emerald-600'
                                : 'left-0 -translate-x-1/2 bg-white dark:bg-zinc-800'
                        )}
                        style={{
                            clipPath: isSentByMe
                                ? 'polygon(0 0, 100% 0, 0 100%)'
                                : 'polygon(100% 0, 0 0, 100% 100%)',
                        }}
                    />
                )}

                {/* Content */}
                <div className="relative z-10">
                    {content}
                </div>

                {/* Timestamp & Read Status */}
                <div
                    className={cn(
                        'flex items-center justify-end gap-1 mt-1 -mb-0.5',
                        isSentByMe ? 'text-white/70' : 'text-muted-foreground'
                    )}
                >
                    <span className="text-[10px]">
                        {isTimestampValid
                            ? format(new Date(timestamp), 'h:mm a')
                            : 'sending...'}
                    </span>
                    {isSentByMe && <ReadReceipt status={messageStatus} />}
                </div>

                {/* Reaction Button - Always visible on mobile, hover on desktop */}
                <Popover open={showReactions} onOpenChange={setShowReactions}>
                    <PopoverTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className={cn(
                                'absolute -top-3 h-7 w-7 rounded-full bg-background/90 backdrop-blur border shadow-sm',
                                'opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all duration-200',
                                'hover:scale-110 active:scale-95',
                                isSentByMe ? '-left-2' : '-right-2'
                            )}
                        >
                            <Smile className="h-4 w-4 text-muted-foreground" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent
                        className="w-auto p-1.5 shadow-xl border-0 bg-background/95 backdrop-blur"
                        side={isSentByMe ? 'left' : 'right'}
                        sideOffset={8}
                    >
                        <div className="flex gap-0.5">
                            {reactionOptions.map((emoji) => (
                                <motion.button
                                    key={emoji}
                                    whileHover={{ scale: 1.2 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => {
                                        onReact?.(emoji);
                                        setShowReactions(false);
                                    }}
                                    className="p-2 hover:bg-muted rounded-full text-xl transition-colors"
                                >
                                    {emoji}
                                </motion.button>
                            ))}
                        </div>
                        <div className="h-px bg-border my-1" />
                        <Button
                            variant="ghost"
                            size="sm"
                            className="w-full justify-start text-muted-foreground hover:text-foreground"
                            onClick={() => {
                                if (typeof onReply === 'function') {
                                    onReply();
                                }
                                setShowReactions(false);
                            }}
                        >
                            <Reply className="mr-2 h-4 w-4" />
                            Reply
                        </Button>
                        {isSentByMe && onDelete && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => {
                                    if (typeof onDelete === 'function') {
                                        onDelete();
                                    }
                                    setShowReactions(false);
                                }}
                            >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                            </Button>
                        )}
                    </PopoverContent>
                </Popover>
            </div>

            {/* Reactions Display - Always visible when present */}
            <AnimatePresence>
                {hasReactions && (
                    <motion.div
                        initial={{ opacity: 0, y: -5, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -5, scale: 0.9 }}
                        className={cn(
                            'absolute -bottom-3 flex gap-0.5',
                            isSentByMe ? 'right-2' : 'left-2'
                        )}
                    >
                        {Object.entries(reactionCounts).map(([emoji, count]) => (
                            <motion.div
                                key={emoji}
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                            >
                                <Badge
                                    variant="secondary"
                                    className="px-1.5 py-0.5 text-sm shadow-md bg-background border cursor-pointer hover:bg-muted"
                                    onClick={() => onReact?.(emoji)}
                                >
                                    {emoji} {count > 1 && <span className="text-xs ml-0.5">{count}</span>}
                                </Badge>
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div >
    );
}

// Date Separator Component
export function DateSeparator({ date }: { date: Date }) {
    const todayStr = new Date().toDateString();
    const yesterdayStr = new Date(Date.now() - 86400000).toDateString();
    const dateStr = date.toDateString();

    let label = format(date, 'MMMM d, yyyy');
    if (dateStr === todayStr) label = 'Today';
    else if (dateStr === yesterdayStr) label = 'Yesterday';

    return (
        <div className="flex items-center justify-center my-4">
            <div className="px-3 py-1 bg-white/80 dark:bg-zinc-800/80 backdrop-blur rounded-full shadow-sm border border-white/20">
                <span className="text-xs font-medium text-muted-foreground">
                    {label}
                </span>
            </div>
        </div>
    );
}

// Typing Indicator Component
export function TypingIndicator({ name }: { name?: string }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="flex items-center gap-2 px-4 py-2"
        >
            <div className="px-4 py-3 bg-white dark:bg-zinc-800 rounded-2xl rounded-bl-md shadow-sm">
                <div className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                        <motion.div
                            key={i}
                            className="w-2 h-2 bg-muted-foreground/50 rounded-full"
                            animate={{ y: [0, -4, 0] }}
                            transition={{
                                duration: 0.6,
                                repeat: Infinity,
                                delay: i * 0.15,
                            }}
                        />
                    ))}
                </div>
            </div>
            {name && (
                <span className="text-xs text-muted-foreground">{name} is typing...</span>
            )}
        </motion.div>
    );
}
