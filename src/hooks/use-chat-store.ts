
import { create } from 'zustand';

interface ChatState {
  activeChatId: string | null;
  isChatOpen: boolean;
  totalUnreadCount: number;
  setActiveChatId: (chatId: string | null) => void;
  openChat: () => void; // Opens the widget without a specific chat
  openChatWithId: (chatId: string) => void; // Opens widget and sets a chat
  closeChat: () => void;
  setTotalUnreadCount: (count: number) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  activeChatId: null,
  isChatOpen: false,
  totalUnreadCount: 0,
  setActiveChatId: (chatId) => set({ activeChatId: chatId }),
  openChat: () => set({ isChatOpen: true }),
  openChatWithId: (chatId) => set({ activeChatId: chatId, isChatOpen: true }),
  closeChat: () => set({ isChatOpen: false, activeChatId: null }),
  setTotalUnreadCount: (count) => set({ totalUnreadCount: count }),
}));

