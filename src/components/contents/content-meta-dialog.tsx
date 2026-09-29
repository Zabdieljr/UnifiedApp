
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PlusCircle, Loader2, AlertTriangle, FilePenLine } from 'lucide-react';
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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { 
    createOrUpdateContentCategoryAction, 
    createOrUpdateContentTypeAction, 
    ContentCategory,
    ContentType
} from '@/app/actions/content-meta-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const formSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required.'),
  description: z.string().optional(),
});

interface ContentMetaDialogProps {
  type: 'category' | 'type';
  item?: ContentCategory | ContentType;
}

export function ContentMetaDialog({ type, item }: ContentMetaDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const isEditMode = !!item;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id: item?.id || '',
      name: item?.name || '',
      description: item?.description || '',
    },
  });

  const typeName = type === 'category' ? 'Category' : 'Type';

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setError(null);
    try {
      const action = type === 'category' ? createOrUpdateContentCategoryAction : createOrUpdateContentTypeAction;
      const result = await action(await getIdTokenOrThrow(), values);
       if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: `Content ${typeName} ${isEditMode ? 'Updated' : 'Created'}`,
          description: `The ${typeName.toLowerCase()} "${values.name}" has been saved.`,
        });
        setIsOpen(false);
        if (!isEditMode) {
          form.reset({ name: '', description: '', id: ''});
        }
      }
    } catch (e) {
        setError('An unexpected error occurred.');
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {isEditMode ? (
          <Button variant="ghost" size="icon">
            <FilePenLine className="h-4 w-4" />
          </Button>
        ) : (
          <Button size="sm" className="gap-1">
            <PlusCircle className="h-4 w-4" />
            Create {typeName}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit' : 'Create'} Content {typeName}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Update the details for this' : 'Enter the details for the new'} {typeName.toLowerCase()}.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="A brief description." {...field} />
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
                {isEditMode ? 'Save Changes' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

