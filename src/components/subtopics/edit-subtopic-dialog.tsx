
'use client';

import { useState, useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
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
  DialogDescription,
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
import { updateSubTopicAction } from '@/app/actions/subtopic-actions';
import { getTopicCategoriesAction, TopicCategory } from '@/app/actions/topic-category-actions';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '../ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { SubTopic } from '@/app/actions/subtopic-actions';
import { Textarea } from '../ui/textarea';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const formSchema = z.object({
  title: z.string().min(1, "Name is required."),
  category: z.string().min(1, "Category is required."),
  translationKey: z.string().optional(),
  isCompleted: z.boolean().default(false),
  isContent: z.boolean().default(false),
  coverImage: z.any().optional(),
  description: z.string().optional(),
});

interface EditSubtopicDialogProps {
    topicId: string;
    subTopic: SubTopic;
    onSubtopicUpdated: () => void;
}

export function EditSubtopicDialog({ topicId, subTopic, onSubtopicUpdated }: EditSubtopicDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const [categories, setCategories] = useState<TopicCategory[]>([]);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: subTopic.name,
      category: subTopic.category || '',
      translationKey: subTopic.translationKey || '',
      isCompleted: subTopic.status === 'Published',
      isContent: subTopic.isContent,
      coverImage: undefined,
      description: subTopic.description || '',
    },
  });
  
  const isContent = useWatch({
    control: form.control,
    name: 'isContent'
  });

  useEffect(() => {
    async function fetchData() {
      if (isOpen) {
        const catResult = await getTopicCategoriesAction();
        if (catResult.topicCategories) setCategories(catResult.topicCategories);
      }
    }
    
    if (isOpen) {
      fetchData();
      form.reset({
        title: subTopic.name,
        category: subTopic.category || '',
        translationKey: subTopic.translationKey || '',
        isCompleted: subTopic.status === 'Published',
        isContent: subTopic.isContent || false,
        coverImage: undefined,
        description: subTopic.description || '',
      });
      setError(null);
    }
  }, [isOpen, subTopic, form]);

  const handleOpenChange = (open: boolean) => setIsOpen(open);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setError(null);

    const formData = new FormData();
    formData.append('topicId', topicId);
    formData.append('subTopicId', subTopic.id);
    formData.append('title', values.title);
    formData.append('category', values.category);
    formData.append('status', values.isCompleted ? 'Published' : 'Draft');
    formData.append('isContent', String(values.isContent));
    if (values.translationKey) formData.append('translationKey', values.translationKey);
    if (values.coverImage) formData.append('coverImage', values.coverImage);
    if (subTopic.coverImageUrl && !values.coverImage) {
        formData.append('coverImageUrl_existing', subTopic.coverImageUrl);
    }
    if (values.isContent && values.description) {
        formData.append('description', values.description);
    } else {
        formData.append('description', ''); // Ensure description is cleared if not content
    }

    try {
      const result = await updateSubTopicAction(await getIdTokenOrThrow(), formData);
       if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: 'Sub-topic Updated',
          description: `The sub-topic "${values.title}" has been successfully updated.`,
        });
        onSubtopicUpdated();
        setIsOpen(false);
      }
    } catch (e: any) {
        setError(e.message || 'An unexpected error occurred.');
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <FilePenLine className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Sub-Topic</DialogTitle>
          <DialogDescription>Update the details for this sub-topic.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4 max-h-[80vh] overflow-y-auto pr-6">
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription className="whitespace-pre-wrap">{error}</AlertDescription>
              </Alert>
            )}
             <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name *</FormLabel>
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
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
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
                  <FormLabel>Translation Key</FormLabel>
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
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>Image (upload to replace)</FormLabel>
                        <FormControl>
                            <Input 
                                type="file"
                                accept="image/*"
                                onChange={(e) => field.onChange(e.target.files ? e.target.files[0] : undefined)} 
                            />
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
                        <FormLabel>Completed</FormLabel>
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
                        <FormLabel>Is Content</FormLabel>
                    </FormItem>
                    )}
                />
            </div>

            {isContent && (
                <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                                <Textarea
                                    placeholder="Enter the content for this sub-topic..."
                                    className="resize-y"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            )}
            
            <DialogFooter className='pt-4'>
               <DialogClose asChild>
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

