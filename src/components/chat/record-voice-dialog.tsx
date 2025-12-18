
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Mic, Pause, Play, Send, Loader2, StopCircle } from 'lucide-react';
import { useMediaRecorder } from '@/hooks/use-media-recorder';
import { useToast } from '@/hooks/use-toast';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getDatabase, ref as dbRef, push, serverTimestamp, set, update, get } from 'firebase/database';
import { useUser } from '@/firebase';

interface RecordVoiceDialogProps {
  chatId: string;
  children: React.ReactNode;
}

export function RecordVoiceDialog({ chatId, children }: RecordVoiceDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { isRecording, audioBlob, startRecording, stopRecording, resetRecording } = useMediaRecorder();
  const { user } = useUser();
  const { toast } = useToast();
  const [isSending, setIsSending] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    if (audioBlob) {
      const url = URL.createObjectURL(audioBlob);
      setAudioUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [audioBlob]);
  
  useEffect(() => {
      // Reset state when dialog is closed
      if(!isOpen) {
          resetRecording();
          setAudioUrl(null);
      }
  }, [isOpen, resetRecording]);

  const handleSend = async () => {
    if (!audioBlob || !user) return;
    setIsSending(true);

    try {
        const storage = getStorage();
        const sRef = storageRef(storage, `chat/${user.uid}/${Date.now()}.webm`);
        await uploadBytes(sRef, audioBlob);
        const downloadURL = await getDownloadURL(sRef);
        
        const db = getDatabase();
        const messagesRef = dbRef(db, `chats/${chatId}/messages`);
        const newMessageRef = push(messagesRef);
        
        const chatRoomRef = dbRef(db, `chatRooms/${chatId}`);
        const otherParticipantId = Object.keys((await get(chatRoomRef)).val().participantIds).find(id => id !== user.uid);
        const unreadCountRef = dbRef(db, `chatRooms/${chatId}/unreadCounts/${otherParticipantId}`);
        const currentUnread = (await get(unreadCountRef)).val() || 0;

        const updates: Record<string, any> = {};
        updates[`/chats/${chatId}/messages/${newMessageRef.key}`] = {
            senderId: user.uid,
            content: "Voice Message",
            timestamp: serverTimestamp(),
            type: 'audio',
            fileUrl: downloadURL,
            fileName: 'voice-message.webm'
        };
        updates[`/chatRooms/${chatId}/lastMessage`] = '🎤 Voice Message';
        updates[`/chatRooms/${chatId}/updatedAt`] = serverTimestamp();
        updates[`/chatRooms/${chatId}/unreadCounts/${otherParticipantId}`] = currentUnread + 1;
        
        await update(dbRef(db), updates);
        
        toast({ title: "Voice message sent!" });
        setIsOpen(false);
    } catch (error) {
        console.error("Failed to send voice message:", error);
        toast({ variant: 'destructive', title: "Error", description: "Failed to send voice message." });
    } finally {
        setIsSending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record Voice Message</DialogTitle>
          <DialogDescription>
            {isRecording ? 'Recording in progress...' : 'Record a voice message to send in the chat.'}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center gap-4 py-8">
            {!audioBlob ? (
                 <Button
                    size="icon"
                    className="w-20 h-20 rounded-full"
                    variant={isRecording ? 'destructive' : 'default'}
                    onClick={isRecording ? stopRecording : startRecording}
                >
                    {isRecording ? <StopCircle className="h-10 w-10" /> : <Mic className="h-10 w-10" />}
                </Button>
            ) : (
                <div className='w-full'>
                    <audio src={audioUrl || ''} controls className="w-full" />
                </div>
            )}
           
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isSending}>
            Cancel
          </Button>
          <Button onClick={handleSend} disabled={!audioBlob || isSending}>
            {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Send
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

