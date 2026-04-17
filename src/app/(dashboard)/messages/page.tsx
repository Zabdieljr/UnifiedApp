'use client';

import { useState } from 'react';
import { ConversationList } from '@/components/chat/conversation-list';
import { ConversationWindow } from '@/components/chat/conversation-window';
import { SupportInbox } from '@/components/chat/support-inbox';
import { useChatStore } from '@/hooks/use-chat-store';
import { useRole } from '@/firebase';
import { MessageSquare, Search, Edit, Users, Headphones } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { RoleBasedGuard } from '@/components/auth/role-based-guard';

type ActiveTab = 'messages' | 'support';

export default function MessagesPage() {
    const { activeChatId, setActiveChatId, totalUnreadCount } = useChatStore();
    const { userRole } = useRole();
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState<ActiveTab>('messages');

    const isAdmin = userRole === 'Admin';

    return (
        <RoleBasedGuard feature="Messages">
            <div className="h-[calc(100vh-4rem)] md:h-[calc(100vh-6rem)] flex flex-col rounded-none md:rounded-xl border-0 md:border overflow-hidden bg-background">
                {/* Tab bar — only shown for admins */}
                {isAdmin && (
                    <div className="flex border-b shrink-0 bg-background">
                        <button
                            onClick={() => setActiveTab('messages')}
                            className={cn(
                                'flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium transition-colors border-b-2',
                                activeTab === 'messages'
                                    ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                            )}
                        >
                            <MessageSquare className="h-4 w-4" />
                            Messages
                            {totalUnreadCount > 0 && (
                                <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                                    {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
                                </Badge>
                            )}
                        </button>
                        <button
                            onClick={() => setActiveTab('support')}
                            className={cn(
                                'flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium transition-colors border-b-2',
                                activeTab === 'support'
                                    ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                            )}
                        >
                            <Headphones className="h-4 w-4" />
                            Support
                        </button>
                    </div>
                )}

                {/* Content */}
                <div className="flex-1 flex overflow-hidden">
                    {activeTab === 'support' && isAdmin ? (
                        <SupportInbox />
                    ) : (
                        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                            <AnimatePresence mode="wait">
                                {(!activeChatId || (typeof window !== 'undefined' && window.innerWidth >= 768)) && (
                                    <motion.div
                                        initial={{ x: -20, opacity: 0 }}
                                        animate={{ x: 0, opacity: 1 }}
                                        exit={{ x: -20, opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                        className={cn(
                                            "w-full md:w-80 lg:w-96 flex flex-col border-r bg-background",
                                            activeChatId && "hidden md:flex"
                                        )}
                                    >
                                        {/* Header - WhatsApp Style */}
                                        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-zinc-800 dark:to-zinc-900 text-white">
                                            <div className="p-4 flex items-center justify-between">
                                                <h1 className="text-xl font-bold flex items-center gap-2">
                                                    Messages
                                                    {totalUnreadCount > 0 && (
                                                        <Badge
                                                            variant="secondary"
                                                            className="bg-white/20 text-white border-0 h-6 min-w-[24px] px-2"
                                                        >
                                                            {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
                                                        </Badge>
                                                    )}
                                                </h1>
                                                <div className="flex items-center gap-1">
                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Link href="/members">
                                                                    <Button
                                                                        size="icon"
                                                                        variant="ghost"
                                                                        className="text-white hover:bg-white/20"
                                                                    >
                                                                        <Users className="h-5 w-5" />
                                                                    </Button>
                                                                </Link>
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                                <p>Find Members</p>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>
                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Link href="/members">
                                                                    <Button
                                                                        size="icon"
                                                                        variant="ghost"
                                                                        className="text-white hover:bg-white/20"
                                                                    >
                                                                        <Edit className="h-5 w-5" />
                                                                    </Button>
                                                                </Link>
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                                <p>New Message</p>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>
                                                </div>
                                            </div>

                                            {/* Search Bar */}
                                            <div className="px-3 pb-3">
                                                <div className="relative">
                                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
                                                    <Input
                                                        placeholder="Search or start new chat"
                                                        value={searchQuery}
                                                        onChange={e => setSearchQuery(e.target.value)}
                                                        className="pl-10 bg-white/10 border-0 text-white placeholder:text-white/50 focus-visible:ring-white/30"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Conversation List */}
                                        <div className="flex-1 overflow-y-auto">
                                            <ConversationList searchQuery={searchQuery} />
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Chat Area */}
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={activeChatId || 'empty'}
                                    initial={{ x: 20, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    exit={{ x: 20, opacity: 0 }}
                                    transition={{ duration: 0.2 }}
                                    className={cn(
                                        "flex-1 flex flex-col",
                                        !activeChatId && "hidden md:flex"
                                    )}
                                >
                                    {activeChatId ? (
                                        <ConversationWindow key={activeChatId} chatId={activeChatId} />
                                    ) : (
                                        /* Empty State - Desktop Only */
                                        <div className="flex-1 flex flex-col items-center justify-center bg-muted/30 text-center p-8">
                                            <div className="max-w-md">
                                                {/* WhatsApp-style illustration */}
                                                <div className="relative w-64 h-64 mx-auto mb-8">
                                                    <div className="absolute inset-0 bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-full" />
                                                    <div className="absolute inset-4 bg-gradient-to-br from-emerald-200 to-teal-200 dark:from-emerald-800/30 dark:to-teal-800/30 rounded-full" />
                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                        <div className="relative">
                                                            <div className="w-24 h-24 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center shadow-lg">
                                                                <MessageSquare className="h-12 w-12 text-white" />
                                                            </div>
                                                            {/* Animated rings */}
                                                            <div className="absolute inset-0 animate-ping bg-emerald-400/30 rounded-full" />
                                                        </div>
                                                    </div>
                                                </div>

                                                <h2 className="text-2xl font-bold mb-2">
                                                    Welcome to Messages
                                                </h2>
                                                <p className="text-muted-foreground mb-6">
                                                    Send and receive messages with your community. Select a conversation from the sidebar or start a new chat.
                                                </p>

                                                <div className="flex items-center justify-center gap-3">
                                                    <Link href="/members">
                                                        <Button className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-md">
                                                            <Users className="h-4 w-4" />
                                                            Find Members
                                                        </Button>
                                                    </Link>
                                                </div>

                                                {/* Encryption notice like WhatsApp */}
                                                <div className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                                                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                                        <path d="M7 11V7a5 5 0 0110 0v4" />
                                                    </svg>
                                                    <span>Your personal messages are private</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    )}
                </div>
            </div>
        </RoleBasedGuard>
    );
}
