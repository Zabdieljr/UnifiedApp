
'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FilePenLine, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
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
import { updateTopicAction } from '@/app/actions/topic-actions';
import { getTopicCategoriesAction, TopicCategory } from '@/app/actions/topic-category-actions';
import { useToast } from '@/hooks/use-toast';
import { Topic } from '@/app/actions/topic-actions';
import { Checkbox } from '../ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const formSchema = z.object({
  title: z.string().min(1, "Nombre is required."),
  category: z.string().min(1, "Category is required."),
  translationKey: z.string().optional(),
  isCompleted: z.boolean().default(false),
  isContent: z.boolean().default(false),
  coverImage: z.instanceof(File).optional().refine(file => !file || file.size <= 5 * 1024 * 1024, 'Max file size is 5MB.'),
});

interface EditTopicDialogProps {
    topic: Topic;
    onTopicUpdated?: () => void;
}

export function EditTopicDialog({ topic, onTopicUpdated }: EditTopicDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const [categories, setCategories] = useState<TopicCategory[]>([]);


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: topic.title,
      category: topic.category,
      translationKey: topic.translationKey || '',
      isCompleted: topic.status === 'Published',
      isContent: false, // This is a transient action, not a persistent state to edit
    },
  });

  useEffect(() => {
    async function fetchCategories() {
        if (isOpen) {
            const result = await getTopicCategoriesAction();
            if (result.topicCategories) {
                setCategories(result.topicCategories);
            }
        }
    }
    
    if (isOpen) {
        fetchCategories();
        form.reset({
            title: topic.title,
            category: topic.category,
            translationKey: topic.translationKey || '',
            isCompleted: topic.status === 'Published',
            isContent: false,
        });
        setError(null);
    }
  }, [isOpen, topic, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setError(null);

    const formData = new FormData();
    formData.append('title', values.title);
    formData.append('category', values.category); 
    formData.append('status', values.isCompleted ? 'Published' : 'Draft');
    formData.append('description', topic.description); // Keep original description
    formData.append('isContent', String(values.isContent));
    if (values.translationKey) formData.append('translationKey', values.translationKey);
    if (values.coverImage) formData.append('coverImage', values.coverImage);
    if (topic.coverImageUrl && !values.coverImage) {
        formData.append('coverImageUrl_existing', topic.coverImageUrl);
    }
    
    try {
      const result = await updateTopicAction(await getIdTokenOrThrow(), topic.id, formData);
       if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: 'Topic Updated',
          description: `The topic "${values.title}" has been successfully updated.`,
        });
        setIsOpen(false);
        onTopicUpdated?.();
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
        <Button variant="ghost" size="icon">
          <FilePenLine className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{form.watch('title') || 'Edit Tema'}</DialogTitle>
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
                  <FormLabel>Nombre *</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Categoria</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                            <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a category" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {categories.map(cat => (
                                    <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
              control={form.control}
              name="translationKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Clave de traduccion</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
                control={form.control}
                name="coverImage"
                render={({ field: { onChange, value, ...rest } }) => (
                    <FormItem>
                        <FormLabel>PICTURE</FormLabel>
                        <FormControl>
                            <Input type="file" {...rest} onChange={(e) => onChange(e.target.files?.[0])} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />

            <div className='space-y-4'>
                <FormField
                    control={form.control}
                    name="isCompleted"
                    render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                        <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                        />
                        </FormControl>
                        <FormLabel>Completado</FormLabel>
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="isContent"
                    render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                        <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                        />
                        </FormControl>
                        <FormLabel>Es contenido</FormLabel>
                    </FormItem>
                    )}
                />
            </div>

            <DialogFooter>
               <DialogClose asChild>
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

