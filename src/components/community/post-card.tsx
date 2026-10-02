
'use client';

import Image from 'next/image';
import { dateLocale } from '@/i18n/dates';
import { useLocale, useTranslations } from 'next-intl';
import { formatDistanceToNow } from 'date-fns';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Heart, MessageCircle, MoreHorizontal, Smile, ThumbsUp, Heart as HeartIcon, Laugh, Angry, ThumbsDown, Sparkles, Paperclip, FileText, Edit, Trash2, Share2, Link as LinkIcon, Eye, Repeat, ShieldAlert, ChevronLeft, ChevronRight, X as XIcon, ImageIcon } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '../ui/badge';
import { useUser } from '@/firebase';
import { toggleLikeAction, addOrUpdateReactionAction, incrementPostViewAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useState, useOptimistic, useEffect, startTransition } from 'react';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { Dialog, DialogContent, DialogClose } from '@/components/ui/dialog';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { EditPostDialog } from './edit-post-dialog';
import { DeletePostDialog } from './delete-post-dialog';
import { Separator } from '../ui/separator';
import { CommentSection } from './comment-section';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { ResharePostDialog } from './reshare-post-dialog';
import { ReportDialog } from './report-dialog';
import { usePermissions } from '@/hooks/use-permissions';
import { BookmarkButton } from './bookmark-button';
import { AuthorProfileCard } from './author-profile-card';
import { getIdTokenOrThrow } from '@/firebase/id-token';

export interface MediaItem {
  url: string;
  type: 'image' | 'video' | 'pdf' | 'audio' | 'embed';
}

export interface Post {
  id: string;
  /** Hidden by an admin (kept in the database, never shown) */
  hidden?: boolean;
  /** Written by an AI agent (shows an "AI Agent" badge) */
  authorIsAgent?: boolean;
  authorId: string;
  authorName: string;
  authorAvatarUrl?: string;
  authorTitle?: string;
  content: string;
  topicId: string;
  topicPath?: string[];
  media?: MediaItem[];
  likedBy?: string[];
  commentsCount: number;
  createdAt: { seconds: number, nanoseconds: number };
  reactions?: { [key: string]: string[] };
  communityId: string;
  views?: number;
  reshareCount?: number;
  callToAction?: { text: string; url: string };
}

interface PostCardProps {
  post: Post;
  priority?: boolean;
}

const reactionEmojis: { [key: string]: React.ReactNode } = {
  like: <ThumbsUp className="h-4 w-4 text-blue-500" />,
  love: <HeartIcon className="h-4 w-4 text-red-500 fill-current" />,
  haha: <Laugh className="h-4 w-4 text-yellow-500" />,
  wow: <Sparkles className="h-4 w-4 text-orange-500" />,
  sad: <ThumbsDown className="h-4 w-4 text-gray-500" />,
  angry: <Angry className="h-4 w-4 text-red-700" />,
};

function getYouTubeEmbedUrl(url: string): string | null {
  let videoId = null;
  try {
    const urlObj = new URL(url);
    if (urlObj.hostname === 'www.youtube.com' || urlObj.hostname === 'youtube.com') {
      videoId = urlObj.searchParams.get('v');
    } else if (urlObj.hostname === 'youtu.be') {
      videoId = urlObj.pathname.slice(1);
    }
  } catch (e) {
    return null;
  }
  return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
}


