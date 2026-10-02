
'use client';

import { useState, ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { deletePostAction } from '@/app/actions';
import { Post } from './post-card';

interface DeletePostDialogProps {
  post: Post;
  children: ReactNode;
}

export function DeletePostDialog({ post, children }: DeletePostDialogProps) {
  const t = useTranslations('community.dialogs');
  const tc = useTranslations('common');
  const { user } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!user) {
      setError(t('loginDelete'));
      return;
    }
    setIsDeleting(true);
    setError(null);

    try {
      const idToken = await user.getIdToken();
      const result = await deletePostAction({ idToken, postId: post.id });
      
      if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: t('deleted'),
          description: t('deletedBody'),
        });
        setIsOpen(false);
      }
    } catch (e: any) {
      setError(e.message || tc('unexpectedError'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('deleteTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('deleteBody')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>{tc('error')}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>{tc('cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {tc('delete')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

