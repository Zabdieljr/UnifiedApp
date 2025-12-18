
'use client';

import { X } from 'lucide-react';
import { Button } from '../ui/button';
import { ConversationList } from './conversation-list';
import { ConversationWindow } from './conversation-window';
import { useChatStore } from '@/hooks/use-chat-store';

export function ChatWidget({ onClose }: { onClose: () => void }) {
  const { activeChatId, setActiveChatId } = useChatStore();

  return (
    <>
      <header className="flex items-center justify-between p-4 border-b">
        <h2 className="text-lg font-semibold">Conversations</h2>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close chat">
          <X className="h-5 w-5" />
        </Button>
      </header>
      <div className="flex-1 flex overflow-hidden">
        <aside className="w-1/3 border-r overflow-y-auto">
          <ConversationList />
        </aside>
        <main className="w-2/3 flex flex-col">
          {activeChatId ? (
            <ConversationWindow key={activeChatId} chatId={activeChatId} />
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              Select a conversation to start chatting.
            </div>
          )}
        </main>
      </div>
    </>
  );
}

