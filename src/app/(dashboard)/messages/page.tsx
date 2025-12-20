'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
    Conversation,
    Message,
    ChatParticipant,
    formatMessageTime,
    getConversationTitle,
    getConversationPhoto,
    isOnline,
} from '@/types/messages';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
    MessageSquare,
    Search,
    Edit,
    MoreVertical,
    Pin,
    BellOff,
    Trash2,
    Archive,
    Check,
    CheckCheck,
    Send,
    Paperclip,
    Smile,
    Phone,
    Video,
    Info,
    ArrowLeft,
    Image as ImageIcon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useSubscription } from '@/context/subscription-context';
import Link from 'next/link';

// Generate mock data
function generateMockConversations(): Conversation[] {
    const now = new Date();
    return [
        {
            id: 'conv-1',
            type: 'direct',
            participants: [
                { id: 'current', displayName: 'You', isOnline: true },
                { id: 'user-1', displayName: 'Sarah Chen', isOnline: true },
            ],
            lastMessage: {
                id: 'msg-1',
                conversationId: 'conv-1',
                senderId: 'user-1',
                content: 'Hey! Are you available for a quick call?',
                type: 'text',
                status: 'delivered',
                timestamp: new Date(now.getTime() - 5 * 60000),
            },
            unreadCount: 2,
            isPinned: true,
            isMuted: false,
            createdAt: new Date(),
            updatedAt: new Date(now.getTime() - 5 * 60000),
        },
        {
            id: 'conv-2',
            type: 'direct',
            participants: [
                { id: 'current', displayName: 'You', isOnline: true },
                { id: 'user-2', displayName: 'Alex Rivera', isOnline: false, lastSeen: new Date(now.getTime() - 2 * 60 * 60000) },
            ],
            lastMessage: {
                id: 'msg-2',
                conversationId: 'conv-2',
                senderId: 'current',
                content: 'Thanks for the feedback on my stream! 🙏',
                type: 'text',
                status: 'read',
                timestamp: new Date(now.getTime() - 30 * 60000),
            },
            unreadCount: 0,
            isPinned: false,
            isMuted: false,
            createdAt: new Date(),
            updatedAt: new Date(now.getTime() - 30 * 60000),
        },
        {
            id: 'conv-3',
            type: 'group',
            name: 'Dev Team',
            participants: [
                { id: 'current', displayName: 'You', isOnline: true },
                { id: 'user-3', displayName: 'Marcus J.', isOnline: true },
                { id: 'user-4', displayName: 'Emily R.', isOnline: false },
            ],
            lastMessage: {
                id: 'msg-3',
                conversationId: 'conv-3',
                senderId: 'user-3',
                content: 'Sprint planning at 2pm today!',
                type: 'text',
                status: 'delivered',
                timestamp: new Date(now.getTime() - 2 * 60 * 60000),
            },
            unreadCount: 0,
            isPinned: false,
            isMuted: true,
            createdAt: new Date(),
            updatedAt: new Date(now.getTime() - 2 * 60 * 60000),
        },
        {
            id: 'conv-4',
            type: 'direct',
            participants: [
                { id: 'current', displayName: 'You', isOnline: true },
                { id: 'user-5', displayName: 'Michael Park', isOnline: false },
            ],
            lastMessage: {
                id: 'msg-4',
                conversationId: 'conv-4',
                senderId: 'user-5',
                content: 'Looking forward to our consultation!',
                type: 'text',
                status: 'read',
                timestamp: new Date(now.getTime() - 24 * 60 * 60000),
            },
            unreadCount: 0,
            isPinned: false,
            isMuted: false,
            createdAt: new Date(),
            updatedAt: new Date(now.getTime() - 24 * 60 * 60000),
        },
    ];
}

function generateMockMessages(conversationId: string): Message[] {
    const now = new Date();
    return [
        {
            id: `${conversationId}-1`,
            conversationId,
            senderId: 'user-1',
            content: 'Hey! How are you doing?',
            type: 'text',
            status: 'read',
            timestamp: new Date(now.getTime() - 60 * 60000),
        },
        {
            id: `${conversationId}-2`,
            conversationId,
            senderId: 'current',
            content: 'Doing great! Just finished my stream 🎉',
            type: 'text',
            status: 'read',
            timestamp: new Date(now.getTime() - 55 * 60000),
        },
        {
            id: `${conversationId}-3`,
            conversationId,
            senderId: 'user-1',
            content: 'That\'s awesome! I caught the last bit. Great content!',
            type: 'text',
            status: 'read',
            timestamp: new Date(now.getTime() - 50 * 60000),
        },
        {
            id: `${conversationId}-4`,
            conversationId,
            senderId: 'current',
            content: 'Thanks! Planning to do another one tomorrow at 3pm',
            type: 'text',
            status: 'read',
            timestamp: new Date(now.getTime() - 30 * 60000),
        },
        {
            id: `${conversationId}-5`,
            conversationId,
            senderId: 'user-1',
            content: 'Hey! Are you available for a quick call?',
            type: 'text',
            status: 'delivered',
            timestamp: new Date(now.getTime() - 5 * 60000),
        },
    ];
}

