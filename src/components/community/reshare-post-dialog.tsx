
'use client';

import { useState, ReactNode, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { NewPostForm } from './new-post-form';
import { Post } from './post-card';
import { Card, CardContent } from '../ui/card';

interface ResharePostDialogProps {
  post: Post;
  children: ReactNode;
}

export function ResharePostDialog({ post, children }: ResharePostDialogProps) {
  const t = useTranslations('community.dialogs');
  const [isOpen, setIsOpen] = useState(false);
  
  const quoteContent = `Resharing post from @${post.authorName}:\n\n"${post.content}"`;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('reshareTitle')}</DialogTitle>
          <DialogDescription>{t('reshareBody')}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[70vh] overflow-y-auto p-1">
            <Card className="bg-muted">
                <CardContent className="p-4">
                     <NewPostForm
                        initialContent={quoteContent}
                        topicId={post.topicId}
                        resharedFromId={post.id}
                        onPostSubmit={() => setIsOpen(false)}
                    />
                </CardContent>
            </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}

