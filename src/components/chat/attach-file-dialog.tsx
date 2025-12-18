
'use client';

import { useState, useCallback, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { UploadCloud, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useDropzone } from 'react-dropzone';

interface AttachFileDialogProps {
  children: ReactNode;
  onAttach: (files: File[]) => void;
}

export function AttachFileDialog({ children, onAttach }: AttachFileDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: any[]) => {
    if (rejectedFiles.length > 0) {
      toast({
        variant: 'destructive',
        title: 'File Rejected',
        description: 'Some files were rejected. Please ensure they are of a supported type and size (max 3MB).',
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
      'image/*': ['.jpeg', '.png', '.gif', '.webp'],
      'video/*': ['.mp4', '.mov', '.webm'],
      'application/pdf': ['.pdf'],
      'audio/*': ['.mp3', '.wav', '.ogg'],
    },
    maxSize: 3 * 1024 * 1024, // 3MB
  });

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Attach File</DialogTitle>
        </DialogHeader>
            <div
              {...getRootProps()}
              className={`mt-4 flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
              }`}
            >
              <input {...getInputProps()} />
              <UploadCloud className="h-10 w-10 text-muted-foreground mb-4" />
              <p className="text-center font-medium">
                {isDragActive ? 'Drop the files here...' : 'Drop files here or click to select'}
              </p>
              <p className="text-center text-sm text-muted-foreground mt-1">
                Image, Video, Audio, or PDF (Max 3MB)
              </p>
            </div>
        <DialogClose asChild>
          <Button type="button" variant="ghost" className="absolute top-4 right-4 h-auto w-auto p-1">
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

