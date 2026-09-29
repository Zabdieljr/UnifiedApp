
'use client';

import { useState, useRef } from 'react';
import { useForm, useFormState } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Replace, Loader2, AlertTriangle, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { replaceImageInSubtopicGalleryAction } from '@/app/actions/subtopic-actions';
import { useToast } from '@/hooks/use-toast';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface ReplaceGalleryImageDialogProps {
    topicId: string;
    subTopicId: string;
    oldImageUrl: string;
    onActionComplete: () => void;
}

const formSchema = z.object({
  newImage: z.instanceof(File)
    .refine(file => file.size > 0, 'A new image file is required.')
    .refine(file => file.size < 5 * 1024 * 1024, 'File size must be less than 5MB.'),
});

export function ReplaceGalleryImageDialog({ topicId, subTopicId, oldImageUrl, onActionComplete }: ReplaceGalleryImageDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
  });

  const handleOpenChange = (open: boolean) => {
    if (open) {
      form.reset();
      setError(null);
    }
    setIsOpen(open);
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setError(null);

    const formData = new FormData();
    formData.append('topicId', topicId);
    formData.append('subTopicId', subTopicId);
    formData.append('oldImageUrl', oldImageUrl);
    formData.append('newImage', values.newImage);

    try {
      const result = await replaceImageInSubtopicGalleryAction(await getIdTokenOrThrow(), formData);

      if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: 'Image Replaced',
          description: 'The image has been successfully replaced.',
        });
        onActionComplete();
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
            <Replace className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Replace Gallery Image</DialogTitle>
          <DialogDescription>Select a new file to replace the current image. The old file will be deleted.</DialogDescription>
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
              name="newImage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Image File</FormLabel>
                  <FormControl>
                    <Input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => field.onChange(e.target.files?.[0])} 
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
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                Replace
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

