'use client';

import { useState, useEffect } from 'react';
import { useRTDBValue } from '@/hooks/use-rtdb';

/**
 * Returns the total unread message count across all chats for a user.
 */
export function useTotalUnreadCount(userId?: string): number {
    const { data: chatIds } = useRTDBValue<Record<string, boolean>>(userId ? `userChats/${userId}` : null);
    const { data: allChatRooms } = useRTDBValue<any>('chatRooms');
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
