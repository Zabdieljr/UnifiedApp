
'use server';

import admin, { adminDb, adminRtdb, adminStorage } from '@/lib/firebase/admin-app';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { serverTimestamp } from 'firebase/database';

const chatActionSchema = z.object({
  currentUserId: z.string().min(1),
  targetUserId: z.string().min(1),
});

export async function getOrCreateChat(values: z.infer<typeof chatActionSchema>): Promise<{ chatId?: string; error?: string }> {
  const validated = chatActionSchema.safeParse(values);
  if (!validated.success) {
    return { error: 'Invalid user IDs provided.' };
  }

  const { currentUserId, targetUserId } = validated.data;
  if (currentUserId === targetUserId) {
    return { error: 'Cannot create a chat with yourself.' };
  }

  // Generate a consistent, predictable chat room ID
  const chatId = [currentUserId, targetUserId].sort().join('_');

  try {
    const chatRoomRef = adminRtdb.ref(`chatRooms/${chatId}`);
    const snapshot = await chatRoomRef.get();

    if (snapshot.exists()) {
      // Chat room already exists
      return { chatId };
    }

    // Chat room doesn't exist, so create it
    const [currentUserSnap, targetUserSnap] = await Promise.all([
      adminDb.collection('users').doc(currentUserId).get(),
      adminDb.collection('users').doc(targetUserId).get()
    ]);

    if (!currentUserSnap.exists || !targetUserSnap.exists) {
      return { error: 'One or both users could not be found.' };
    }
    const currentUserData = currentUserSnap.data();
    const targetUserData = targetUserSnap.data();

    // Create chat room metadata in RTDB
    const newChatRoomData = {
      participantIds: {
        [currentUserId]: true,
        [targetUserId]: true,
      },
      participants: {
        [currentUserId]: {
          displayName: currentUserData?.displayName || 'Unknown User',
          photoURL: currentUserData?.photoURL || null,
        },
        [targetUserId]: {
          displayName: targetUserData?.displayName || 'Unknown User',
          photoURL: targetUserData?.photoURL || null,
        }
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await chatRoomRef.set(newChatRoomData);

    // Update the user-to-chat index for both users
    await adminRtdb.ref(`userChats/${currentUserId}/${chatId}`).set(true);
    await adminRtdb.ref(`userChats/${targetUserId}/${chatId}`).set(true);

    return { chatId };
  } catch (error: any) {
    console.error('Error creating or getting chat room:', error);
    return { error: `Failed to create chat room: ${error.message}` };
  }
}


export async function clearChatAction(chatId: string): Promise<{ success?: boolean, error?: string }> {
  if (!chatId) {
    return { error: 'Chat ID is required.' };
  }
  try {
    const messagesRef = adminRtdb.ref(`chats/${chatId}/messages`);
    await messagesRef.remove();

    const chatRoomRef = adminRtdb.ref(`chatRooms/${chatId}`);
    await chatRoomRef.update({
      lastMessage: null,
      updatedAt: serverTimestamp()
    });

    return { success: true };
  } catch (error: any) {
    console.error(`Error clearing chat ${chatId}:`, error);
    return { error: `Failed to clear chat: ${error.message}` };
  }
}


const reactionSchema = z.object({
  chatId: z.string(),
  messageId: z.string(),
  userId: z.string(),
  reaction: z.string(), // e.g., '👍'
});

export async function addReactionToMessageAction(values: z.infer<typeof reactionSchema>) {
  const validated = reactionSchema.safeParse(values);
  if (!validated.success) {
    return { error: 'Invalid reaction data' };
  }

  const { chatId, messageId, userId, reaction } = validated.data;

  try {
    const reactionPath = `chats/${chatId}/messages/${messageId}/reactions/${reaction}/${userId}`;
    const reactionRef = adminRtdb.ref(reactionPath);

    // This is a toggle logic. If the reaction exists, it's removed. If not, it's added.
    const snapshot = await reactionRef.get();
    if (snapshot.exists()) {
      await reactionRef.remove();
    } else {
      await reactionRef.set(true);
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error adding reaction:", error);
    return { error: `Failed to add reaction: ${error.message}` };
  }
}

interface SendMessageParams {
  chatId: string;
  userId: string;
  content: string;
  type?: 'text' | 'image' | 'video' | 'file' | 'audio';
  fileUrl?: string;
  fileName?: string;
  replyToId?: string;
}

export async function sendMessageAction({ chatId, userId, content, type = 'text', fileUrl, fileName, replyToId }: SendMessageParams) {
  try {
    const messageRef = adminRtdb.ref(`chats/${chatId}/messages`).push();

    const messageData: any = {
      senderId: userId,
      content: content.trim(),
      timestamp: admin.database.ServerValue.TIMESTAMP,
      type,
      readBy: { [userId]: true }
    };

    if (fileUrl) messageData.fileUrl = fileUrl;
    if (fileName) messageData.fileName = fileName;
    if (replyToId) messageData.replyToId = replyToId;

    await messageRef.set(messageData);

    // Update chat room's last message and updatedAt
    await adminRtdb.ref(`chatRooms/${chatId}`).update({
      lastMessage: {
        senderId: userId,
        content: content.trim(),
        timestamp: admin.database.ServerValue.TIMESTAMP,
        type,
      },
      updatedAt: admin.database.ServerValue.TIMESTAMP,
    });

    revalidatePath(`/chat/${chatId}`);
    return { success: true };
  } catch (error: any) {
    console.error("Error sending message:", error);
    return { error: `Failed to send message: ${error.message}` };
  }
}

const deleteMessageSchema = z.object({
  chatId: z.string(),
  messageId: z.string(),
  userId: z.string(),
});

export async function deleteMessageAction(values: z.infer<typeof deleteMessageSchema>) {
  const validated = deleteMessageSchema.safeParse(values);
  if (!validated.success) {
    return { error: 'Invalid data for message deletion.' };
  }

  const { chatId, messageId, userId } = validated.data;

  try {
    const messageRef = adminRtdb.ref(`chats/${chatId}/messages/${messageId}`);
    const snapshot = await messageRef.get();

    if (!snapshot.exists()) {
      return { error: 'Message not found.' };
    }

    const messageData = snapshot.val();

    if (messageData.senderId !== userId) {
      return { error: 'You can only delete your own messages.' };
    }

    // If there's a file, delete it from storage
    if (messageData.fileUrl) {
      try {
        // Correctly extract file path from URL
        const decodedUrl = decodeURIComponent(messageData.fileUrl);
        const pathName = new URL(decodedUrl).pathname;
        const filePath = pathName.substring(pathName.indexOf('/o/') + 3);
        await adminStorage.file(filePath).delete();
      } catch (storageError: any) {
        // Log the error but don't block message deletion if file deletion fails
        console.error(`Failed to delete file from storage: ${messageData.fileUrl}`, storageError);
      }
    }

    await messageRef.remove();

    return { success: true };
  } catch (error: any) {
    console.error("Error deleting message:", error);
    return { error: `Failed to delete message: ${error.message}` };
  }
}

