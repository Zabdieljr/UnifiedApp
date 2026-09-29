
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FilePenLine, Loader2, AlertTriangle, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getAdvisorsAction, updateConsultationAction } from '@/app/actions';
import { getOrCreateChat } from '@/app/actions/chat-actions';
import { useToast } from '@/hooks/use-toast';
import { Consultation } from '@/app/(dashboard)/consultations/page';
import { Advisor } from '@/app/(dashboard)/advisors/page';
import { useChatStore } from '@/hooks/use-chat-store';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const formSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(10, "Question must be at least 10 characters."),
  user: z.string().min(1, "User is required."),
  userId: z.string().optional(),
  status: z.enum(['pending', 'answered', 'closed']),
  assigned: z.string().optional(),
  advisorId: z.string().optional(),
});

interface EditConsultationDialogProps {
  consultation: Consultation;
}

export function EditConsultationDialog({ consultation }: EditConsultationDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const { openChatWithId } = useChatStore();
  const [lastCreatedChatId, setLastCreatedChatId] = useState<string | null>(null);


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id: consultation.id,
      question: consultation.question,
      user: consultation.user,
      userId: consultation.userId,
      status: consultation.status,
      assigned: consultation.assigned || '',
      advisorId: consultation.advisorId || 'unassigned',
    },
  });

  useEffect(() => {
    async function fetchAdvisors() {
        if (isOpen) {
            const advisorResult = await getAdvisorsAction();
            if (advisorResult.advisors) {
                setAdvisors(advisorResult.advisors);
            }
        }
    }
    fetchAdvisors();
    if (isOpen) {
      form.reset({
        id: consultation.id,
        question: consultation.question,
        user: consultation.user,
        userId: consultation.userId,
        status: consultation.status,
        assigned: consultation.assigned || '',
        advisorId: consultation.advisorId || 'unassigned',
      });
      setError(null);
      setLastCreatedChatId(null);
    }
  }, [consultation, form, isOpen]);

  const handleGoToChat = () => {
    if (lastCreatedChatId) {
      openChatWithId(lastCreatedChatId);
      setIsOpen(false);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setError(null);
    setLastCreatedChatId(null);

    const selectedAdvisor = advisors.find(a => a.id === values.advisorId);
    
    // If 'unassigned' is selected, ensure the advisorId and assigned name are cleared.
    const finalAdvisorId = values.advisorId === 'unassigned' ? '' : values.advisorId;

    try {
      const result = await updateConsultationAction(await getIdTokenOrThrow(), {
        ...values,
        advisorId: finalAdvisorId,
        assigned: selectedAdvisor ? selectedAdvisor.name : '',
      });

      if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: 'Consultation Updated',
          description: `The consultation has been successfully updated.`,
        });

        // If an advisor and user are present, create/get the chat
        if (finalAdvisorId && values.userId) {
          const chatResult = await getOrCreateChat(await getIdTokenOrThrow(), {
            currentUserId: finalAdvisorId,
            targetUserId: values.userId,
          });
          if (chatResult.chatId) {
            setLastCreatedChatId(chatResult.chatId);
            // Don't auto-open, let the user click the new button
          } else if(chatResult.error) {
             toast({ variant: 'destructive', title: 'Chat Error', description: `Could not create chat: ${chatResult.error}` });
          }
        }
        // No setIsOpen(false) here, so the user can see the "Go to Chat" button
      }
    } catch (e: any) {
      setError(e.message || 'An unexpected error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <FilePenLine className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Consultation</DialogTitle>
          <DialogDescription>
            Update the details for the consultation below.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <FormField
              control={form.control}
              name="question"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Question</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Enter the question" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="user"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>User</FormLabel>
                  <FormControl>
                    <Input placeholder="User's name" {...field} readOnly />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="answered">Answered</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="advisorId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assigned To</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value || 'unassigned'}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an advisor..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                       {advisors.map(advisor => (
                            <SelectItem key={advisor.id} value={advisor.id}>
                                {advisor.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              {lastCreatedChatId ? (
                <>
                  <Button type="button" onClick={handleGoToChat}>
                    <MessageSquare className="mr-2 h-4 w-4" /> Go to Chat
                  </Button>
                  <DialogClose asChild>
                     <Button type="button" variant="outline">Close</Button>
                  </DialogClose>
                </>
              ) : (
                <>
                   <DialogClose asChild>
                    <Button type="button" variant="outline">
                      Cancel
                    </Button>
                  </DialogClose>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </>
              )}
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

