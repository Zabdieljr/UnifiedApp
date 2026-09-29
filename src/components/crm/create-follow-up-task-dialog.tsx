
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ListTodo, Loader2, AlertTriangle, Calendar as CalendarIcon } from 'lucide-react';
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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { createTaskAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import type { Consultation } from '@/app/(dashboard)/consultations/page';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const formSchema = z.object({
  title: z.string().min(1, 'Task title is required.'),
  dueDate: z.date({ required_error: 'A due date is required.' }),
});

interface CreateFollowUpTaskDialogProps {
  consultation: Consultation;
}

export function CreateFollowUpTaskDialog({ consultation }: CreateFollowUpTaskDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
  });

  const canCreateTask = consultation.advisorId && consultation.userId;

  useEffect(() => {
    if (isOpen) {
      form.reset({
        title: `Follow up on: "${consultation.question.substring(0, 30)}..."`,
        dueDate: undefined,
      });
      setError(null);
    }
  }, [consultation, form, isOpen]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!canCreateTask) {
        setError("Cannot create a task without an assigned advisor and a linked user.");
        return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const result = await createTaskAction(await getIdTokenOrThrow(), { 
        ...values, 
        advisorId: consultation.advisorId!, 
        relatedUserId: consultation.userId!,
      });
      if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: 'Follow-up Task Created',
          description: `A new task has been created for ${consultation.assigned}.`,
        });
        setIsOpen(false);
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
        <Button variant="ghost" size="icon" disabled={!canCreateTask} title={canCreateTask ? "Create follow-up task" : "Assign an advisor and link a user to create a task"}>
          <ListTodo className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Follow-up Task</DialogTitle>
          <DialogDescription>
            Create a task for "{consultation.assigned}" related to this consultation.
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
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Task Title</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="dueDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Due Date</FormLabel>
                  <FormControl>
                     <Input 
                        type="date"
                        onChange={(e) => field.onChange(e.target.valueAsDate)}
                      />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Task
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

