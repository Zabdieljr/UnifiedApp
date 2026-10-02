
'use client';

import React, { useState, useMemo, ReactNode, useOptimistic, startTransition, useEffect } from 'react';
import { dateLocale } from '@/i18n/dates';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { formatDistanceToNow } from 'date-fns';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, orderBy, query, deleteDoc, getDoc, updateDoc, doc, getDocs, where } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem } from '@/components/ui/form';
import { createCommentAction, toggleCommentLikeAction, addCommentReactionAction } from '@/app/actions';
import { Loader2, ShieldAlert, Heart, Smile, ThumbsUp, Laugh, Sparkles, ThumbsDown, Angry, Heart as HeartIcon } from 'lucide-react';
import { Skeleton } from '../ui/skeleton';
import { Post } from './post-card';
import { useToast } from '@/hooks/use-toast';
import { usePermissions, CommunityActionKey } from '@/hooks/use-permissions';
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
} from "@/components/ui/alert-dialog"
import { ReportDialog } from './report-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { getIdTokenOrThrow } from '@/firebase/id-token';

export interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string;
  content: string;
  createdAt: { seconds: number; nanoseconds: number; };
  parentId?: string | null;
  postId?: string;
  likedBy?: string[];
  reactions?: { [key: string]: string[] };
}

const reactionEmojis: { [key: string]: React.ReactNode } = {
  like: <ThumbsUp className="h-4 w-4 text-blue-500" />,
  love: <HeartIcon className="h-4 w-4 text-red-500 fill-current" />,
  haha: <Laugh className="h-4 w-4 text-yellow-500" />,
  wow: <Sparkles className="h-4 w-4 text-orange-500" />,
  sad: <ThumbsDown className="h-4 w-4 text-gray-500" />,
  angry: <Angry className="h-4 w-4 text-red-700" />,
};

const commentFormSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty.').max(500, 'Comment too long.'),
  parentId: z.string().nullable().optional(),
});

// Helper function to recursively delete a comment and all its children
async function deleteCommentAndChildren(postId: string, commentId: string, firestore: any) {
  const commentRef = doc(firestore, 'posts', postId, 'comments', commentId);

  // Recursively delete children
  const repliesQuery = query(collection(firestore, 'posts', postId, 'comments'), where('parentId', '==', commentId));
  const repliesSnapshot = await getDocs(repliesQuery);
  const deletePromises = repliesSnapshot.docs.map(doc => deleteCommentAndChildren(postId, doc.id, firestore));
  await Promise.all(deletePromises);

  // Delete the comment itself
  await deleteDoc(commentRef);

  return repliesSnapshot.size + 1; // Return total number of deleted comments
}

