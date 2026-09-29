
'use client';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Trash2, UserSearch, ShieldAlert, Send, MessageSquare, User } from 'lucide-react';
import { EditUserDialog } from '@/components/edit-user-dialog';
import { UserData } from './users-table';
import { DeleteUserDialog } from './delete-user-dialog';
import Link from 'next/link';
import { useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { getOrCreateChat } from '@/app/actions/chat-actions';
import { useChatStore } from '@/hooks/use-chat-store';
import { getIdTokenOrThrow } from '@/firebase/id-token';


interface UserActionsMenuProps {
  user: UserData;
}

export function UserActionsMenu({ user }: UserActionsMenuProps) {
  const { user: currentUser } = useUser();
  const { toast } = useToast();
  const { openChatWithId } = useChatStore();

  const isAtRisk = user.tags?.includes('At-Risk');
  const hasSecurityFlag = user.securityFlag;

  const handleStartChat = async () => {
    if (!currentUser || !user) return;

    if (currentUser.uid === user.uid) {
      toast({ variant: 'destructive', title: 'Error', description: 'You cannot start a chat with yourself.' });
      return;
    }

    const result = await getOrCreateChat(await getIdTokenOrThrow(), { targetUserId: user.uid });
    if (result.error) {
      toast({ variant: 'destructive', title: 'Chat Error', description: result.error });
    } else if (result.chatId) {
      openChatWithId(result.chatId);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link href={`/users/${user.uid}`}>
            <User className="mr-2 h-4 w-4" />
            <span>View Profile</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
          <EditUserDialog userToEdit={user} />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleStartChat}>
          <MessageSquare className="mr-2 h-4 w-4" />
          <span>Start Chat</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuLabel>AI Actions</DropdownMenuLabel>

        <DropdownMenuItem asChild>
          <Link href={`/users/analysis?userId=${user.uid}`}>
            <UserSearch className="mr-2 h-4 w-4" />
            <span>Run Behavior Analysis</span>
          </Link>
        </DropdownMenuItem>

        {hasSecurityFlag && (
          <DropdownMenuItem asChild>
            <Link href="/users/security" className="text-destructive focus:text-destructive">
              <ShieldAlert className="mr-2 h-4 w-4" />
              <span>Review Security</span>
            </Link>
          </DropdownMenuItem>
        )}

        {isAtRisk && (
          <DropdownMenuItem asChild>
            <Link href="/users/engagement">
              <Send className="mr-2 h-4 w-4" />
              <span>Re-engage User</span>
            </Link>
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:text-destructive focus:bg-destructive/10">
          <DeleteUserDialog uid={user.uid} userName={user.displayName || 'N/A'} />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