// Conversation list item
function ConversationItem({
    conversation,
    isSelected,
    onClick,
}: {
    conversation: Conversation;
    isSelected: boolean;
    onClick: () => void;
}) {
    const currentUserId = 'current';
    const title = getConversationTitle(conversation, currentUserId);
    const photo = getConversationPhoto(conversation, currentUserId);
    const online = isOnline(conversation, currentUserId);

    return (
        <motion.div
            whileHover={{ backgroundColor: 'hsl(var(--muted))' }}
            onClick={onClick}
            className={cn(
                "flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors",
                isSelected && "bg-primary/10"
            )}
        >
            <div className="relative">
                <Avatar className="h-12 w-12">
                    <AvatarImage src={photo} />
                    <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                        {title.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </AvatarFallback>
                </Avatar>
                {online && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 ring-2 ring-background" />
                )}
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                    <p className="font-medium truncate flex items-center gap-1">
                        {conversation.isPinned && <Pin className="h-3 w-3 text-muted-foreground" />}
                        {title}
                    </p>
                    <span className="text-xs text-muted-foreground shrink-0">
                        {conversation.lastMessage && formatMessageTime(conversation.lastMessage.timestamp)}
                    </span>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                    <p className="text-sm text-muted-foreground truncate flex items-center gap-1">
                        {conversation.lastMessage?.senderId === currentUserId && (
                            conversation.lastMessage.status === 'read'
                                ? <CheckCheck className="h-3 w-3 text-blue-500" />
                                : <Check className="h-3 w-3" />
                        )}
                        {conversation.lastMessage?.content || 'No messages yet'}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                        {conversation.isMuted && <BellOff className="h-3 w-3 text-muted-foreground" />}
                        {conversation.unreadCount > 0 && (
                            <Badge className="h-5 min-w-5 px-1.5 text-xs justify-center">
                                {conversation.unreadCount}
                            </Badge>
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

// Message bubble
function MessageBubble({ message, isOwn }: { message: Message; isOwn: boolean }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className={cn("flex", isOwn ? "justify-end" : "justify-start")}
        >
            <div className={cn(
                "max-w-[70%] px-4 py-2 rounded-2xl",
                isOwn
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : "bg-muted rounded-bl-sm"
            )}>
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                <div className={cn(
                    "flex items-center gap-1 mt-1 text-[10px]",
                    isOwn ? "justify-end text-primary-foreground/70" : "text-muted-foreground"
                )}>
                    <span>{formatMessageTime(message.timestamp)}</span>
                    {isOwn && (
                        message.status === 'read'
                            ? <CheckCheck className="h-3 w-3 text-blue-400" />
                            : <Check className="h-3 w-3" />
                    )}
                </div>
            </div>
        </motion.div>
    );
}

// Chat view
function ChatView({
    conversation,
    onBack,
    canSendMessages,
}: {
    conversation: Conversation;
    onBack: () => void;
    canSendMessages: boolean;
}) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const currentUserId = 'current';

    const title = getConversationTitle(conversation, currentUserId);
    const online = isOnline(conversation, currentUserId);

    useEffect(() => {
        const loadMessages = async () => {
            setIsLoading(true);
            await new Promise(r => setTimeout(r, 300));
            setMessages(generateMockMessages(conversation.id));
            setIsLoading(false);
        };
        loadMessages();
    }, [conversation.id]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = () => {
        if (!newMessage.trim()) return;

        const msg: Message = {
            id: `new-${Date.now()}`,
            conversationId: conversation.id,
            senderId: currentUserId,
            content: newMessage.trim(),
            type: 'text',
            status: 'sending',
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, msg]);
        setNewMessage('');

        // Simulate delivery
        setTimeout(() => {
            setMessages(prev => prev.map(m =>
                m.id === msg.id ? { ...m, status: 'delivered' } : m
            ));
        }, 500);
    };

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center gap-3 p-4 border-b">
                <Button variant="ghost" size="icon" onClick={onBack} className="md:hidden">
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <Avatar className="h-10 w-10">
                    <AvatarImage src={getConversationPhoto(conversation, currentUserId)} />
                    <AvatarFallback>{title[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                    <p className="font-semibold">{title}</p>
                    <p className="text-xs text-muted-foreground">
                        {online ? (
                            <span className="text-green-500">Online</span>
                        ) : (
                            'Last seen recently'
                        )}
                    </p>
                </div>
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon">
                        <Phone className="h-5 w-5" />
                    </Button>
                    <Button variant="ghost" size="icon">
                        <Video className="h-5 w-5" />
                    </Button>
                    <Button variant="ghost" size="icon">
                        <Info className="h-5 w-5" />
                    </Button>
                </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
                <div className="space-y-3">
                    {isLoading ? (
                        Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className={cn("flex", i % 2 === 0 ? "justify-start" : "justify-end")}>
                                <Skeleton className={cn("h-12 rounded-2xl", i % 2 === 0 ? "w-48" : "w-40")} />
                            </div>
                        ))
                    ) : (
                        messages.map(msg => (
                            <MessageBubble
                                key={msg.id}
                                message={msg}
                                isOwn={msg.senderId === currentUserId}
                            />
                        ))
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </ScrollArea>

            {/* Input */}
            <div className="p-4 border-t">
                {canSendMessages ? (
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon">
                            <Paperclip className="h-5 w-5" />
                        </Button>
                        <Input
                            placeholder="Type a message..."
                            value={newMessage}
                            onChange={e => setNewMessage(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleSend()}
                            className="flex-1"
                        />
                        <Button variant="ghost" size="icon">
                            <Smile className="h-5 w-5" />
                        </Button>
                        <Button onClick={handleSend} disabled={!newMessage.trim()}>
                            <Send className="h-5 w-5" />
                        </Button>
                    </div>
                ) : (
                    <Link href="/pricing" className="block">
                        <div className="flex items-center justify-center gap-3 p-3 rounded-lg bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/20 hover:bg-violet-500/20 transition-colors cursor-pointer">
                            <MessageSquare className="h-5 w-5 text-violet-600" />
                            <p className="text-sm font-medium text-violet-700 dark:text-violet-400">
                                Upgrade to Sprout+ to send messages
                            </p>
                            <Badge className="bg-violet-600 text-white">Upgrade</Badge>
                        </div>
                    </Link>
                )}
            </div>
        </div>
    );
}

// Main messages page
export default function MessagesPage() {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [selectedConv, setSelectedConv] = useState<Conversation | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const { canUseFeature } = useSubscription();

    // Check if user can send messages
    const canSendMessages = canUseFeature('direct_messages');

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            await new Promise(r => setTimeout(r, 500));
            setConversations(generateMockConversations());
            setIsLoading(false);
        };
        load();
    }, []);

    const filteredConversations = conversations.filter(conv => {
        if (!searchQuery) return true;
        const title = getConversationTitle(conv, 'current').toLowerCase();
        return title.includes(searchQuery.toLowerCase());
    });

    const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

    return (
        <div className="h-[calc(100vh-8rem)] flex rounded-xl border overflow-hidden">
            {/* Sidebar */}
            <div className={cn(
                "w-full md:w-80 lg:w-96 flex flex-col border-r bg-background",
                selectedConv && "hidden md:flex"
            )}>
                {/* Header */}
                <div className="p-4 border-b">
                    <div className="flex items-center justify-between mb-4">
                        <h1 className="text-xl font-bold flex items-center gap-2">
                            <MessageSquare className="h-5 w-5" />
                            Messages
                            {totalUnread > 0 && (
                                <Badge variant="secondary">{totalUnread}</Badge>
                            )}
                        </h1>
                        <Button size="icon" variant="ghost">
                            <Edit className="h-5 w-5" />
                        </Button>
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

                {/* Conversations list */}
                <ScrollArea className="flex-1">
                    <div className="p-2">
                        {isLoading ? (
                            Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-3 p-3">
                                    <Skeleton className="h-12 w-12 rounded-full" />
                                    <div className="flex-1">
                                        <Skeleton className="h-4 w-32 mb-2" />
                                        <Skeleton className="h-3 w-48" />
                                    </div>
                                </div>
                            ))
                        ) : filteredConversations.length > 0 ? (
                            filteredConversations.map(conv => (
                                <ConversationItem
                                    key={conv.id}
                                    conversation={conv}
                                    isSelected={selectedConv?.id === conv.id}
                                    onClick={() => setSelectedConv(conv)}
                                />
                            ))
                        ) : (
                            <div className="py-12 text-center text-muted-foreground">
                                No conversations found
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </div>

            {/* Chat area */}
            <div className={cn(
                "flex-1 flex flex-col bg-muted/30",
                !selectedConv && "hidden md:flex"
            )}>
                {selectedConv ? (
                    <ChatView
                        conversation={selectedConv}
                        onBack={() => setSelectedConv(null)}
                        canSendMessages={canSendMessages}
                    />
                ) : (
                    <div className="flex-1 flex items-center justify-center text-center">
                        <div>
                            <MessageSquare className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
                            <h3 className="text-lg font-medium mb-2">Select a conversation</h3>
                            <p className="text-muted-foreground">
                                Choose a conversation from the sidebar to start chatting
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
