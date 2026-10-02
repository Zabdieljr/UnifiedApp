
'use client';

import { useState, useEffect, useMemo, ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { updatePostAction } from '@/app/actions';
import { Post } from './post-card';

const formSchema = z.object({
  content: z.string().min(1, 'Post content cannot be empty.').max(1000, 'Post cannot exceed 1000 characters.'),
});

interface EditPostDialogProps {
  post: Post;
  children: ReactNode;
}

export function EditPostDialog({ post, children }: EditPostDialogProps) {
  const { user } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const t = useTranslations('community.dialogs');
  const tc = useTranslations('common');
  // Same rules as formSchema, with messages in the member's language
  const localizedSchema = useMemo(() => z.object({
    content: z.string().min(1, t('emptyPost')).max(1000, t('tooLong')),
  }), [t]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(localizedSchema),
    defaultValues: {
      content: post.content,
    },
  });

  useEffect(() => {
    if (isOpen) {
      form.reset({ content: post.content });
      setError(null);
    }
  }, [isOpen, post.content, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
      setError(t('loginEdit'));
      return;
    }
    setIsSubmitting(true);
    setError(null);

    try {
      const idToken = await user.getIdToken();
      const result = await updatePostAction({
        idToken,
        postId: post.id,
        content: values.content,
      });

      if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: t('updated'),
          description: t('updatedBody'),
        });
        setIsOpen(false);
      }
    } catch (e: any) {
      setError(e.message || tc('unexpectedError'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('editTitle')}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>{tc('error')}</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('content')}</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={6} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isSubmitting}>
                {tc('cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {tc('saveChanges')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

