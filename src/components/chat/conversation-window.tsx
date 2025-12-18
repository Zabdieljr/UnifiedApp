
'use client';

import { useState, useRef, useEffect, useCallback, ReactNode } from 'react';
import { useRTDBList, useRTDBValue } from '@/hooks/use-rtdb';
import { useUser } from '@/firebase';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Send, Loader2, Paperclip, Mic, FileText, Image as ImageIcon, X, CheckCircle, Smile, ThumbsUp, Heart, Laugh, Angry, ThumbsDown, Sparkles, Check, Trash2 } from 'lucide-react';
import { getDatabase, ref, push, serverTimestamp, set, update, onDisconnect, get } from 'firebase/database';
import { getStorage, ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { Badge } from '../ui/badge';
import Image from 'next/image';
import { AttachFileDialog } from './attach-file-dialog';
import { RecordVoiceDialog } from './record-voice-dialog';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { addReactionToMessageAction, deleteMessageAction } from '@/app/actions/chat-actions';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Separator } from '../ui/separator';

interface Message {
  id: string;
  senderId: string;
  content: string;
  timestamp: number;
  type?: 'text' | 'image' | 'file' | 'audio';
  fileUrl?: string;
  fileName?: string;
  readBy?: Record<string, boolean>;
  reactions?: Record<string, Record<string, boolean>>; // emoji: { userId: true }
}

interface UploadProgress {
  file: File;
  progress: number;
  status: 'uploading' | 'complete' | 'error';
  url?: string;
  error?: string;
}

const reactionEmojis: { [key: string]: React.ReactNode } = {
    '👍': <ThumbsUp className="h-5 w-5 text-blue-500" />,
    '❤️': <Heart className="h-5 w-5 text-red-500 fill-current" />,
    '😂': <Laugh className="h-5 w-5 text-yellow-500" />,
    '😮': <Sparkles className="h-5 w-5 text-orange-500" />,
    '👎': <ThumbsDown className="h-5 w-5 text-gray-500" />,
};

const renderMessageContent = (msg: Message) => {
    switch (msg.type) {
        case 'image':
            return (
                <Dialog>
                    <DialogTrigger asChild>
                         <div className="relative aspect-video w-full max-w-xs cursor-pointer overflow-hidden rounded-lg border">
                            <Image src={msg.fileUrl!} alt={msg.fileName || 'Chat image'} fill className="object-cover" />
                        </div>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl p-2">
                        <DialogHeader>
                            <DialogTitle>Image Preview</DialogTitle>
                            <DialogDescription>A larger view of the image sent in the chat.</DialogDescription>
                        </DialogHeader>
                        <div className="relative aspect-video w-full">
                           <Image src={msg.fileUrl!} alt={msg.fileName || 'Chat image'} fill className="object-contain" />
                        </div>
                    </DialogContent>
                </Dialog>
            );
        case 'audio':
            return (
                <audio controls src={msg.fileUrl!} className="w-full max-w-xs">
                    Your browser does not support the audio element.
                </audio>
            );
        case 'file':
             return (
                <a href={msg.fileUrl!} target="_blank" rel="noopener noreferrer" className='flex items-center gap-2 p-2 bg-background/50 rounded-md hover:bg-background/80'>
                    <FileText className="h-6 w-6 text-primary"/>
                    <span className="text-sm font-medium underline truncate">{msg.fileName || "View File"}</span>
                </a>
             );
        default:
            return <p className="whitespace-pre-wrap">{msg.content}</p>;
    }
}

