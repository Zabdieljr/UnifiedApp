'use client';

import { useState, useCallback, ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
  DialogDescription,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { UploadCloud, Link as LinkIcon, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useDropzone } from 'react-dropzone';

interface AttachMediaDialogProps {
  children: ReactNode;
  onAttach: (files: File[], url?: string) => void;
}

export function AttachMediaDialog({ children, onAttach }: AttachMediaDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [embedUrl, setEmbedUrl] = useState('');
  const { toast } = useToast();
  const t = useTranslations('community.composer');
  const tc = useTranslations('common');

  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: any[]) => {
    if (rejectedFiles.length > 0) {
      toast({
        variant: 'destructive',
        title: t('rejected'),
        description: t('rejectedBody'),
      });
    }
    if (acceptedFiles.length > 0) {
      onAttach(acceptedFiles);
      setIsOpen(false);
    }
  }, [onAttach, toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.png', '.gif'],
      'video/*': ['.mp4'],
      'application/pdf': ['.pdf'],
      'audio/*': ['.mp3', '.wav'],
    },
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  const handleEmbed = () => {
    if (embedUrl) {
      onAttach([], embedUrl);
      setIsOpen(false);
      setEmbedUrl('');
      toast({
        title: t('embedded'),
        description: t('embeddedBody'),
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('attachMedia')}</DialogTitle>
          <DialogDescription>
            {t('mediaBody')}
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="upload" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="upload">{t('uploadFile')}</TabsTrigger>
            <TabsTrigger value="embed">{t('embedFromLink')}</TabsTrigger>
          </TabsList>
          <TabsContent value="upload">
            <div
              {...getRootProps()}
              className={`mt-4 flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
                }`}
            >
              <input {...getInputProps()} />
              <UploadCloud className="h-10 w-10 text-muted-foreground mb-4" />
              <p className="text-center font-medium">
                {isDragActive ? t('dropHere') : t('dropOrClick')}
              </p>
              <p className="text-center text-sm text-muted-foreground mt-1">
                {t('fileTypes')}
              </p>
            </div>
          </TabsContent>
          <TabsContent value="embed">
            <div className="mt-4 space-y-4">
              <p className="text-sm text-muted-foreground">
                {t('pasteLink')}
              </p>
              <div className="flex items-center space-x-2">
                <LinkIcon className="h-4 w-4 text-muted-foreground" />
                <Input
                  type="url"
                  placeholder="https://example.com/media.jpg"
                  value={embedUrl}
                  onChange={(e) => setEmbedUrl(e.target.value)}
                />
              </div>
              <Button onClick={handleEmbed} className="w-full">{t('embedLink')}</Button>
            </div>
          </TabsContent>
        </Tabs>
        <DialogClose asChild>
          <Button type="button" variant="ghost" className="absolute top-4 right-4 h-auto w-auto p-1">
            <X className="h-4 w-4" />
            <span className="sr-only">{tc('close')}</span>
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