function CommentItem({ comment, post, onAction, children, onAddComment, canReply = true, canReact = true }: {
  comment: Comment,
  post: Post,
  onAction: () => void,
  children?: ReactNode,
  onAddComment: (values: z.infer<typeof commentFormSchema>) => Promise<void>,
  canReply?: boolean,
  canReact?: boolean,
}) {
  const t = useTranslations('community.comments');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { user, userRole } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isReplying, setIsReplying] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showReplies, setShowReplies] = useState(true);
  const [isLiking, setIsLiking] = useState(false);
  const [isReacting, setIsReacting] = useState(false);

  const getInitials = (name: string) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length > 1) return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  const formattedDate = comment.createdAt
    ? formatDistanceToNow(new Date(comment.createdAt.seconds * 1000), { addSuffix: true, locale: dateLocale(locale) })
    : tc('justNow');

  const canDelete = user && (user.uid === comment.authorId || user.uid === post.authorId || userRole === 'Admin');

  const handleDelete = async () => {
    if (!user || !canDelete || !firestore) return;
    setIsDeleting(true);
    try {
      const deletedCount = await deleteCommentAndChildren(post.id, comment.id, firestore);
      const postRef = doc(firestore, 'posts', post.id);
      const postSnap = await getDoc(postRef);
      if (postSnap.exists()) {
        const currentCount = postSnap.data().commentsCount || 0;
        await updateDoc(postRef, {
          commentsCount: Math.max(0, currentCount - deletedCount)
        });
      }

      toast({ title: t('deleted') });
      onAction();
    } catch (error: any) {
      toast({ variant: "destructive", title: tc('error'), description: error.message });
    }
    setIsDeleting(false);
  };

  // Optimistic State
  const [optimisticLikedBy, setOptimisticLikedBy] = useState<string[]>(comment.likedBy || []);
  const [optimisticReactions, setOptimisticReactions] = useState<{ [key: string]: string[] }>(comment.reactions || {});

  // Sync with props when they change (server update)
  useEffect(() => {
    setOptimisticLikedBy(comment.likedBy || []);
    setOptimisticReactions(comment.reactions || {});
  }, [comment.likedBy, comment.reactions]);

  const handleLike = async () => {
    if (!user) {
      toast({ variant: 'destructive', title: tc('authRequired'), description: t('authLike') });
      return;
    }

    // Optimistic Update
    const currentLikedBy = [...optimisticLikedBy];
    const isLiked = currentLikedBy.includes(user.uid);
    let newLikedBy;

    if (isLiked) {
      newLikedBy = currentLikedBy.filter(id => id !== user.uid);
    } else {
      newLikedBy = [...currentLikedBy, user.uid];
    }
    setOptimisticLikedBy(newLikedBy);

    // Call Server Action
    setIsLiking(true);
    const startTime = Date.now();

    // Warn if taking too long (>3s)
    const timeoutId = setTimeout(() => {
      console.warn('[CommentItem] Like action is taking longer than 3s...');
      toast({ title: tc('slowNetwork'), description: t('slowLike'), variant: 'default' });
    }, 3000);

    try {
      const result = await toggleCommentLikeAction(await getIdTokenOrThrow(), { postId: post.id, commentId: comment.id });
      console.log(`[CommentItem] Like saved in ${Date.now() - startTime}ms`);
      clearTimeout(timeoutId);

      if (result.error) {
        // Revert on error
        setOptimisticLikedBy(currentLikedBy);
        toast({ variant: 'destructive', title: tc('error'), description: result.error });
      } else {
        toast({ title: tc('success'), description: t('likeSaved'), duration: 2000 });
      }
    } catch (error) {
      clearTimeout(timeoutId);
      setOptimisticLikedBy(currentLikedBy);
      toast({ variant: 'destructive', title: tc('connectionFailed'), description: t('likeFailed') });
    }
    setIsLiking(false);
    onAction();
  };

  const handleReaction = async (reaction: string) => {
    if (!user) {
      toast({ variant: 'destructive', title: tc('authRequired'), description: t('authReact') });
      return;
    }

    // Optimistic Update
    const currentReactions = { ...optimisticReactions };
    const newReactions = { ...currentReactions };

    // Remove user from all other reactions
    Object.keys(newReactions).forEach(key => {
      newReactions[key] = (newReactions[key] || []).filter(uid => uid !== user.uid);
    });

    // Add user to new reaction (toggle logic if needed, but per action implementation it looks like set)
    if (!newReactions[reaction]) newReactions[reaction] = [];
    if (!newReactions[reaction].includes(user.uid)) {
      newReactions[reaction] = [...newReactions[reaction], user.uid];
    }

    setOptimisticReactions(newReactions);

    // Call Server Action
    setIsReacting(true);
    const startTime = Date.now();

    // Warn if taking too long (>3s)
    const timeoutId = setTimeout(() => {
      console.warn('[CommentItem] Reaction action is taking longer than 3s...');
      toast({ title: tc('slowNetwork'), description: t('slowReact'), variant: 'default' });
    }, 3000);

    try {
      const result = await addCommentReactionAction(await getIdTokenOrThrow(), { postId: post.id, commentId: comment.id, reaction });
      console.log(`[CommentItem] Reaction saved in ${Date.now() - startTime}ms`);
      clearTimeout(timeoutId);

      if (result.error) {
        // Revert on error
        setOptimisticReactions(currentReactions);
        toast({ variant: 'destructive', title: tc('error'), description: result.error });
      } else {
        toast({ title: tc('success'), description: t('reactionSaved'), duration: 2000 });
      }
    } catch (error) {
      clearTimeout(timeoutId);
      setOptimisticReactions(currentReactions);
      toast({ variant: 'destructive', title: tc('connectionFailed'), description: t('reactionFailed') });
    }
    setIsReacting(false);
    onAction();
  };

  const hasLiked = user && optimisticLikedBy.includes(user.uid);
  const likesCount = optimisticLikedBy.length;

  const visibleReactions = optimisticReactions
    ? Object.entries(optimisticReactions)
      .map(([emoji, users]) => ({ emoji, count: users.length }))
      .filter(r => r.count > 0)
    : [];

  return (
    <div className="flex items-start gap-3">
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarImage src={comment.authorAvatarUrl} alt={comment.authorName} />
        <AvatarFallback>{getInitials(comment.authorName)}</AvatarFallback>
      </Avatar>
      <div className="flex-1 space-y-1">
        <div className="text-sm">
          <span className="font-semibold">{comment.authorName}</span>
          <span className="ml-2 whitespace-pre-wrap">{comment.content}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{formattedDate}</span>
          {user && (
            <>
              <span>·</span>
              <button onClick={handleLike} disabled={isLiking} className={cn("font-medium hover:underline flex items-center gap-1", hasLiked && "text-red-500")}>
                <Heart className={cn("h-3 w-3", hasLiked && "fill-current")} />
                {likesCount > 0 && <span>{likesCount}</span>}
              </button>
              {canReact && (
                <>
                  <span>·</span>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button disabled={isReacting} className="font-medium hover:underline flex items-center gap-1">
                        <Smile className="h-3 w-3" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-1">
                      <div className="flex gap-1">
                        {Object.entries(reactionEmojis).map(([name, icon]) => (
                          <Button key={name} variant="ghost" size="icon" className="h-7 w-7 rounded-full" onClick={() => handleReaction(name)}>
                            {icon}
                          </Button>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                </>
              )}
              {visibleReactions.length > 0 && (
                <span className="flex items-center gap-1">
                  {visibleReactions.slice(0, 3).map(({ emoji }) => (
                    <span key={emoji}>{reactionEmojis[emoji]}</span>
                  ))}
                </span>
              )}
              {canReply && (
                <>
                  <span>·</span>
                  <button onClick={() => setIsReplying(!isReplying)} className="font-medium hover:underline">{tc('reply')}</button>
                </>
              )}
            </>
          )}
          {canDelete && (
            <>
              <span>·</span>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button className="font-medium text-destructive hover:underline">{tc('delete')}</button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{tc('areYouSure')}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t('deleteBody')}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{tc('cancel')}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
                      {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {tc('delete')}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
          <span>·</span>
          <ReportDialog type="comment" contentId={comment.id} postId={post.id} reportedUserId={comment.authorId}>
            <button className="font-medium hover:underline">{tc('report')}</button>
          </ReportDialog>
        </div>
        {isReplying && (
          <div className="pl-4 border-l-2 border-muted">
            <CommentForm
              postId={post.id}
              parentId={comment.id}
              onCommentSubmitted={async (values) => {
                await onAddComment(values);
                setIsReplying(false);
                onAction();
              }}
              onCancel={() => setIsReplying(false)}
              autoFocus
            />
          </div>
        )}
        {children && React.Children.count(children) > 0 && (
          <>
            <button
              onClick={() => setShowReplies(!showReplies)}
              className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground mt-1"
            >
              <span className="w-6 h-px bg-muted-foreground/50" />
              {showReplies ? t('hideReplies') : t('viewReplies', { count: React.Children.count(children) })}
            </button>
            {showReplies && <div className="space-y-4 pl-4 border-l-2 border-muted mt-2">{children}</div>}
          </>
        )}
      </div>
    </div>
  );
}

const CommentForm = ({ postId, parentId = null, onCommentSubmitted, onCancel, autoFocus = false }: { postId: string, parentId?: string | null, onCommentSubmitted: (values: z.infer<typeof commentFormSchema>) => Promise<void>, onCancel?: () => void, autoFocus?: boolean }) => {
  const { user } = useUser();
  const t = useTranslations('community.comments');
  const tc = useTranslations('common');
  const form = useForm<z.infer<typeof commentFormSchema>>({
    resolver: zodResolver(commentFormSchema),
    defaultValues: { content: '', parentId: parentId },
    mode: 'onChange',
  });
  const { isSubmitting } = form.formState;

  async function onSubmit(values: z.infer<typeof commentFormSchema>) {
    if (!user) return;
    try {
      await onCommentSubmitted(values);
      form.reset({ content: '', parentId: parentId });
    } catch (error: any) {
      form.setError('content', { type: 'manual', message: error.message || t('postFailed') });
    }
  }

  return (
    <div className="flex items-start gap-3">
      <Avatar className="h-8 w-8">
        <AvatarImage src={user?.photoURL || ''} alt={user?.displayName || ''} />
        <AvatarFallback>{user?.displayName?.charAt(0) || 'U'}</AvatarFallback>
      </Avatar>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="w-full space-y-2">
          <FormField
            control={form.control}
            name="content"
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Textarea
                    placeholder={parentId ? t('writeReply') : t('writeComment')}
                    className="min-h-[40px] resize-none"
                    rows={1}
                    {...field}
                    autoFocus={autoFocus}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <div className="flex justify-end gap-2">
            {onCancel && (
              <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={isSubmitting}>
                {tc('cancel')}
              </Button>
            )}
            <Button type="submit" size="sm" disabled={isSubmitting || !form.formState.isValid}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : tc('post')}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

const renderCommentsRecursive = (
  comments: (Comment & { children: any[] })[],
  post: Post,
  onAction: () => void,
  onAddComment: (values: z.infer<typeof commentFormSchema>) => Promise<void>,
  canReply: boolean = true,
  canReact: boolean = true
) => {
  return comments.map(comment => (
    <CommentItem key={comment.id} comment={comment} post={post} onAction={onAction} onAddComment={onAddComment} canReply={canReply} canReact={canReact}>
      {comment.children && comment.children.length > 0 && renderCommentsRecursive(comment.children, post, onAction, onAddComment, canReply, canReact)}
    </CommentItem>
  ));
};


export function CommentSection({ post }: { post: Post }) {
  const t = useTranslations('community.comments');
  const tc = useTranslations('common');
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const { hasCommunityAction } = usePermissions();

  // Permission checks
  const canComment = hasCommunityAction('comment');
  const canReply = hasCommunityAction('reply');
  const canReact = hasCommunityAction('react');

  const commentsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'posts', post.id, 'comments'), orderBy('createdAt', 'asc'));
  }, [firestore, post.id]);

  const { data: allComments, isLoading } = useCollection<Comment>(commentsQuery);

  // Optimistic UI for comments
  const [optimisticComments, addOptimisticComment] = useOptimistic(
    allComments || [],
    (state: Comment[], newComment: Comment) => {
      // Prevent duplicates if firestore updates before optimized state clears
      if (state.some(c => c.id === newComment.id)) return state;
      return [...state, newComment];
    }
  );

  const handleCreateComment = async (values: z.infer<typeof commentFormSchema>) => {
    if (!user) return;

    const tempId = doc(collection(firestore!, 'dummy')).id;

    const newComment: Comment = {
      id: tempId,
      postId: post.id,
      parentId: values.parentId || null,
      authorId: user.uid,
      authorName: user.displayName || 'Anonymous',
      authorAvatarUrl: user.photoURL || '',
      content: values.content,
      createdAt: { seconds: Date.now() / 1000, nanoseconds: 0 },
      likedBy: [],
      reactions: {},
    };

    startTransition(() => {
      addOptimisticComment(newComment);
    });

    const startTime = Date.now();

    // Warn if taking too long (>3s)
    const timeoutId = setTimeout(() => {
      console.warn('[CommentSection] Comment action is taking longer than 3s...');
      toast({ title: tc('slowNetwork'), description: t('slowComment'), variant: 'default' });
    }, 3000);

    try {
      const idToken = await user.getIdToken();
      const result = await createCommentAction({
        idToken,
        postId: post.id,
        parentId: values.parentId || null,
        content: values.content,
        commentId: tempId,
      });

      console.log(`[CommentSection] Comment created in ${Date.now() - startTime}ms`);
      clearTimeout(timeoutId);

      if (result.error) {
        toast({ variant: 'destructive', title: tc('error'), description: result.error });
      } else {
        toast({ title: t('posted'), description: t('postedBody'), duration: 3000 });
      }
    } catch (e: any) {
      clearTimeout(timeoutId);
      toast({ variant: 'destructive', title: tc('error'), description: t('postFailed') });
    }
  };

  const commentsTree = useMemo(() => {
    // specific check for loading state to avoid flash of empty
    const sourceComments = (optimisticComments.length > 0) ? optimisticComments : (allComments || []);

    const map: { [key: string]: Comment & { children: any[] } } = {};
    const roots: (Comment & { children: any[] })[] = [];

    sourceComments.forEach(comment => {
      map[comment.id] = { ...comment, children: [] };
    });

    sourceComments.forEach(comment => {
      if (comment.parentId && map[comment.parentId]) {
        map[comment.parentId].children.push(map[comment.id]);
      } else {
        roots.push(map[comment.id]);
      }
    });

    return roots;
  }, [optimisticComments, allComments]);

  return (
    <div className="space-y-6 pt-4">
      {/* Only show comment form if user has comment permission */}
      {canComment ? (
        <CommentForm postId={post.id} onCommentSubmitted={handleCreateComment} />
      ) : user ? (
        <p className="text-sm text-center text-muted-foreground py-2 bg-muted/50 rounded-md">
          {t('noPermission')}
        </p>
      ) : null}

      {isLoading ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        </div>
      ) : commentsTree.length > 0 ? (
        <div className="space-y-4">
          {renderCommentsRecursive(commentsTree, post, () => { }, handleCreateComment, canReply, canReact)}
        </div>
      ) : (
        <p className="text-sm text-center text-muted-foreground py-4">{t('empty')}</p>
      )}
    </div>
  );
}