function DeleteMessageDialog({ onConfirm, children }: { onConfirm: () => void, children: ReactNode }) {
    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                {children}
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete Message?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This will permanently delete this message for everyone. This action cannot be undone.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={onConfirm} className="bg-destructive hover:bg-destructive/90">
                        Delete
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

export function ConversationWindow({ chatId }: { chatId: string }) {
  const { user } = useUser();
  const [newMessage, setNewMessage] = useState('');
  const { data: messages, isLoading } = useRTDBList<Message>(`chats/${chatId}/messages`);
  const { data: chatRoom } = useRTDBValue<any>(`chatRooms/${chatId}`);
  const [isSending, setIsSending] = useState(false);
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();
  
  const otherParticipantId = chatRoom ? Object.keys(chatRoom.participantIds).find(id => id !== user?.uid) : null;
  const otherParticipant = otherParticipantId ? chatRoom.participants?.[otherParticipantId] : null;
  const { data: presence } = useRTDBValue<any>(otherParticipantId ? `presence/${otherParticipantId}` : null);
  const isOnline = presence?.isOnline;
  
  const isOtherUserTyping = otherParticipantId && chatRoom?.typing?.[otherParticipantId];

  const updateTypingStatus = useCallback((isTyping: boolean) => {
    if (!user || !chatId) return;
    const db = getDatabase();
    const typingRef = ref(db, `chatRooms/${chatId}/typing/${user.uid}`);
    if (isTyping) {
      set(typingRef, true);
      onDisconnect(typingRef).remove(); // Ensure status is cleared if user disconnects
    } else {
      set(typingRef, null); // Or remove()
    }
  }, [user, chatId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    if (!isOtherUserTyping) { // To avoid overwriting the other user's status display
      updateTypingStatus(true);
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      updateTypingStatus(false);
    }, 2000); // 2 seconds of inactivity
  };


  useEffect(() => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.children[1] as HTMLElement;
        if (viewport) {
             viewport.scrollTop = viewport.scrollHeight;
        }
    }
  }, [messages]);

  // Effect to mark messages as read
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
      // Clear our own unread count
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
    if(result.error) {
        toast({variant: 'destructive', title: 'Error', description: 'Could not add reaction.'})
    }
  }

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
    const names = name.split(' ');
    return names.length > 1 ? `${names[0][0]}${names[names.length - 1][0]}` : name.substring(0, 2);
  };
  
  return (
    <div className="flex flex-col h-full">
      <header className="p-4 border-b flex items-center gap-3 shrink-0">
        {otherParticipant && (
            <>
                <Avatar>
                    <AvatarImage src={otherParticipant.photoURL} />
                    <AvatarFallback>{getInitials(otherParticipant.displayName)}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold">{otherParticipant.displayName}</p>
                    <div className="flex items-center gap-2 h-5">
                       {isOtherUserTyping ? (
                            <p className="text-xs text-primary animate-pulse">typing...</p>
                        ) : isOnline ? (
                            <Badge variant="secondary" className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-700/50">Online</Badge>
                        ) : (
                            <Badge variant="outline">Offline</Badge>
                        )}
                    </div>
                </div>
            </>
        )}
      </header>
      <ScrollArea className="flex-1" ref={scrollAreaRef}>
        <div className="space-y-4 p-4">
          {isLoading ? (
            <p>Loading messages...</p>
          ) : messages.length > 0 ? (
            messages.map((msg) => {
              const isSentByMe = msg.senderId === user?.uid;
              const isReadByOther = isSentByMe && otherParticipantId && msg.readBy?.[otherParticipantId];
              
              const isTimestampValid = msg.timestamp && typeof msg.timestamp === 'number';

              return (
              <div
                key={msg.id}
                className={cn('group flex items-end gap-2', isSentByMe ? 'justify-end' : 'justify-start')}
              >
                {!isSentByMe && (
                    <Avatar className='h-8 w-8'>
                        <AvatarImage src={otherParticipant?.photoURL} />
                        <AvatarFallback>{otherParticipant ? getInitials(otherParticipant.displayName) : '?'}</AvatarFallback>
                    </Avatar>
                )}
                <div className="relative">
                     <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon" className={cn("absolute -top-4 h-7 w-7 rounded-full bg-background border opacity-0 group-hover:opacity-100 transition-opacity", isSentByMe ? 'right-2' : 'left-2')}>
                                <Smile className="h-4 w-4" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-1">
                            <div className="flex flex-col gap-1">
                                <div className="flex gap-1">
                                    {Object.entries(reactionEmojis).map(([name, icon]) => (
                                        <Button key={name} variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => handleReaction(msg.id, name)}>
                                            {icon}
                                        </Button>
                                    ))}
                                </div>
                                {isSentByMe && (
                                    <>
                                        <Separator />
                                        <DeleteMessageDialog onConfirm={() => handleDeleteMessage(msg.id)}>
                                            <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10">
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                Delete
                                            </Button>
                                        </DeleteMessageDialog>
                                    </>
                                )}
                            </div>
                        </PopoverContent>
                    </Popover>
                    <div
                      className={cn(
                        'max-w-xs md:max-w-md rounded-lg px-3 py-2 text-sm',
                        isSentByMe
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      )}
                    >
                      {renderMessageContent(msg)}
                      <div className={cn("flex justify-end items-center gap-1 text-xs mt-1", isSentByMe ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
                          {isTimestampValid ? (
                            <span>{format(new Date(msg.timestamp), 'p')}</span>
                          ) : (
                            <span className="text-xs italic">sending...</span>
                          )}
                          {isSentByMe && isTimestampValid && <Check className={cn("h-4 w-4", isReadByOther ? 'text-blue-400' : 'text-primary-foreground/50')} />}
                          {isSentByMe && isTimestampValid && isReadByOther && <Check className="h-4 w-4 -ml-3 text-blue-400" />}
                      </div>
                    </div>
                    {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                        <div className="absolute -bottom-3 flex gap-1 px-1">
                            {Object.entries(msg.reactions).map(([reaction, users]) => (
                                <Badge key={reaction} variant="secondary" className="shadow-sm">
                                    {reaction} {Object.keys(users).length}
                                </Badge>
                            ))}
                        </div>
                    )}
                </div>
              </div>
            )})
          ) : (
            <p className="text-center text-muted-foreground">No messages yet. Say hello!</p>
          )}
        </div>
      </ScrollArea>
       <div className="p-2 border-t space-y-2 shrink-0">
        {uploads.length > 0 && (
            <div className="space-y-2 p-2 border-b">
                {uploads.map((upload, index) => (
                    <Card key={index} className="flex items-center p-2 gap-2">
                        <div className="relative h-10 w-10 flex-shrink-0">
                            <Image src={URL.createObjectURL(upload.file)} alt={upload.file.name} fill className="object-cover rounded-md" />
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
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <AttachFileDialog onAttach={handleAttachments}>
                <Button variant="ghost" size="icon" title="Attach file"><Paperclip className="h-5 w-5 text-muted-foreground" /></Button>
            </AttachFileDialog>
            <RecordVoiceDialog chatId={chatId}>
                <Button variant="ghost" size="icon" title="Record voice"><Mic className="h-5 w-5 text-muted-foreground" /></Button>
            </RecordVoiceDialog>
          </div>
          <Input
            value={newMessage}
            onChange={handleInputChange}
            placeholder="Type a message..."
            disabled={isSending}
            autoComplete="off"
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={isSending || !newMessage.trim()}>
            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </div>
  );
}

