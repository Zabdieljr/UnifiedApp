'use client';

import { useRTDBValue } from '@/hooks/use-rtdb';
import { useUser } from '@/firebase';
import { useChatStore } from '@/hooks/use-chat-store';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { cn } from '@/lib/utils';
import { Skeleton } from '../ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from '../ui/button';
import { MoreHorizontal, Trash2, Check, CheckCheck, Image as ImageIcon, Mic, FileText } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { clearChatAction } from '@/app/actions/chat-actions';
import { useToast } from '@/hooks/use-toast';
import { format, isToday, isYesterday } from 'date-fns';
import { motion } from 'framer-motion';
import { getIdTokenOrThrow } from '@/firebase/id-token';

function ClearChatDialog({ chatId, onClear }: { chatId: string, onClear: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
          <Trash2 className="mr-2 h-4 w-4" />
          <span>Delete Chat</span>
        </DropdownMenuItem>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete all messages in this conversation. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onClear} className="bg-destructive hover:bg-destructive/90">
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface ConversationListProps {
  searchQuery?: string;
}

export function ConversationList({ searchQuery = '' }: ConversationListProps) {
  const { user } = useUser();
  const { data: chatIds, isLoading: isLoadingIds } = useRTDBValue<Record<string, boolean>>(`userChats/${user?.uid}`);

  const chatRooms = Object.keys(chatIds || {});

  return (
    <div className="divide-y divide-border/50">
      {isLoadingIds ? (
        Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-48" />
            </div>
            <Skeleton className="h-3 w-12" />
          </div>
        ))
      ) : chatRooms.length > 0 ? (
        chatRooms.map((chatId, index) => (
          <ConversationItem
            key={chatId}
            chatId={chatId}
            searchQuery={searchQuery}
            index={index}
          />
        ))
      ) : (
        <div className="text-center py-12 px-4">
          <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
            <svg className="w-8 h-8 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <p className="text-muted-foreground font-medium">No conversations yet</p>
          <p className="text-sm text-muted-foreground/70 mt-1">Start chatting from a user's profile</p>
        </div>
      )}
    </div>
  );
}

function ConversationItem({ chatId, searchQuery = '', index }: { chatId: string; searchQuery?: string; index: number }) {
  const { user } = useUser();
  const { activeChatId, setActiveChatId } = useChatStore();
  const { data: chatRoom, isLoading } = useRTDBValue<any>(`chatRooms/${chatId}`);
  const { toast } = useToast();

  const unreadCount = chatRoom?.unreadCounts?.[user?.uid || ''] || 0;
  const otherParticipantId = chatRoom ? Object.keys(chatRoom.participantIds).find(id => id !== user?.uid) : null;
  const { data: presence } = useRTDBValue<any>(otherParticipantId ? `presence/${otherParticipantId}` : null);
  const isOnline = presence?.isOnline;

  if (isLoading || !chatRoom) {
    return (
      <div className="flex items-center gap-3 p-3">
        <Skeleton className="h-12 w-12 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-48" />
        </div>
      </div>
    );
  }

  if (!otherParticipantId) return null;

  const otherParticipant = chatRoom.participants?.[otherParticipantId];
  const lastMessage = chatRoom.lastMessage || 'No messages yet...';
  const lastMessageTime = chatRoom.updatedAt;

  // Filter by search query
  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    const participantName = (otherParticipant?.displayName || '').toLowerCase();
    const messageContent = lastMessage.toLowerCase();

    if (!participantName.includes(query) && !messageContent.includes(query)) {
      return null;
    }
  }

  const getInitials = (name: string) => {
    if (!name) return '?';
    const names = name.split(' ');
    return names.length > 1 ? `${names[0][0]}${names[names.length - 1][0]}` : name.substring(0, 2);
  };

  const formatTime = (timestamp: number | null | undefined) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    if (isToday(date)) return format(date, 'h:mm a');
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MM/dd/yy');
  };

  const handleClearChat = async () => {
    const result = await clearChatAction(await getIdTokenOrThrow(), chatId);
    if (result.error) {
      toast({ variant: 'destructive', title: 'Error', description: result.error });
    } else {
      toast({ title: 'Chat Deleted', description: 'All messages have been removed.' });
    }
  };

  // Detect message type from last message
  const getMessagePreview = () => {
    if (lastMessage.startsWith('📎')) {
      const fileName = lastMessage.replace('📎 ', '');
      if (fileName.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
        return (
          <span className="flex items-center gap-1">
            <ImageIcon className="h-3.5 w-3.5" />
            Photo
          </span>
        );
      }
      if (fileName.match(/\.(mp3|wav|ogg|m4a)$/i) || fileName.includes('Voice')) {
        return (
          <span className="flex items-center gap-1">
            <Mic className="h-3.5 w-3.5" />
            Voice message
          </span>
        );
      }
      return (
        <span className="flex items-center gap-1">
          <FileText className="h-3.5 w-3.5" />
          {fileName}
        </span>
      );
    }
    return lastMessage;
  };

  const isActive = activeChatId === chatId;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: index * 0.05 }}
      className={cn(
        'group relative transition-colors cursor-pointer',
        isActive
          ? 'bg-emerald-50 dark:bg-emerald-950/30'
          : 'hover:bg-muted/50 active:bg-muted'
      )}
    >
      <button
        onClick={() => setActiveChatId(chatId)}
        className="w-full text-left flex items-center gap-3 p-3 min-h-[72px]"
      >
        {/* Avatar with Online Indicator */}
        <div className="relative flex-shrink-0">
          <Avatar className="h-12 w-12">
            <AvatarImage src={otherParticipant?.photoURL} />
            <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-teal-500 text-white font-semibold">
              {getInitials(otherParticipant?.displayName)}
            </AvatarFallback>
          </Avatar>
          {isOnline && (
            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-background rounded-full" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className={cn(
              'font-semibold truncate',
              unreadCount > 0 ? 'text-foreground' : 'text-foreground'
            )}>
              {otherParticipant?.displayName || 'Unknown User'}
            </p>
            <span className={cn(
              'text-xs flex-shrink-0',
              unreadCount > 0 ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-muted-foreground'
            )}>
              {formatTime(lastMessageTime)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 mt-0.5">
            <p className={cn(
              'text-sm truncate flex-1',
              unreadCount > 0
                ? 'text-foreground font-medium'
                : 'text-muted-foreground'
            )}>
              {/* Read Status for sent messages */}
              {unreadCount === 0 && (
                <CheckCheck className="inline h-4 w-4 mr-1 text-blue-500" />
              )}
              {getMessagePreview()}
            </p>

            {/* Unread Badge */}
            {unreadCount > 0 && (
              <span className="flex-shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center justify-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </div>
        </div>
      </button>

      {/* Options Menu */}
      <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-muted">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>Archive</DropdownMenuItem>
            <DropdownMenuItem>Mute</DropdownMenuItem>
            <DropdownMenuItem>Pin</DropdownMenuItem>
            <ClearChatDialog chatId={chatId} onClear={handleClearChat} />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.div>
  );
}
