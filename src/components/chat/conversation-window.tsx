'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useRTDBList, useRTDBValue } from '@/hooks/use-rtdb';
import { useUser } from '@/firebase';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Send, Loader2, Paperclip, Mic, FileText, Image as ImageIcon, X, CheckCircle, ChevronDown, Phone, Video, MoreVertical, ArrowLeft } from 'lucide-react';
import { getDatabase, ref, push, serverTimestamp, set, update, onDisconnect, get } from 'firebase/database';
import { getStorage, ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { format, isToday, isYesterday, isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { Badge } from '../ui/badge';
import Image from 'next/image';
import { AttachFileDialog } from './attach-file-dialog';
import { RecordVoiceDialog } from './record-voice-dialog';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { addReactionToMessageAction, deleteMessageAction } from '@/app/actions/chat-actions';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ChatBubble, DateSeparator, TypingIndicator } from './chat-bubble';
import { ChatWallpaper } from './chat-wallpaper';
import { motion, AnimatePresence } from 'framer-motion';
import { useChatStore } from '@/hooks/use-chat-store';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface Message {
  id: string;
  senderId: string;
  content: string;
  timestamp: number;
  type?: 'text' | 'image' | 'file' | 'audio';
  fileUrl?: string;
  fileName?: string;
  readBy?: Record<string, boolean>;
  reactions?: Record<string, Record<string, boolean>>;
}

interface UploadProgress {
  file: File;
  progress: number;
  status: 'uploading' | 'complete' | 'error';
  url?: string;
  error?: string;
}

const renderMessageContent = (msg: Message, isSentByMe: boolean) => {
  switch (msg.type) {
    case 'image':
      return (
        <Dialog>
          <DialogTrigger asChild>
            <div className="relative aspect-video w-full max-w-[200px] cursor-pointer overflow-hidden rounded-lg">
              <Image src={msg.fileUrl!} alt={msg.fileName || 'Chat image'} fill sizes="(max-width: 768px) 100vw, 200px" className="object-cover" />
            </div>
          </DialogTrigger>
          <DialogContent className="max-w-4xl p-2">
            <DialogHeader>
              <DialogTitle>Image Preview</DialogTitle>
              <DialogDescription>A larger view of the image sent in the chat.</DialogDescription>
            </DialogHeader>
            <div className="relative aspect-video w-full">
              <Image src={msg.fileUrl!} alt={msg.fileName || 'Chat image'} fill sizes="80vw" className="object-contain" />
            </div>
          </DialogContent>
        </Dialog>
      );
    case 'audio':
      return (
        <audio controls src={msg.fileUrl!} className="w-full max-w-[200px]">
          Your browser does not support the audio element.
        </audio>
      );
    case 'file':
      return (
        <a
          href={msg.fileUrl!}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            'flex items-center gap-2 p-2 rounded-md transition-colors',
            isSentByMe ? 'bg-white/10 hover:bg-white/20' : 'bg-muted hover:bg-muted/80'
          )}
        >
          <FileText className="h-5 w-5" />
          <span className="text-sm font-medium underline truncate max-w-[150px]">{msg.fileName || "View File"}</span>
        </a>
      );
    default:
      return <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{msg.content}</p>;
  }
};

