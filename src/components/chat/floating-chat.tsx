
'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { MessageSquare, CornerRightUp } from 'lucide-react';
import { ChatWidget } from './chat-widget';
import { AnimatePresence, motion } from 'framer-motion';
import { useChatStore } from '@/hooks/use-chat-store';
import { useUser } from '@/firebase';
import { useRTDBValue } from '@/hooks/use-rtdb';
import { Badge } from '../ui/badge';

function useTotalUnreadCount(userId?: string) {
  const { data: chatIds } = useRTDBValue<Record<string, boolean>>(userId ? `userChats/${userId}` : null);
  const { data: allChatRooms } = useRTDBValue<any>('chatRooms'); // Listen to the parent node
  const [totalUnread, setTotalUnread] = useState(0);

  useEffect(() => {
    if (!chatIds || !allChatRooms || !userId) {
      setTotalUnread(0);
      return;
    }

    let count = 0;
    Object.keys(chatIds).forEach(chatId => {
      const room = allChatRooms[chatId];
      if (room && room.unreadCounts && room.unreadCounts[userId]) {
        count += room.unreadCounts[userId];
      }
    });

    setTotalUnread(count);

  }, [chatIds, allChatRooms, userId]);

  return totalUnread;
}


export function FloatingChat() {
  const { user } = useUser();
  const { isChatOpen, openChat, closeChat } = useChatStore();
  const totalUnreadCount = useTotalUnreadCount(user?.uid);

  const handleToggle = () => {
    if (isChatOpen) {
      closeChat();
    } else {
      openChat();
    }
  };

  const bounceAnimation = {
    y: ["0%", "-10%", "0%"],
    transition: {
      duration: 1.5,
      repeat: Infinity,
      ease: "easeInOut",
    },
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className="w-[calc(100vw-2rem)] h-[calc(100vh-5rem)] sm:w-[700px] sm:h-[600px] bg-card border rounded-lg shadow-2xl flex flex-col"
          >
            <ChatWidget onClose={closeChat} />
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.5, type: 'spring', stiffness: 200, damping: 20 }}
        className="relative"
      >
        <motion.div animate={totalUnreadCount > 0 ? bounceAnimation : {}}>
            <Button
              size="icon"
              className="rounded-full w-14 h-14 shadow-lg"
              onClick={handleToggle}
              aria-label={isChatOpen ? 'Close chat' : 'Open chat'}
            >
              {isChatOpen ? <CornerRightUp className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
            </Button>
        </motion.div>
         {totalUnreadCount > 0 && !isChatOpen && (
            <Badge className="absolute -top-1 -right-1 h-6 w-6 flex items-center justify-center pointer-events-none">
                {totalUnreadCount}
            </Badge>
         )}
      </motion.div>
    </div>
  );
}

