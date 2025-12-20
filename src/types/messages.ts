'use client';

// ============================================
// Direct Messages Types
// ============================================

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface ChatParticipant {
    id: string;
    displayName: string;
    photoURL?: string;
    isOnline: boolean;
    lastSeen?: Date;
}

export interface Message {
    id: string;
    conversationId: string;
    senderId: string;
    content: string;
    type: 'text' | 'image' | 'file' | 'system';
    status: MessageStatus;
    timestamp: Date;
    replyTo?: string;
    attachments?: {
        url: string;
        name: string;
        type: string;
        size: number;
    }[];
    reactions?: {
        emoji: string;
        userId: string;
    }[];
    isEdited?: boolean;
    editedAt?: Date;
}

export interface Conversation {
    id: string;
    type: 'direct' | 'group';
    participants: ChatParticipant[];
    lastMessage?: Message;
    unreadCount: number;
    isPinned: boolean;
    isMuted: boolean;
    createdAt: Date;
    updatedAt: Date;

    // Group specific
    name?: string;
    photoURL?: string;
    adminIds?: string[];
}

export interface TypingIndicator {
    conversationId: string;
    userId: string;
    displayName: string;
    timestamp: Date;
}

// ============================================
// Helper Functions
// ============================================

export function formatMessageTime(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    if (days < 7) return `${days}d`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getConversationTitle(conv: Conversation, currentUserId: string): string {
    if (conv.type === 'group' && conv.name) return conv.name;
    const otherParticipants = conv.participants.filter(p => p.id !== currentUserId);
    return otherParticipants.map(p => p.displayName).join(', ') || 'Unknown';
}

export function getConversationPhoto(conv: Conversation, currentUserId: string): string | undefined {
    if (conv.type === 'group') return conv.photoURL;
    const other = conv.participants.find(p => p.id !== currentUserId);
    return other?.photoURL;
}

export function isOnline(conv: Conversation, currentUserId: string): boolean {
    if (conv.type === 'group') return false;
    const other = conv.participants.find(p => p.id !== currentUserId);
    return other?.isOnline ?? false;
}
