
'use server';

import admin, { adminDb, adminRtdb, adminStorage } from '@/lib/firebase/admin-app';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { serverTimestamp } from 'firebase/database';
import { requireUser, requirePermission } from '@/lib/security/require-auth';
import { createNotificationAction } from '@/lib/notifications/create-notification';

/** SECURITY: the verified caller must be a participant of the chat room. */
async function requireChatParticipant(idToken: string, chatId: string): Promise<{ uid: string; role: string; participantIds: Record<string, boolean> } | { error: string }> {
  const caller = await requireUser(idToken);
  if ('error' in caller) return caller;
  if (!chatId) return { error: 'Chat ID is required.' };
  const snap = await adminRtdb.ref(`chatRooms/${chatId}/participantIds`).get();
  const participantIds = (snap.val() || {}) as Record<string, boolean>;
  if (!participantIds[caller.uid] && caller.role !== 'Admin') return { error: 'Permission denied.' };
  return { ...caller, participantIds };
}

const chatActionSchema = z.object({
  targetUserId: z.string().min(1),
  /** Only staff (CRM edit) may open a chat on behalf of someone else, e.g. advisor <-> client. */
  currentUserId: z.string().min(1).optional(),
});

export async function getOrCreateChat(idToken: string, values: z.infer<typeof chatActionSchema>): Promise<{ chatId?: string; error?: string }> {
  const caller = await requireUser(idToken);
  if ('error' in caller) return { error: caller.error };

  const validated = chatActionSchema.safeParse(values);
  if (!validated.success) {
    return { error: 'Invalid user IDs provided.' };
  }

  const { targetUserId } = validated.data;
  let currentUserId = caller.uid;
  if (validated.data.currentUserId && validated.data.currentUserId !== caller.uid) {
    const staff = await requirePermission(idToken, 'CRM', 'edit');
    if ('error' in staff) return { error: 'Permission denied.' };
    currentUserId = validated.data.currentUserId;
  }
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


export async function clearChatAction(idToken: string, chatId: string): Promise<{ success?: boolean, error?: string }> {
  const caller = await requireChatParticipant(idToken, chatId);
  if ('error' in caller) return { error: caller.error };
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
  // Emoji only: it becomes a database path segment, so no '/', '.', '#', '$', '[', ']'
  reaction: z.string().min(1).max(16).regex(/^[^/.#$\[\]]+$/),
});

export async function addReactionToMessageAction(idToken: string, values: z.infer<typeof reactionSchema>) {
  const validated = reactionSchema.safeParse(values);
  if (!validated.success) {
    return { error: 'Invalid reaction data' };
  }

  const { chatId, messageId, reaction } = validated.data;
  const caller = await requireChatParticipant(idToken, chatId);
  if ('error' in caller) return { error: caller.error };
  const userId = caller.uid;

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
  content: string;
  type?: 'text' | 'image' | 'video' | 'file' | 'audio';
  fileUrl?: string;
  fileName?: string;
  replyToId?: string;
}

export async function sendMessageAction(idToken: string, { chatId, content, type = 'text', fileUrl, fileName, replyToId }: SendMessageParams) {
  const caller = await requireChatParticipant(idToken, chatId);
  if ('error' in caller) return { error: caller.error };
  const userId = caller.uid;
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
});

export async function deleteMessageAction(idToken: string, values: z.infer<typeof deleteMessageSchema>) {
  const validated = deleteMessageSchema.safeParse(values);
  if (!validated.success) {
    return { error: 'Invalid data for message deletion.' };
  }

  const { chatId, messageId } = validated.data;
  const caller = await requireChatParticipant(idToken, chatId);
  if ('error' in caller) return { error: caller.error };
  const userId = caller.uid;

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

/**
 * Notify the other participant(s) of a chat that the caller sent a message.
 * The sender is the verified caller; recipients come from the chat room, never the client.
 */
export async function notifyChatMessageAction(idToken: string, chatId: string, preview: string): Promise<{ success?: boolean; error?: string }> {
  const caller = await requireChatParticipant(idToken, chatId);
  if ('error' in caller) return { error: caller.error };
  try {
    const senderSnap = await adminDb.collection('users').doc(caller.uid).get();
    const sender = senderSnap.data() ?? {};
    const text = String(preview ?? '').trim();
    const short = text.length > 50 ? `${text.substring(0, 50)}...` : text;
    const recipients = Object.keys(caller.participantIds).filter(id => id !== caller.uid);
    await Promise.all(recipients.map(recipientId => createNotificationAction({
      userId: recipientId,
      type: 'message',
      priority: 'medium',
      title: 'New Message',
      message: `${sender.displayName || 'Someone'} sent you a message: "${short}"`,
      actorId: caller.uid,
      actorName: sender.displayName || undefined,
      actorPhotoURL: sender.photoURL || undefined,
      actionUrl: '/messages',
    })));
    return { success: true };
  } catch (error: any) {
    console.error('[notifyChatMessageAction] Error:', error);
    return { error: error.message };
  }
}
