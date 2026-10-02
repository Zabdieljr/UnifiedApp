

'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUser } from '@/firebase';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormMessage, FormLabel } from '@/components/ui/form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, PlusCircle, X, Smile, CheckCircle, UploadCloud, Link as LinkIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { getAllTopicsWithSubtopicsAction, createPostAction, incrementPostReshareCountAction } from '@/app/actions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Topic, SubTopicWithChildren } from '@/app/actions/topic-actions';
import Image from 'next/image';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { AttachMediaDialog } from './attach-media-dialog';
import { Progress } from '@/components/ui/progress';
import { Card } from '@/components/ui/card';
import { Separator } from '../ui/separator';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface UploadProgress {
  file: File;
  progress: number;
  status: 'uploading' | 'complete' | 'error';
  url?: string;
  error?: string;
}

const formSchema = z.object({
  content: z.string().min(1, 'Post content cannot be empty.').max(2000, 'Post cannot exceed 2000 characters.'),
  topicId: z.string({ required_error: 'Please select a topic for your post.' }).min(1, 'A topic is required.'),
  embedUrl: z.string().url("Please enter a valid URL.").optional().or(z.literal('')),
  resharedFromId: z.string().optional(),
  callToActionText: z.string().optional(),
  callToActionUrl: z.string().url("Please enter a valid URL.").optional().or(z.literal('')),
});

const emojis = ['😀', '😂', '😍', '🤔', '😢', '😡', '👍', '👎', '❤️', '🎉', '🙏', '💯'];

interface NewPostFormProps {
  initialContent?: string;
  topicId?: string;
  onPostSubmit?: () => void;
  resharedFromId?: string;
}

type TopicNode = Topic | SubTopicWithChildren;

