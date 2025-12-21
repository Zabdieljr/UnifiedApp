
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
} from "@/components/ui/dropdown-menu"
import { Button } from '../ui/button';
import { MoreHorizontal, Trash2 } from 'lucide-react';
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
} from "@/components/ui/alert-dialog"
import { clearChatAction } from '@/app/actions/chat-actions';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '../ui/badge';


function ClearChatDialog({ chatId, onClear }: { chatId: string, onClear: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
          <Trash2 className="mr-2 h-4 w-4" />
          <span>Clear Chat</span>
        </DropdownMenuItem>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete all messages in this conversation. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onClear} className="bg-destructive hover:bg-destructive/90">
            Clear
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
    <div className="p-2 space-y-1">
      {isLoadingIds ? (
        Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-2">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="space-y-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        ))
      ) : chatRooms.length > 0 ? (
        chatRooms.map(chatId => <ConversationItem key={chatId} chatId={chatId} searchQuery={searchQuery} />)
      ) : (
        <p className="text-sm text-center text-muted-foreground p-4">No conversations yet. Start a chat from a user's profile.</p>
      )}
    </div>
  );
}

function ConversationItem({ chatId, searchQuery = '' }: { chatId: string; searchQuery?: string }) {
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
      <div className="flex items-center gap-3 p-2">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="space-y-1">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
      </div>
    );
  }

  if (!otherParticipantId) return null;

  const otherParticipant = chatRoom.participants?.[otherParticipantId];
  const lastMessage = chatRoom.lastMessage || 'No messages yet...';

  // Filter by search query - match participant name or last message
  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    const participantName = (otherParticipant?.displayName || '').toLowerCase();
    const messageContent = lastMessage.toLowerCase();

    if (!participantName.includes(query) && !messageContent.includes(query)) {
      return null; // Hide this conversation
    }
  }

  const getInitials = (name: string) => {
    const names = name.split(' ');
    return names.length > 1 ? `${names[0][0]}${names[names.length - 1][0]}` : name.substring(0, 2);
  };

  const handleClearChat = async () => {
    const result = await clearChatAction(chatId);
    if (result.error) {
      toast({ variant: 'destructive', title: 'Error', description: result.error });
    } else {
      toast({ title: 'Chat Cleared', description: 'All messages have been removed.' });
    }
  };

  return (
    <div className={cn(
      'group relative w-full text-left flex items-center gap-3 p-2 rounded-md transition-colors',
      activeChatId === chatId ? 'bg-primary/10' : 'hover:bg-muted'
    )}>
      <button onClick={() => setActiveChatId(chatId)} className="flex-1 flex items-center gap-3">
        <div className="relative">
          <Avatar>
            <AvatarImage src={otherParticipant?.photoURL} />
            <AvatarFallback>{otherParticipant ? getInitials(otherParticipant.displayName) : '?'}</AvatarFallback>
          </Avatar>
          {isOnline && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-card rounded-full" />}
        </div>
        <div className="flex-1 truncate">
          <p className="font-semibold text-sm truncate">{otherParticipant?.displayName || 'Unknown User'}</p>
          <p className={cn("text-xs truncate", unreadCount > 0 ? "text-primary font-bold" : "text-muted-foreground")}>{lastMessage}</p>
        </div>
        {unreadCount > 0 && (
          <Badge className="h-5 w-5 flex items-center justify-center p-0">{unreadCount}</Badge>
        )}
      </button>
      <div className="absolute right-1 top-1/2 -translate-y-1/2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <ClearChatDialog chatId={chatId} onClear={handleClearChat} />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

