import { useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { useRTDBList, useRTDBValue } from '@/hooks/use-rtdb';
import { useUser } from '@/firebase';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Send, Loader2, Video, Phone, MoreVertical, ArrowLeft, ChevronDown, CheckCircle, FileText, X, Reply } from 'lucide-react';
import { getDatabase, ref, push, serverTimestamp, set, update, onDisconnect, get } from 'firebase/database';
import { getStorage, ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import Image from 'next/image';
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
import { AttachmentPicker } from './attachment-picker';
import { AudioRecorder } from './audio-recorder';

// ... interfaces ...
interface Message {
  id: string;
  senderId: string;
  content: string;
  timestamp: number;
  type?: 'text' | 'image' | 'file' | 'audio' | 'video';
  fileUrl?: string;
  fileName?: string;
  readBy?: Record<string, boolean>;
  reactions?: Record<string, Record<string, boolean>>;
  replyToId?: string;
}

interface UploadProgress {
  file: File;
  progress: number;
  status: 'uploading' | 'complete' | 'error';
  url?: string;
  error?: string;
}

import { MediaViewer } from './media-viewer';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const renderMessageContent = (msg: Message, isSentByMe: boolean) => {
  switch (msg.type) {
    case 'image':
      return (
        <MediaViewer
          src={msg.fileUrl!}
          type="image"
          alt={msg.fileName}
          className="aspect-video w-full max-w-[280px]"
        />
      );
    case 'video':
      return (
        <MediaViewer
          src={msg.fileUrl!}
          type="video"
          alt={msg.fileName}
          className="aspect-video w-full max-w-[280px]"
        />
      );
    case 'audio':
      return (
        <div className="flex items-center gap-3 min-w-[200px] p-1">
          <div className="h-10 w-10 text-emerald-500 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center shrink-0">
            <div className="w-0 h-0 border-y-[6px] border-y-transparent border-l-[10px] border-l-current ml-1" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="h-1 bg-primary/20 rounded-full w-full overflow-hidden">
              <div className="h-full bg-primary w-1/3" />
            </div>
            <p className="text-[10px] text-muted-foreground mt-1 font-mono">Voice Message</p>
          </div>
          <audio src={msg.fileUrl!} className="hidden" />
        </div>
      );
    case 'file':
      return (
        <a
          href={msg.fileUrl!}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            'flex items-center gap-3 p-3 rounded-xl transition-all border group',
            isSentByMe ? 'bg-white/10 hover:bg-white/20 border-white/20' : 'bg-muted hover:bg-muted/80 border-transparent'
          )}
        >
          <div className="p-2 bg-background/50 rounded-lg group-hover:scale-105 transition-transform">
            <FileText className="h-5 w-5 opacity-70" />
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-medium truncate max-w-[180px]">{msg.fileName || "Attachment"}</p>
            <p className="text-[10px] opacity-70 uppercase tracking-wider">Document</p>
          </div>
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
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const { data: messages, isLoading } = useRTDBList<Message>(`chats/${chatId}/messages`);
  const { data: chatRoom } = useRTDBValue<any>(`chatRooms/${chatId}`);
  const [isSending, setIsSending] = useState(false);
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [isRecording, setIsRecording] = useState(false); // Mode toggle

  const [showScrollButton, setShowScrollButton] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null); // Hidden input

  const otherParticipantId = chatRoom ? Object.keys(chatRoom.participantIds).find(id => id !== user?.uid) : null;
  const otherParticipant = otherParticipantId ? chatRoom.participants?.[otherParticipantId] : null;
  const { data: presence } = useRTDBValue<any>(otherParticipantId ? `presence/${otherParticipantId}` : null);
  const isOnline = presence?.isOnline;

  const isOtherUserTyping = otherParticipantId && chatRoom?.typing?.[otherParticipantId];

  // Group messages logic ... (Same as before)
  const groupedMessages = useMemo(() => {
    if (!messages || messages.length === 0) return [];
    const groups: { date: Date; messages: Message[] }[] = [];
    let currentDate: Date | null = null;
    let currentGroup: Message[] = [];

    messages.forEach((msg) => {
      const msgDate = msg.timestamp ? new Date(msg.timestamp) : new Date();
      if (!currentDate || !isSameDay(currentDate, msgDate)) {
        if (currentGroup.length > 0) groups.push({ date: currentDate!, messages: currentGroup });
        currentDate = msgDate;
        currentGroup = [msg];
      } else {
        currentGroup.push(msg);
      }
    });
    if (currentGroup.length > 0 && currentDate) groups.push({ date: currentDate, messages: currentGroup });
    return groups;
  }, [messages]);

  // Typing status logic ... (Same as before)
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
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => updateTypingStatus(false), 2000);
  };

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  useEffect(() => { scrollToBottom('auto'); }, [messages, scrollToBottom]);

  // handleScroll logic ...
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement;
    const isNearBottom = target.scrollHeight - target.scrollTop - target.clientHeight < 100;
    setShowScrollButton(!isNearBottom);
  }, []);

  // Read status logic ...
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
      if (replyTo) messageData.replyToId = replyTo.id;

      await set(newMessageRef, messageData);

      const unreadCountRef = ref(db, `chatRooms/${chatId}/unreadCounts/${otherParticipantId}`);
      const unreadSnapshot = await get(unreadCountRef);
      const currentUnreadCount = unreadSnapshot.val() || 0;

      const chatRoomUpdates: Record<string, any> = {
        lastMessage: type === 'text' ? content.trim() : `📎 ${type === 'image' ? 'Image' : 'Attachment'}`,
        updatedAt: serverTimestamp(),
      };
      chatRoomUpdates[`unreadCounts/${otherParticipantId}`] = currentUnreadCount + 1;

      await update(chatRoomRef, chatRoomUpdates);
      if (type === 'text') setNewMessage('');
      setReplyTo(null);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Send Error', description: error.message });
    } finally {
      setIsSending(false);
    }
  };

  // Attachment Logic
  const handleAttachmentSelect = (type: 'image' | 'video' | 'document' | 'audio') => {
    if (type === 'audio') {
      setIsRecording(true);
      return;
    }
    // Trigger hidden input
    if (fileInputRef.current) {
      fileInputRef.current.accept = type === 'image' ? 'image/*' : type === 'video' ? 'video/*' : '*/*';
      fileInputRef.current.click();
    }
  };

  const handleReply = (msg: Message) => {
    setReplyTo(msg);
    // Prefer textual input focus
    const inputEl = document.querySelector('input[type="text"]') as HTMLInputElement;
    if (inputEl) inputEl.focus();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      handleUploads(Array.from(e.target.files));
    }
  };

  const handleUploads = (files: File[]) => {
    if (!user) return;
    const newUploads = files.map(file => ({ file, progress: 0, status: 'uploading' as const }));
    setUploads(prev => [...prev, ...newUploads]);

    newUploads.forEach(upload => {
      const storage = getStorage();
      const sRef = storageRef(storage, `chat/${chatId}/${Date.now()}_${upload.file.name}`);
      const uploadTask = uploadBytesResumable(sRef, upload.file);

      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploads(prev => prev.map(u => u.file === upload.file ? { ...u, progress } : u));
        },
        (error) => {
          setUploads(prev => prev.map(u => u.file === upload.file ? { ...u, status: 'error', error: error.message } : u));
          toast({ variant: 'destructive', title: 'Upload Failed', description: error.message });
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          setUploads(prev => prev.map(u => u.file === upload.file ? { ...u, status: 'complete', url: downloadURL } : u));

          let type: Message['type'] = 'file';
          if (upload.file.type.startsWith('image/')) type = 'image';
          else if (upload.file.type.startsWith('video/')) type = 'video';
          // Auto-send upon upload completion
          await sendMessage('', type, downloadURL, upload.file.name);

          // Clear successful upload from list after short delay
          setTimeout(() => removeUpload(upload.file), 2000);
        }
      );
    });
  };

  const handleVoiceRecordingComplete = async (blob: Blob) => {
    setIsRecording(false);
    if (!user) return;

    const file = new File([blob], `voice_message_${Date.now()}.webm`, { type: 'audio/webm' });
    // Reuse upload logic but customize message type
    const storage = getStorage();
    const sRef = storageRef(storage, `chat/${chatId}/audio/${file.name}`);
    const uploadTask = uploadBytesResumable(sRef, file);

    try {
      // Simplistic upload for voice (no progress UI needed as it's small)
      await uploadTask;
      const downloadURL = await getDownloadURL(sRef);
      await sendMessage('', 'audio', downloadURL, 'Voice Message');
    } catch (err) {
      console.error("Voice upload failed", err);
      toast({ variant: 'destructive', title: 'Start Failed' });
    }
  };

  const handleReaction = async (messageId: string, reaction: string) => {
    if (!user) return;
    await addReactionToMessageAction(await getIdTokenOrThrow(), { chatId, messageId, reaction });
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!user) return;
    await deleteMessageAction(await getIdTokenOrThrow(), { chatId, messageId });
  };

  const removeUpload = (fileToRemove: File) => {
    setUploads(prev => prev.filter(u => u.file !== fileToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    await sendMessage(newMessage);
  };

  const getInitials = (name: string) => {
    if (!name) return '?';
    const names = name.split(' ');
    return names.length > 1 ? `${names[0][0]}${names[names.length - 1][0]}` : name.substring(0, 2);
  };

  const getStatusText = () => {
    if (isOtherUserTyping) return 'typing...';
    if (isOnline) return 'online';
    return 'last seen recently';
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple={false}
        onChange={handleFileChange}
      />

      {/* Header */}
      <header className="px-4 py-3 bg-background/80 backdrop-blur-md border-b sticky top-0 z-10 flex items-center gap-3 shrink-0">
        {/* ... (Kept Header logic mostly same but simplified classnames for elegance) ... */}
        <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setActiveChatId(null)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>

        {otherParticipant ? (
          <>
            <Link href={`/profile/${otherParticipantId}`} className="flex items-center gap-3 flex-1 min-w-0 group">
              <div className="relative">
                <Avatar className="h-10 w-10 ring-2 ring-transparent group-hover:ring-primary/20 transition-all">
                  <AvatarImage src={otherParticipant.photoURL} />
                  <AvatarFallback>{getInitials(otherParticipant.displayName)}</AvatarFallback>
                </Avatar>
                {isOnline && <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full ring-2 ring-background" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{otherParticipant.displayName}</p>
                <p className={cn('text-xs truncate transition-colors', isOtherUserTyping ? 'text-emerald-500 font-medium' : 'text-muted-foreground')}>
                  {getStatusText()}
                </p>
              </div>
            </Link>
            <div className="flex items-center gap-1 text-muted-foreground">
              <Button variant="ghost" size="icon" className="hidden sm:flex hover:text-foreground"><Video className="h-5 w-5" /></Button>
              <Button variant="ghost" size="icon" className="hidden sm:flex hover:text-foreground"><Phone className="h-5 w-5" /></Button>
              <Button variant="ghost" size="icon" className="hover:text-foreground"><MoreVertical className="h-5 w-5" /></Button>
            </div>
          </>
        ) : (
          <div className="h-10 w-40 bg-muted/20 animate-pulse rounded-md" />
        )}
      </header>

      {/* Messages Area */}
      <div className="flex-1 relative overflow-hidden bg-dot-pattern">
        {/* Note: bg-dot-pattern assumed from generic css or chat wallpaper replacement */}
        <ChatWallpaper />

        <ScrollArea className="h-full" ref={scrollAreaRef} onScrollCapture={handleScroll}>
          <div className="px-4 py-6 space-y-6 min-h-full">
            {isLoading && (
              <div className="flex justify-center p-4"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground/30" /></div>
            )}

            {!isLoading && groupedMessages.length === 0 && (
              <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-4 opacity-50">
                <div className="h-20 w-20 rounded-2xl bg-gradient-to-tr from-emerald-100 to-teal-100 dark:from-emerald-900/30 dark:to-teal-900/30 flex items-center justify-center transform rotate-3">
                  <Send className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="text-lg font-medium">Start the conversation</p>
              </div>
            )}

            {groupedMessages.map((group, groupIndex) => (
              <div key={groupIndex} className="space-y-4">
                <DateSeparator date={group.date} />
                <div className="space-y-1">
                  {group.messages.map((msg, msgIndex) => {
                    // ... existing message rendering props
                    const isSentByMe = msg.senderId === user?.uid;
                    const isReadByOther = isSentByMe && otherParticipantId && msg.readBy?.[otherParticipantId];
                    const showTail = msgIndex === group.messages.length - 1 || group.messages[msgIndex + 1]?.senderId !== msg.senderId;

                    // Find replied-to message
                    const replyTarget = msg.replyToId ? messages?.find(m => m.id === msg.replyToId) : null;

                    return (
                      <div key={msg.id} className={cn("flex flex-col mb-1", isSentByMe ? "items-end" : "items-start")}>
                        {replyTarget && (
                          <div className={cn(
                            "text-xs text-muted-foreground mb-1 px-2 border-l-2 border-primary/30 ml-2 flex items-center gap-1 cursor-pointer hover:opacity-100 opacity-70 transition-opacity",
                            isSentByMe ? "items-end mr-2 border-r-2 border-l-0 text-right flex-row-reverse" : ""
                          )}>
                            <Reply className="h-3 w-3" />
                            <span className="font-medium bg-muted/50 px-1 rounded">{replyTarget.senderId === user?.uid ? 'You' : otherParticipant?.displayName}</span>
                            <span className="truncate max-w-[150px] italic">
                              {replyTarget.type === 'text' ? replyTarget.content : `[${replyTarget.type}]`}
                            </span>
                          </div>
                        )}
                        <ChatBubble
                          content={renderMessageContent(msg, isSentByMe)}
                          timestamp={msg.timestamp}
                          isSentByMe={isSentByMe}
                          isRead={!!isReadByOther}
                          showTail={showTail}
                          reactions={msg.reactions}
                          onReact={(r) => handleReaction(msg.id, r)}
                          onReply={() => handleReply(msg)}
                          onDelete={isSentByMe ? () => handleDeleteMessage(msg.id) : undefined}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}

            <AnimatePresence>
              {isOtherUserTyping && <TypingIndicator name={otherParticipant?.displayName} />}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        <AnimatePresence>
          {showScrollButton && (
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="absolute bottom-4 right-4 z-20">
              <Button size="icon" className="rounded-full shadow-xl bg-background border hover:bg-muted" onClick={() => scrollToBottom()}>
                <ChevronDown className="h-5 w-5" />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input Area */}
      <div className="p-4 bg-background border-t">
        <AnimatePresence>
          {replyTo && (
            <motion.div
              initial={{ opacity: 0, y: 10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: 10, height: 0 }}
              className="flex items-center justify-between bg-muted/30 p-2 mb-2 rounded-lg border-l-4 border-primary"
            >
              <div className="flex flex-col text-sm ml-2">
                <span className="font-semibold text-primary/80">
                  Replying to {replyTo.senderId === user?.uid ? 'yourself' : otherParticipant?.displayName}
                </span>
                <span className="text-muted-foreground truncate max-w-[200px] text-xs">
                  {replyTo.type === 'text' ? replyTo.content : `[${replyTo.type}]`}
                </span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setReplyTo(null)} className="h-6 w-6 rounded-full hover:bg-muted">
                <X className="h-4 w-4" />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {uploads.length > 0 && (
          <div className="mb-4 flex gap-3 overflow-x-auto pb-2">
            {uploads.map((u, i) => (
              <Card key={i} className="p-2 w-48 shrink-0 flex items-center gap-3">
                <div className="h-10 w-10 bg-muted rounded-md flex items-center justify-center shrink-0">
                  {u.file.type.startsWith('image/') ? <Image src={URL.createObjectURL(u.file)} alt="" width={40} height={40} className="object-cover h-full w-full rounded-md" /> : <FileText className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{u.file.name}</p>
                  {u.status === 'uploading' && <Progress value={u.progress} className="h-1 mt-1" />}
                </div>
              </Card>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait">
          {isRecording ? (
            <AudioRecorder
              key="recorder"
              onRecordingComplete={handleVoiceRecordingComplete}
              onCancel={() => setIsRecording(false)}
            />
          ) : (
            <motion.form
              key="input-form"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              onSubmit={handleSubmit}
              className="flex items-end gap-3 max-w-4xl mx-auto"
            >
              <AttachmentPicker onSelect={handleAttachmentSelect} disabled={isSending} />

              <div className="flex-1 relative bg-muted/50 rounded-3xl overflow-hidden focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                <Input
                  value={newMessage}
                  onChange={handleInputChange}
                  placeholder="Type a message..."
                  disabled={isSending}
                  autoComplete="off"
                  className="border-0 bg-transparent shadow-none px-5 py-6 h-auto text-[15px] focus-visible:ring-0 placeholder:text-muted-foreground/50"
                />
              </div>

              <Button
                type="submit"
                disabled={(!newMessage.trim() && uploads.length === 0) || isSending}
                size="icon"
                className={cn("h-11 w-11 rounded-full shrink-0 shadow-lg transition-all",
                  newMessage.trim() ? "bg-emerald-500 hover:bg-emerald-600 text-white" : "bg-muted text-muted-foreground hover:bg-muted/80"
                )}
              >
                {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5 ml-0.5" />}
              </Button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
