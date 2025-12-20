'use client';

import { useState } from 'react';
import { ConversationList } from '@/components/chat/conversation-list';
import { ConversationWindow } from '@/components/chat/conversation-window';
import { useChatStore } from '@/hooks/use-chat-store';
import { MessageSquare, Search, Edit, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';

export default function MessagesPage() {
    const { activeChatId, setActiveChatId, totalUnreadCount } = useChatStore();
    const [searchQuery, setSearchQuery] = useState('');

    const handleBack = () => {
        setActiveChatId(null);
    };

    return (
        <div className="h-[calc(100vh-8rem)] flex rounded-xl border overflow-hidden bg-background">
            {/* Sidebar - Conversation List */}
            <div className={cn(
                "w-full md:w-80 lg:w-96 flex flex-col border-r",
                activeChatId && "hidden md:flex"
            )}>
                {/* Header */}
                <div className="p-4 border-b space-y-3">
                    <div className="flex items-center justify-between">
                        <h1 className="text-xl font-bold flex items-center gap-2">
                            <MessageSquare className="h-5 w-5" />
                            Messages
                            {totalUnreadCount > 0 && (
                                <Badge variant="default" className="h-5 min-w-5 px-1.5 text-xs">
                                    {totalUnreadCount}
                                </Badge>
                            )}
                        </h1>
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Link href="/members">
                                        <Button size="icon" variant="ghost">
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
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search conversations..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </div>

                {/* Real conversation list from Firebase */}
                <div className="flex-1 overflow-y-auto">
                    <ConversationList searchQuery={searchQuery} />
                </div>
            </div>

            {/* Chat area */}
            <div className={cn(
                "flex-1 flex flex-col bg-muted/30",
                !activeChatId && "hidden md:flex"
            )}>
                {activeChatId ? (
                    <div className="flex flex-col h-full">
                        {/* Mobile back button header */}
                        <div className="md:hidden flex items-center p-2 border-b bg-background">
                            <Button variant="ghost" size="icon" onClick={handleBack}>
                                <ArrowLeft className="h-5 w-5" />
                            </Button>
                            <span className="ml-2 font-medium">Back to conversations</span>
                        </div>
                        <div className="flex-1 overflow-hidden">
                            <ConversationWindow key={activeChatId} chatId={activeChatId} />
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex items-center justify-center text-center p-8">
                        <div>
                            <MessageSquare className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
                            <h3 className="text-lg font-medium mb-2">Select a conversation</h3>
                            <p className="text-muted-foreground max-w-sm mb-4">
                                Choose a conversation from the sidebar to start chatting.
                            </p>
                            <Link href="/members">
                                <Button variant="outline" className="gap-2">
                                    <Edit className="h-4 w-4" />
                                    Start New Conversation
                                </Button>
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