export function ConversationWindow({ chatId }: { chatId: string }) {
  const { user } = useUser();
  const { setActiveChatId } = useChatStore();
  const [newMessage, setNewMessage] = useState('');
  const { data: messages, isLoading } = useRTDBList<Message>(`chats/${chatId}/messages`);
  const { data: chatRoom } = useRTDBValue<any>(`chatRooms/${chatId}`);
  const [isSending, setIsSending] = useState(false);
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  const otherParticipantId = chatRoom ? Object.keys(chatRoom.participantIds).find(id => id !== user?.uid) : null;
  const otherParticipant = otherParticipantId ? chatRoom.participants?.[otherParticipantId] : null;
  const { data: presence } = useRTDBValue<any>(otherParticipantId ? `presence/${otherParticipantId}` : null);
  const isOnline = presence?.isOnline;

  const isOtherUserTyping = otherParticipantId && chatRoom?.typing?.[otherParticipantId];

  // Group messages by date
  const groupedMessages = useMemo(() => {
    if (!messages || messages.length === 0) return [];

    const groups: { date: Date; messages: Message[] }[] = [];
    let currentDate: Date | null = null;
    let currentGroup: Message[] = [];

    messages.forEach((msg) => {
      const msgDate = msg.timestamp ? new Date(msg.timestamp) : new Date();

      if (!currentDate || !isSameDay(currentDate, msgDate)) {
        if (currentGroup.length > 0) {
          groups.push({ date: currentDate!, messages: currentGroup });
        }
        currentDate = msgDate;
        currentGroup = [msg];
      } else {
        currentGroup.push(msg);
      }
    });

    if (currentGroup.length > 0 && currentDate) {
      groups.push({ date: currentDate, messages: currentGroup });
    }

    return groups;
  }, [messages]);

  const updateTypingStatus = useCallback((isTyping: boolean) => {
    if (!user || !chatId) return;
    const db = getDatabase();
    const typingRef = ref(db, `chatRooms/${chatId}/typing/${user.uid}`);
    if (isTyping) {
      set(typingRef, true);
      onDisconnect(typingRef).remove();
    } else {
      set(typingRef, null);
    }
  }, [user, chatId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    updateTypingStatus(true);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      updateTypingStatus(false);
    }, 2000);
  };

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  useEffect(() => {
    scrollToBottom('auto');
  }, [messages, scrollToBottom]);

  // Handle scroll to show/hide scroll button
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement;
    const isNearBottom = target.scrollHeight - target.scrollTop - target.clientHeight < 100;
    setShowScrollButton(!isNearBottom);
  }, []);

  // Mark messages as read
  useEffect(() => {
    if (!user || !messages || messages.length === 0) return;

    const db = getDatabase();
    const updates: Record<string, any> = {};

    messages.forEach(msg => {
      if (msg.senderId !== user.uid && !msg.readBy?.[user.uid]) {
        updates[`/chats/${chatId}/messages/${msg.id}/readBy/${user.uid}`] = true;
      }
    });

    if (Object.keys(updates).length > 0) {
      updates[`/chatRooms/${chatId}/unreadCounts/${user.uid}`] = null;
      update(ref(db), updates);
    }
  }, [messages, chatId, user]);

  const sendMessage = async (content: string, type: Message['type'] = 'text', fileUrl?: string, fileName?: string) => {
    if (!user || !otherParticipantId) return;
    setIsSending(true);
    updateTypingStatus(false);

    const db = getDatabase();
    const messageRef = ref(db, `chats/${chatId}/messages`);
    const chatRoomRef = ref(db, `chatRooms/${chatId}`);

    try {
      const newMessageRef = push(messageRef);
      const messageData: any = {
        senderId: user.uid,
        content: content.trim(),
        timestamp: serverTimestamp(),
        type,
        readBy: { [user.uid]: true }
      };

      if (fileUrl) messageData.fileUrl = fileUrl;
      if (fileName) messageData.fileName = fileName;

      await set(newMessageRef, messageData);

      const unreadCountRef = ref(db, `chatRooms/${chatId}/unreadCounts/${otherParticipantId}`);
      const unreadSnapshot = await get(unreadCountRef);
      const currentUnreadCount = unreadSnapshot.val() || 0;

      const chatRoomUpdates: Record<string, any> = {
        lastMessage: type === 'text' ? content.trim() : `📎 ${fileName || 'Attachment'}`,
        updatedAt: serverTimestamp(),
      };
      chatRoomUpdates[`unreadCounts/${otherParticipantId}`] = currentUnreadCount + 1;

      await update(chatRoomRef, chatRoomUpdates);

      if (type === 'text') setNewMessage('');
    } catch (error: any) {
      console.error('Failed to send message:', error);
      toast({
        variant: 'destructive',
        title: 'Send Error',
        description: error.message,
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleAttachments = (files: File[]) => {
    if (!user) return;

    const newUploads = files.map(file => ({ file, progress: 0, status: 'uploading' as const }));
    setUploads(prev => [...prev, ...newUploads]);

    newUploads.forEach(upload => {
      const storage = getStorage();
      const sRef = storageRef(storage, `chat/${user.uid}/${Date.now()}_${upload.file.name}`);
      const uploadTask = uploadBytesResumable(sRef, upload.file);

      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploads(prev => prev.map(u => u.file === upload.file ? { ...u, progress } : u));
        },
        (error) => {
          setUploads(prev => prev.map(u => u.file === upload.file ? { ...u, status: 'error', error: error.message } : u));
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          setUploads(prev => prev.map(u => u.file === upload.file ? { ...u, status: 'complete', url: downloadURL } : u));
          let type: Message['type'] = 'file';
          if (upload.file.type.startsWith('image/')) type = 'image';
          else if (upload.file.type.startsWith('audio/')) type = 'audio';
          await sendMessage(`Attached: ${upload.file.name}`, type, downloadURL, upload.file.name);
        }
      );
    });
  };

  const handleReaction = async (messageId: string, reaction: string) => {
    if (!user) return;
    const result = await addReactionToMessageAction({ chatId, messageId, userId: user.uid, reaction });
    if (result.error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not add reaction.' });
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!user) return;
    const result = await deleteMessageAction({ chatId, messageId, userId: user.uid });
    if (result.error) {
      toast({ variant: 'destructive', title: 'Delete Error', description: result.error });
    } else {
      toast({ title: 'Message Deleted' });
    }
  };

  const removeUpload = (fileToRemove: File) => {
    setUploads(prev => prev.filter(u => u.file !== fileToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    const contentToSend = newMessage;
    setNewMessage('');
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    updateTypingStatus(false);
    await sendMessage(contentToSend, 'text');
  };

  const getInitials = (name: string) => {
    if (!name) return '?';
    const names = name.split(' ');
    return names.length > 1 ? `${names[0][0]}${names[names.length - 1][0]}` : name.substring(0, 2);
  };

  const getStatusText = () => {
    if (isOtherUserTyping) return 'typing...';
    if (isOnline) return 'online';
    return 'offline';
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header - WhatsApp Style */}
      <header className="px-3 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-zinc-800 dark:to-zinc-900 text-white flex items-center gap-3 shrink-0 shadow-md z-10">
        {/* Back button - visible on mobile */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden text-white hover:bg-white/20 h-10 w-10"
          onClick={() => setActiveChatId(null)}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        {otherParticipant && (
          <>
            <Link href={`/profile/${otherParticipantId}`} className="flex items-center gap-3 flex-1 min-w-0">
              <div className="relative">
                <Avatar className="h-10 w-10 border-2 border-white/30">
                  <AvatarImage src={otherParticipant.photoURL} />
                  <AvatarFallback className="bg-white/20 text-white font-semibold">
                    {getInitials(otherParticipant.displayName)}
                  </AvatarFallback>
                </Avatar>
                {isOnline && (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-emerald-600 dark:border-zinc-800 rounded-full" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-white truncate">{otherParticipant.displayName}</p>
                <p className={cn(
                  'text-xs truncate',
                  isOtherUserTyping ? 'text-green-200 animate-pulse' : 'text-white/70'
                )}>
                  {getStatusText()}
                </p>
              </div>
            </Link>

            {/* Action Buttons */}
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 hidden sm:flex">
                <Video className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 hidden sm:flex">
                <Phone className="h-5 w-5" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-white hover:bg-white/20">
                    <MoreVertical className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href={`/profile/${otherParticipantId}`}>View Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem>Search</DropdownMenuItem>
                  <DropdownMenuItem>Mute Notifications</DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive">Clear Chat</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </>
        )}
      </header>

      {/* Messages Area */}
      <div className="flex-1 relative overflow-hidden">
        <ChatWallpaper />

        <ScrollArea
          className="h-full"
          ref={scrollAreaRef}
          onScrollCapture={handleScroll}
        >
          <div className="px-3 py-4 space-y-1 min-h-full">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : groupedMessages.length > 0 ? (
              <>
                {groupedMessages.map((group, groupIndex) => (
                  <div key={groupIndex}>
                    <DateSeparator date={group.date} />
                    {group.messages.map((msg, msgIndex) => {
                      const isSentByMe = msg.senderId === user?.uid;
                      const isReadByOther = isSentByMe && otherParticipantId && msg.readBy?.[otherParticipantId];
                      const showTail = msgIndex === group.messages.length - 1 ||
                        group.messages[msgIndex + 1]?.senderId !== msg.senderId;

                      return (
                        <div key={msg.id} className="mb-1">
                          <ChatBubble
                            content={renderMessageContent(msg, isSentByMe)}
                            timestamp={msg.timestamp}
                            isSentByMe={isSentByMe}
                            isRead={!!isReadByOther}
                            showTail={showTail}
                            reactions={msg.reactions}
                            onReact={(reaction) => handleReaction(msg.id, reaction)}
                            onDelete={isSentByMe ? () => handleDeleteMessage(msg.id) : undefined}
                            className={msg.reactions && Object.keys(msg.reactions).length > 0 ? 'mb-4' : ''}
                          />
                        </div>
                      );
                    })}
                  </div>
                ))}

                {/* Typing Indicator */}
                <AnimatePresence>
                  {isOtherUserTyping && (
                    <TypingIndicator name={otherParticipant?.displayName} />
                  )}
                </AnimatePresence>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-4">
                  <Send className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="text-muted-foreground">No messages yet</p>
                <p className="text-sm text-muted-foreground/70">Say hello to start the conversation!</p>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Scroll to Bottom FAB */}
        <AnimatePresence>
          {showScrollButton && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="absolute bottom-4 right-4"
            >
              <Button
                size="icon"
                className="rounded-full shadow-lg bg-background border hover:bg-muted h-10 w-10"
                onClick={() => scrollToBottom()}
              >
                <ChevronDown className="h-5 w-5" />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input Area - WhatsApp Style */}
      <div className="px-2 py-2 bg-muted/50 dark:bg-zinc-900/50 border-t shrink-0">
        {/* Upload Progress */}
        {uploads.length > 0 && (
          <div className="space-y-2 px-2 pb-2">
            {uploads.map((upload, index) => (
              <Card key={index} className="flex items-center p-2 gap-2 bg-background">
                <div className="relative h-10 w-10 flex-shrink-0 rounded-md overflow-hidden">
                  {upload.file.type.startsWith('image/') ? (
                    <Image src={URL.createObjectURL(upload.file)} alt={upload.file.name} fill sizes="40px" className="object-cover" />
                  ) : (
                    <div className="h-full w-full bg-muted flex items-center justify-center">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="text-sm font-medium truncate">{upload.file.name}</p>
                  {upload.status === 'uploading' && <Progress value={upload.progress} className="h-1" />}
                  {upload.status === 'complete' && <p className="text-xs text-green-600 flex items-center gap-1"><CheckCircle className="h-3 w-3" />Complete</p>}
                  {upload.status === 'error' && <p className="text-xs text-destructive truncate" title={upload.error}>Error</p>}
                </div>
                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeUpload(upload.file)}>
                  <X className="h-4 w-4" />
                </Button>
              </Card>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          {/* Attachment & Voice Buttons */}
          <div className="flex items-center">
            <AttachFileDialog onAttach={handleAttachments}>
              <Button type="button" variant="ghost" size="icon" className="h-10 w-10 rounded-full hover:bg-muted">
                <Paperclip className="h-5 w-5 text-muted-foreground" />
              </Button>
            </AttachFileDialog>
          </div>

          {/* Message Input */}
          <div className="flex-1 relative">
            <Input
              value={newMessage}
              onChange={handleInputChange}
              placeholder="Type a message"
              disabled={isSending}
              autoComplete="off"
              className="rounded-full bg-background border-0 shadow-sm pl-4 pr-12 py-5 text-[15px]"
            />
          </div>

          {/* Send / Mic Button */}
          {newMessage.trim() ? (
            <Button
              type="submit"
              size="icon"
              disabled={isSending}
              className="h-10 w-10 rounded-full bg-emerald-500 hover:bg-emerald-600 shadow-md"
            >
              {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            </Button>
          ) : (
            <RecordVoiceDialog chatId={chatId}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-10 w-10 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-md"
              >
                <Mic className="h-5 w-5" />
              </Button>
            </RecordVoiceDialog>
          )}
        </form>
      </div>
    </div>
  );
}