export function PostCard({ post, priority = false }: PostCardProps) {
  const t = useTranslations('community.post');
  const locale = useLocale();
  const { user } = useUser();
  const { toast } = useToast();
  const [isLiking, setIsLiking] = useState(false);
  const [isReacting, setIsReacting] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const imageItems = post.media?.filter(m => m.type === 'image') ?? [];
  const openLightbox = (url: string) => {
    const idx = imageItems.findIndex(m => m.url === url);
    if (idx !== -1) setLightboxIndex(idx);
  };
  const closeLightbox = () => setLightboxIndex(null);
  const lightboxPrev = () => setLightboxIndex(i => (i !== null && i > 0 ? i - 1 : i));
  const lightboxNext = () => setLightboxIndex(i => (i !== null && i < imageItems.length - 1 ? i + 1 : i));

  useEffect(() => {
    // This is a simple implementation. For production, you might want to avoid
    // counting views from the same user repeatedly in a short time.
    getIdTokenOrThrow().then(t => incrementPostViewAction(t, post.id));
  }, [post.id]);

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length > 1) {
      return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const formattedDate = post.createdAt
    ? formatDistanceToNow(new Date(post.createdAt.seconds * 1000), { addSuffix: true, locale: dateLocale(locale) })
    : t('justNow');

  // Optimistic UI for likes
  const [optimisticLikes, toggleOptimisticLikes] = useOptimistic(
    post.likedBy || [],
    (state, userId: string) => {
      if (state.includes(userId)) {
        return state.filter(id => id !== userId);
      } else {
        return [...state, userId];
      }
    }
  );

  // Optimistic UI for reactions
  const [optimisticReactions, setOptimisticReactions] = useOptimistic(
    post.reactions || {},
    (state: { [key: string]: string[] }, newReaction: { userId: string, reaction: string }) => {
      const newState = { ...state };
      // Remove user from all reaction types (mutually exclusive)
      Object.keys(newState).forEach(key => {
        newState[key] = (newState[key] || []).filter(uid => uid !== newReaction.userId);
      });

      // Add to new reaction
      // Note: Server currently does not toggle off if clicking same, so we match that.
      // If we want toggle off, we'd check if they were already in it before filtering.
      if (!newState[newReaction.reaction]) {
        newState[newReaction.reaction] = [];
      }
      newState[newReaction.reaction].push(newReaction.userId);

      return newState;
    }
  );

  const hasLiked = user && optimisticLikes.includes(user.uid);
  const likesCount = optimisticLikes.length;

  const isAuthor = user?.uid === post.authorId;
  const { hasPermission, hasCommunityAction } = usePermissions();
  const canModerate = hasPermission('Community', 'delete'); // Moderators/Admins can delete posts
  const canReact = hasCommunityAction('react');

  const handleLike = async () => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: t('authTitle'),
        description: t('authLike'),
      });
      return;
    }

    startTransition(() => {
      toggleOptimisticLikes(user.uid);
    });
    setIsLiking(true);
    const startTime = Date.now();

    // Warn if taking too long (>3s)
    const timeoutId = setTimeout(() => {
      console.warn('[PostCard] Like action is taking longer than 3s...');
      toast({ title: t('slow'), description: t('slowLike'), variant: 'default' });
    }, 3000);

    try {
      const result = await toggleLikeAction(await getIdTokenOrThrow(), { postId: post.id });
      console.log(`[PostCard] Like saved in ${Date.now() - startTime}ms`);
      clearTimeout(timeoutId);

      if (result.error) {
        // Revert optimistic update on error
        startTransition(() => {
          toggleOptimisticLikes(user.uid);
        });
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.error,
        });
      } else {
        toast({ title: t('success'), description: t('likeSaved'), duration: 2000 });
      }
    } catch (error) {
      clearTimeout(timeoutId);
      startTransition(() => {
        toggleOptimisticLikes(user.uid);
      });
      toast({ variant: 'destructive', title: t('connectionFailed'), description: t('likeFailed') });
    }
    setIsLiking(false);
  }

  const handleReaction = async (reaction: string) => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: t('authTitle'),
        description: t('authReact'),
      });
      return;
    }

    startTransition(() => {
      setOptimisticReactions({ userId: user.uid, reaction });
    });

    setIsReacting(true);
    const startTime = Date.now();

    // Warn if taking too long (>3s)
    const timeoutId = setTimeout(() => {
      console.warn('[PostCard] Reaction action is taking longer than 3s...');
      toast({ title: t('slow'), description: t('slowReact'), variant: 'default' });
    }, 3000);

    try {
      const result = await addOrUpdateReactionAction(await getIdTokenOrThrow(), { postId: post.id, reaction });
      console.log(`[PostCard] Reaction saved in ${Date.now() - startTime}ms`);
      clearTimeout(timeoutId);

      if (result.error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.error,
        });
        // Note: We don't easily revert reactions here as complex state, relying on revalidation or next reload if failed.
      } else {
        toast({ title: t('success'), description: t('reactionSaved'), duration: 2000 });
      }
    } catch (error) {
      clearTimeout(timeoutId);
      toast({ variant: 'destructive', title: t('connectionFailed'), description: t('reactionFailed') });
    }
    setIsReacting(false);
  };

  const handleCopyLink = () => {
    const postUrl = `${window.location.origin}/community?post=${post.id}`;
    navigator.clipboard.writeText(postUrl).then(() => {
      toast({ title: t('linkCopied'), description: t('linkCopiedBody') });
    }, () => {
      toast({ variant: 'destructive', title: t('error'), description: t('copyFailed') });
    });
  };

  const visibleReactions = optimisticReactions ?
    Object.entries(optimisticReactions)
      .map(([emoji, users]) => ({ emoji, count: users.length, users }))
      .filter(r => r.count > 0)
      .sort((a, b) => b.count - a.count)
    : [];

  const renderMedia = (mediaItem: MediaItem) => {
    switch (mediaItem.type) {
      case 'image':
        return (
          <button
            type="button"
            aria-label={t('viewFull')}
            onClick={() => openLightbox(mediaItem.url)}
            className="relative h-48 w-full max-w-sm overflow-hidden rounded-lg border bg-muted/20 block cursor-zoom-in"
          >
            <Image
              src={mediaItem.url}
              alt="Post image"
              fill
              className="object-cover"
              data-ai-hint="user generated content"
              sizes="(max-width: 640px) 100vw, 384px"
              priority={priority}
            />
          </button>
        );
      case 'video':
        return (
          <div className="relative h-48 w-full max-w-sm overflow-hidden rounded-lg border bg-black">
            <video src={mediaItem.url} controls className="w-full h-full object-contain">
              Your browser does not support the video tag.
            </video>
          </div>
        );
      case 'embed':
        const embedUrl = getYouTubeEmbedUrl(mediaItem.url);
        if (embedUrl) {
          return (
            <div className="relative h-48 w-full max-w-sm overflow-hidden rounded-lg border bg-black">
              <iframe
                src={embedUrl}
                className="w-full h-full"
                title={t('embedded')}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>
            </div>
          );
        }
        // Fallback for non-YouTube embeds to render as an image if it's an image link
        if (mediaItem.url.match(/\.(jpeg|jpg|gif|png)$/) || mediaItem.url.startsWith('data:image')) {
          return (
            <div className="relative aspect-video w-full overflow-hidden rounded-lg border">
              <Image src={mediaItem.url} alt="Post image" fill className="object-cover" data-ai-hint="user generated content" sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" />
            </div>
          );
        }
        return <a href={mediaItem.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">{mediaItem.url}</a>
      case 'pdf':
        return (
          <a href={mediaItem.url} target="_blank" rel="noopener noreferrer" className="block w-full">
            <Card className="hover:bg-muted h-full">
              <CardContent className="p-4 flex flex-col items-center justify-center h-full text-center">
                <FileText className="h-12 w-12 text-destructive" />
                <p className="font-medium mt-4">{t('viewPdf')}</p>
                <p className="text-xs text-muted-foreground truncate max-w-xs">{mediaItem.url.split('/').pop()}</p>
              </CardContent>
            </Card>
          </a>
        );
      case 'audio':
        return (
          <div className="w-full">
            <audio controls src={mediaItem.url} className="w-full">
              Your browser does not support the audio element.
            </audio>
          </div>
        );
      default:
        return null;
    }
  };


  // Calculate engagement score for visual indicator
  const engagementScore = (optimisticLikes.length || 0) + (post.commentsCount || 0) * 2 + (post.reshareCount || 0) * 3;
  const isHotPost = engagementScore > 10;

  return (
    <Card
      data-post-id={post.id}
      className={cn(
        "overflow-hidden transition-all duration-300",
        "bg-background/60 backdrop-blur-sm border-muted-foreground/10",
        "hover:bg-background/80 hover:shadow-xl hover:border-primary/20",
        "animate-fade-in-up",
        isHotPost && "ring-2 ring-orange-500/20"
      )}
    >
      {/* Hot post indicator */}
      {isHotPost && (
        <div className="absolute top-0 right-0 px-2 py-1 bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-medium rounded-bl-lg">
          🔥 Trending
        </div>
      )}
      <CardHeader className="flex flex-row items-center gap-4 p-4">
        <AuthorProfileCard
          authorId={post.authorId}
          authorName={post.authorName}
          authorAvatarUrl={post.authorAvatarUrl}
          authorTitle={post.authorTitle}
          showInlineActions={!isAuthor}
        >
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{formattedDate}</span>
            {post.authorIsAgent && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold text-violet-600 dark:text-violet-300">
                <Sparkles className="h-3 w-3" />
                {t('aiAgent')}
              </span>
            )}
          </div>
        </AuthorProfileCard>
        {(isAuthor || canModerate) && (
          <div className="ml-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>{t('actions')}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <EditPostDialog post={post}>
                  <DropdownMenuItem onSelect={e => e.preventDefault()}>
                    <Edit className="mr-2 h-4 w-4" />
                    <span>{t('edit')}</span>
                  </DropdownMenuItem>
                </EditPostDialog>
                <DeletePostDialog post={post}>
                  <DropdownMenuItem onSelect={e => e.preventDefault()} className="text-destructive focus:text-destructive">
                    <Trash2 className="mr-2 h-4 w-4" />
                    <span>{t('delete')}</span>
                  </DropdownMenuItem>
                </DeletePostDialog>
                <DropdownMenuSeparator />
                <ReportDialog type="post" contentId={post.id} postId={post.id} reportedUserId={post.authorId}>
                  <DropdownMenuItem onSelect={e => e.preventDefault()}>
                    <ShieldAlert className="mr-2 h-4 w-4" />
                    <span>{t('report')}</span>
                  </DropdownMenuItem>
                </ReportDialog>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </CardHeader>
      <CardContent className="px-4 pb-0 space-y-4">
        {/* Top media indicator */}
        {post.media && post.media.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap" aria-label={t('attached')}>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Paperclip className="h-3 w-3" />
              Media:
            </span>
            {post.media.map((item, idx) => (
              item.type === 'image' ? (
                <HoverCard key={idx} openDelay={200} closeDelay={100}>
                  <HoverCardTrigger asChild>
                    <button
                      type="button"
                      aria-label={t('previewImage', { n: idx + 1 })}
                      onClick={() => openLightbox(item.url)}
                      className="relative h-8 w-8 rounded overflow-hidden border border-muted-foreground/20 flex-shrink-0 cursor-zoom-in"
                    >
                      <Image src={item.url} alt={`Thumbnail ${idx + 1}`} fill sizes="32px" className="object-cover" />
                    </button>
                  </HoverCardTrigger>
                  <HoverCardContent className="w-48 p-1" side="top">
                    <div className="relative h-36 w-full overflow-hidden rounded">
                      <Image src={item.url} alt="Preview" fill sizes="192px" className="object-contain" />
                    </div>
                  </HoverCardContent>
                </HoverCard>
              ) : item.type === 'pdf' ? (
                <a
                  key={idx}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t('openPdf')}
                  className="h-8 w-8 rounded border border-muted-foreground/20 flex items-center justify-center flex-shrink-0 hover:bg-muted"
                >
                  <FileText className="h-4 w-4 text-destructive" />
                </a>
              ) : (
                <div key={idx} className="h-8 w-8 rounded border border-muted-foreground/20 flex items-center justify-center flex-shrink-0">
                  <ImageIcon className="h-4 w-4 text-muted-foreground" />
                </div>
              )
            ))}
          </div>
        )}

        {post.content.length > 1000 ? (
          <div className="max-h-[300px] overflow-y-auto scrollbar-thin pr-1">
            <p className="whitespace-pre-wrap text-sm">{post.content}</p>
          </div>
        ) : (
          <p className="whitespace-pre-wrap text-sm">{post.content}</p>
        )}

        {post.callToAction && (
          <a
            href={post.callToAction.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block"
          >
            <Button variant="outline" size="sm" className="gap-2">
              <LinkIcon className="h-4 w-4" />
              {post.callToAction.text}
            </Button>
          </a>
        )}

        {post.media && post.media.length > 0 && (
          <Carousel className="w-full">
            <CarouselContent>
              {post.media.map((mediaItem, index) => (
                <CarouselItem key={index} className="flex justify-center items-center">
                  <div className="w-full">
                    {renderMedia(mediaItem)}
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            {post.media.length > 1 && (
              <>
                <CarouselPrevious className="absolute left-2" />
                <CarouselNext className="absolute right-2" />
              </>
            )}
          </Carousel>
        )}

        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className='flex items-center gap-2'>
            {likesCount > 0 && (
              <div className="flex items-center gap-1">
                <Heart className="h-4 w-4 text-red-500 fill-red-500" />
                <span>{likesCount}</span>
              </div>
            )}
            {visibleReactions.length > 0 && (
              <div className='flex items-center gap-1.5'>
                {visibleReactions.map(({ emoji, count }) => (
                  <div key={emoji} className="flex items-center gap-0.5">
                    {reactionEmojis[emoji]}
                    <span className='text-xs'>{count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            {(post.views ?? 0) > 0 && (
              <div className="flex items-center gap-1" title={`${post.views} views`}>
                <Eye className="h-4 w-4" />
                <span>{post.views}</span>
              </div>
            )}
            {(post.reshareCount ?? 0) > 0 && (
              <div className="flex items-center gap-1" title={`${post.reshareCount} reshares`}>
                <Repeat className="h-4 w-4" />
                <span>{post.reshareCount}</span>
              </div>
            )}
            {post.commentsCount > 0 && (
              <button
                onClick={() => setShowComments(!showComments)}
                className="hover:underline flex items-center gap-1"
              >
                <MessageCircle className="h-4 w-4" />
                <span>{t('comments', { count: post.commentsCount })}</span>
              </button>
            )}
          </div>
        </div>
      </CardContent>
      <CardFooter className="p-4 flex-col items-stretch">
        <Separator className="my-2" />
        <div className="flex items-center justify-around">
          <Button variant="ghost" className="flex-1" onClick={handleLike} disabled={isLiking || !user}>
            <Heart className={cn("mr-2 h-4 w-4", hasLiked && 'fill-red-500 text-red-500')} />
            {t('like')}
          </Button>
          <Button variant="ghost" className="flex-1" onClick={() => setShowComments(!showComments)}>
            <MessageCircle className="mr-2 h-4 w-4" />
            {t('comment')}
          </Button>
          {canReact && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" className="flex-1" disabled={isReacting || !user}>
                  <Smile className="mr-2 h-4 w-4" />
                  {t('react')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-1">
                <div className="flex gap-1">
                  {Object.entries(reactionEmojis).map(([name, icon]) => (
                    <Button
                      key={name}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full"
                      onClick={() => handleReaction(name)}
                    >
                      {icon}
                    </Button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex-1">
                <Share2 className="mr-2 h-4 w-4" />
                {t('share')}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <ResharePostDialog post={post}>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                  <Repeat className="mr-2 h-4 w-4" />
                  {t('reshare')}
                </DropdownMenuItem>
              </ResharePostDialog>
              <DropdownMenuItem onClick={handleCopyLink}>
                <LinkIcon className="mr-2 h-4 w-4" />
                {t('copyLink')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(t('checkOut', { text: post.content }))}&url=${encodeURIComponent(`${window.location.origin}/community?post=${post.id}`)}`} target="_blank" rel="noopener noreferrer">
                  {t('shareX')}
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${window.location.origin}/community?post=${post.id}`)}`} target="_blank" rel="noopener noreferrer">
                  {t('shareFacebook')}
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={`https://api.whatsapp.com/send?text=${encodeURIComponent(t('checkOut', { text: `${window.location.origin}/community?post=${post.id}` }))}`} target="_blank" rel="noopener noreferrer">
                  {t('shareWhatsApp')}
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <BookmarkButton postId={post.id} variant="minimal" />
        </div>
        {showComments && (
          <>
            <Separator className="my-2" />
            <CommentSection post={post} />
          </>
        )}
      </CardFooter>

      {/* Image Lightbox */}
      <Dialog open={lightboxIndex !== null} onOpenChange={open => !open && closeLightbox()}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden rounded-2xl border border-border/50 bg-background/95 backdrop-blur-sm">
          <div className="relative flex items-center justify-center min-h-[400px] max-h-[80vh] bg-black/5">
            {lightboxIndex !== null && imageItems[lightboxIndex] && (
              <div className="relative w-full h-full flex items-center justify-center p-4">
                <div className="relative w-full max-h-[70vh] aspect-video">
                  <Image
                    src={imageItems[lightboxIndex].url}
                    alt={t('imageOf', { n: lightboxIndex + 1, total: imageItems.length })}
                    fill
                    className="object-contain rounded-lg"
                    sizes="(max-width: 768px) 100vw, 768px"
                  />
                </div>
              </div>
            )}

            {/* Close button */}
            <DialogClose asChild>
              <button
                type="button"
                aria-label={t('closeViewer')}
                className="absolute top-3 right-3 z-10 h-8 w-8 rounded-full bg-background/80 border border-border/50 flex items-center justify-center hover:bg-background transition-colors"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </DialogClose>

            {/* Prev / Next navigation */}
            {imageItems.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={t('prevImage')}
                  onClick={lightboxPrev}
                  disabled={lightboxIndex === 0}
                  className="absolute left-3 z-10 h-9 w-9 rounded-full bg-background/80 border border-border/50 flex items-center justify-center hover:bg-background transition-colors disabled:opacity-30"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label={t('nextImage')}
                  onClick={lightboxNext}
                  disabled={lightboxIndex === imageItems.length - 1}
                  className="absolute right-12 z-10 h-9 w-9 rounded-full bg-background/80 border border-border/50 flex items-center justify-center hover:bg-background transition-colors disabled:opacity-30"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {imageItems.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={t('goToImage', { n: i + 1 })}
                      onClick={() => setLightboxIndex(i)}
                      className={cn(
                        "h-1.5 rounded-full transition-all duration-200",
                        i === lightboxIndex ? "w-4 bg-primary" : "w-1.5 bg-muted-foreground/40"
                      )}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