// Recursive component to render dropdowns for each level
const TopicLevelSelector = ({ level, topics, onSelect, selectedId, disabled }: { level: number, topics: TopicNode[], onSelect: (topicId: string) => void, selectedId: string | null, disabled: boolean }) => {
  const t = useTranslations('community.composer');
  return (
    <Select onValueChange={onSelect} value={selectedId || ""} disabled={disabled}>
      <FormControl>
        <SelectTrigger>
          <SelectValue placeholder={t('selectLevel', { level: level + 1 })} />
        </SelectTrigger>
      </FormControl>
      <SelectContent>
        {topics.map(topic => (
          <SelectItem key={topic.id} value={topic.id}>
            {'title' in topic ? topic.title : topic.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export function NewPostForm({ initialContent, topicId: initialTopicId, onPostSubmit, resharedFromId }: NewPostFormProps) {
  const { user, isUserLoading } = useUser();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLinkFields, setShowLinkFields] = useState(false);
  const { toast } = useToast();
  const t = useTranslations('community.composer');
  const tc = useTranslations('common');
  // Same rules as formSchema, with messages in the member's language
  const localizedSchema = useMemo(() => z.object({
    content: z.string().min(1, t('empty')).max(2000, t('tooLong')),
    topicId: z.string({ required_error: t('selectTopic') }).min(1, t('topicRequired')),
    embedUrl: z.string().url(t('validUrl')).optional().or(z.literal('')),
    resharedFromId: z.string().optional(),
    callToActionText: z.string().optional(),
    callToActionUrl: z.string().url(t('validUrl')).optional().or(z.literal('')),
  }), [t]);

  const [topicTree, setTopicTree] = useState<(Topic & { subTopics?: SubTopicWithChildren[] })[]>([]);
  const [selectionPath, setSelectionPath] = useState<string[]>([]);

  const [uploads, setUploads] = useState<UploadProgress[]>([]);

  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    async function fetchTopics() {
      try {
        const result = await getAllTopicsWithSubtopicsAction();
        if (result.error) {
          console.error('[NewPostForm] Error fetching topics:', result.error);
        } else if (result.topics) {
          setTopicTree(result.topics);
        }
      } catch (error) {
        console.error('[NewPostForm] Failed to fetch topics:', error);
      }
    }
    fetchTopics();
  }, []);


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(localizedSchema),
    defaultValues: {
      content: initialContent || '',
      topicId: initialTopicId || '',
      embedUrl: '',
      resharedFromId: resharedFromId || '',
      callToActionText: '',
      callToActionUrl: '',
    },
  });

  useEffect(() => {
    if (initialContent) form.setValue('content', initialContent);
    if (initialTopicId) {
      form.setValue('topicId', initialTopicId);
      // Note: Pre-populating the full path for an initialTopicId is complex and deferred.
      // The form will submit the correct ID, but the dropdowns won't be pre-selected.
    }
    if (resharedFromId) form.setValue('resharedFromId', resharedFromId);
  }, [initialContent, initialTopicId, resharedFromId, form]);

  const handleTopicSelection = (level: number, topicId: string) => {
    const newPath = [...selectionPath.slice(0, level), topicId];
    setSelectionPath(newPath);
    form.setValue('topicId', topicId);
    form.trigger('topicId');
  };

  const topicLevels = useMemo(() => {
    const levels: { topics: TopicNode[], selectedId: string | null }[] = [{ topics: topicTree, selectedId: selectionPath[0] || null }];
    let currentTopics: TopicNode[] = topicTree;

    for (let i = 0; i < selectionPath.length; i++) {
      const selectedId = selectionPath[i];
      const foundNode = currentTopics.find(t => t.id === selectedId);
      const children = (foundNode && ('subTopics' in foundNode ? foundNode.subTopics : ('children' in foundNode ? foundNode.children : []))) || [];

      if (children.length > 0) {
        levels.push({ topics: children, selectedId: selectionPath[i + 1] || null });
        currentTopics = children;
      } else {
        break;
      }
    }
    return levels;
  }, [topicTree, selectionPath]);


  const handleEmojiSelect = (emoji: string) => {
    const textarea = contentTextareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = textarea.value;
      const newText = text.substring(0, start) + emoji + text.substring(end);
      form.setValue('content', newText, { shouldValidate: true });

      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + emoji.length, start + emoji.length);
      }, 0);
    }
  };

  const startUploads = (files: File[]) => {
    const newUploads = files.map(file => ({
      file,
      progress: 0,
      status: 'uploading' as const,
    }));
    setUploads(prev => [...prev, ...newUploads]);

    newUploads.forEach(upload => {
      if (!user) {
        setUploads(prev => prev.map(u => u === upload ? { ...u, status: 'error', error: t('notLoggedIn') } : u));
        return;
      }
      const storage = getStorage();
      const storageRef = ref(storage, `posts/${user.uid}/${Date.now()}_${upload.file.name}`);
      const uploadTask = uploadBytesResumable(storageRef, upload.file);

      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploads(prev => prev.map(u => u.file === upload.file ? { ...u, progress } : u));
        },
        (error) => {
          setUploads(prev => prev.map(u => u.file === upload.file ? { ...u, status: 'error', error: error.message } : u));
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          setUploads(prev => prev.map(u => u.file === upload.file ? { ...u, status: 'complete', url: downloadURL, progress: 100 } : u));
        }
      );
    });
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
      setError(t('mustLogin'));
      return;
    }
    if (uploads.some(u => u.status === 'uploading')) {
      toast({
        variant: 'destructive',
        title: t('wait'),
        description: t('stillUploading'),
      });
      return;
    }
    setError(null);
    setIsSubmitting(true);
    const startTime = Date.now();

    // Warn if taking too long (>3s)
    const timeoutId = setTimeout(() => {
      console.warn('[NewPostForm] Post action is taking longer than 3s...');
      toast({ title: tc('slowNetwork'), description: t('slowPost'), variant: 'default' });
    }, 3000);

    try {
      const idToken = await user.getIdToken();

      const formData = new FormData();
      formData.append('idToken', idToken);
      formData.append('content', values.content);
      formData.append('topicId', values.topicId);
      if (values.embedUrl) {
        formData.append('embedUrl', values.embedUrl);
      }
      if (values.resharedFromId) {
        formData.append('resharedFromId', values.resharedFromId);
      }
      if (values.callToActionText && values.callToActionUrl) {
        formData.append('callToActionText', values.callToActionText);
        formData.append('callToActionUrl', values.callToActionUrl);
      }

      uploads.filter(u => u.status === 'complete' && u.url).forEach(u => {
        // const mediaFile = new File([u.file], u.file.name, { type: u.file.type });
        // formData.append('mediaFiles[]', mediaFile); // DO NOT SEND FILE - Too big for server action
        formData.append('mediaUrls[]', u.url!);
        formData.append('mediaTypes[]', u.file.type); // Send type string instead
      });

      const result = await createPostAction(formData);
      console.log(`[NewPostForm] Post created in ${Date.now() - startTime}ms`);
      clearTimeout(timeoutId);

      if (result.error) {
        setError(result.error);
      } else {
        if (values.resharedFromId) {
          await incrementPostReshareCountAction(await getIdTokenOrThrow(), values.resharedFromId);
        }
        toast({
          title: t('submitted'),
          description: t('submittedBody'),
        });
        form.reset();
        setUploads([]);
        setSelectionPath([]);
        setShowLinkFields(false);
        onPostSubmit?.();
      }
    } catch (e: any) {
      clearTimeout(timeoutId);
      setError(e.message || 'An unexpected client-side error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length > 1) {
      return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  }

  if (isUserLoading) {
    return null;
  }

  const handleMediaAttach = (files: File[], url?: string) => {
    startUploads(files);
    if (url) {
      form.setValue('embedUrl', url);
    }
  };

  const removeUpload = (file: File) => {
    setUploads(prev => prev.filter(u => u.file !== file));
  };

  return (
    <div className="flex items-start gap-4">
      <Avatar>
        <AvatarImage src={user?.photoURL || ''} alt={user?.displayName || 'User'} />
        <AvatarFallback>{getInitials(user?.displayName)}</AvatarFallback>
      </Avatar>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="w-full space-y-4">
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
                <FormControl>
                  <Textarea
                    {...field}
                    ref={contentTextareaRef}
                    placeholder={t('placeholder')}
                    className="bg-muted border-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="topicId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('topic')}</FormLabel>
                <div className="space-y-2">
                  {topicLevels.map((level, index) => (
                    <TopicLevelSelector
                      key={index}
                      level={index}
                      topics={level.topics}
                      selectedId={level.selectedId}
                      onSelect={(topicId) => handleTopicSelection(index, topicId)}
                      disabled={!!initialTopicId}
                    />
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {uploads.length > 0 && (
            <div className="space-y-2">
              {uploads.map((upload, index) => (
                <Card key={index} className="flex items-center p-2 gap-2">
                  <div className="relative h-12 w-12 flex-shrink-0">
                    <Image
                      src={URL.createObjectURL(upload.file)}
                      alt={`preview ${index}`}
                      fill
                      sizes="48px"
                      className="object-cover rounded-md"
                    />
                    {upload.status === 'uploading' && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <Loader2 className="h-6 w-6 text-white animate-spin" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-medium truncate">{upload.file.name}</p>
                    {upload.status === 'uploading' && (
                      <div className="flex items-center gap-2">
                        <Progress value={upload.progress} className="h-2 w-full" />
                        <span className="text-xs text-muted-foreground">{Math.round(upload.progress)}%</span>
                      </div>
                    )}
                    {upload.status === 'complete' && (
                      <p className="text-xs text-green-600 flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" />
                        {t('uploadComplete')}
                      </p>
                    )}
                    {upload.status === 'error' && (
                      <p className="text-xs text-destructive truncate" title={upload.error}>
                        Error: {upload.error}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => removeUpload(upload.file)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </Card>
              ))}
            </div>
          )}


          {showLinkFields && (
            <div className="space-y-2 rounded-md border border-dashed p-3">
              <FormField
                control={form.control}
                name="callToActionUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input {...field} placeholder="https://example.com" type="url" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="callToActionText"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input {...field} placeholder={t('buttonText')} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}

          <div className="flex justify-between items-center">
            <div className='flex items-center gap-1'>
              <AttachMediaDialog onAttach={handleMediaAttach}>
                <Button size="sm" variant="ghost" type="button" title={t('attachMedia')}>
                  <UploadCloud className="h-5 w-5 text-muted-foreground mr-2" />
                  {t('attach')}
                </Button>
              </AttachMediaDialog>
              <Separator orientation="vertical" className="h-6" />
              <Popover>
                <PopoverTrigger asChild>
                  <Button size="sm" variant="ghost" type="button" title={t('addEmoji')}>
                    <Smile className="h-5 w-5 text-muted-foreground mr-2" />
                    {t('emoji')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-2">
                  <div className="grid grid-cols-6 gap-1">
                    {emojis.map(emoji => (
                      <Button
                        key={emoji}
                        variant="ghost"
                        size="icon"
                        className="text-lg"
                        onClick={() => handleEmojiSelect(emoji)}
                      >
                        {emoji}
                      </Button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
              <Separator orientation="vertical" className="h-6" />
              <Button
                size="sm"
                variant={showLinkFields ? 'secondary' : 'ghost'}
                type="button"
                title={t('addLink')}
                onClick={() => setShowLinkFields(v => !v)}
              >
                <LinkIcon className="h-5 w-5 text-muted-foreground mr-2" />
                {t('link')}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  if (form.getValues('content')) {
                    if (!window.confirm(t('discard'))) return;
                  }
                  form.reset();
                  setUploads([]);
                  setSelectionPath([]);
                  setShowLinkFields(false);
                  onPostSubmit?.();
                }}
              >
                {tc('cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting || uploads.some(u => u.status === 'uploading')}>
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <PlusCircle className="mr-2 h-4 w-4" />
                )}
                {tc('post')}
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}




