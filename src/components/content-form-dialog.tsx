
'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ContentForm } from './content-form';
import { Content } from '@/app/actions';
import { ReactNode, useState } from 'react';

interface ContentFormDialogProps {
  content?: Content;
  children: ReactNode;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ContentFormDialog({ content, children, defaultOpen = false, onOpenChange }: ContentFormDialogProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const isEditMode = !!content;

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (onOpenChange) {
      onOpenChange(open);
    }
  };

  const handleFormSubmit = () => {
    handleOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Content' : 'Create Content'}</DialogTitle>
          <DialogDescription>
            {isEditMode ? 'Update the details for this content item.' : 'Fill out the form below to add a new content item.'}
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[80vh] overflow-y-auto p-1">
          <ContentForm content={content} onFormSubmit={handleFormSubmit} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

