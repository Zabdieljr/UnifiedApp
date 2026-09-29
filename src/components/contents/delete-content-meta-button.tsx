
'use client';

import { useState } from 'react';
import { Trash2, Loader2, AlertTriangle } from 'lucide-react';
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
import { useToast } from '@/hooks/use-toast';
import { deleteContentCategoryAction, deleteContentTypeAction } from '@/app/actions/content-meta-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface DeleteContentMetaButtonProps {
  type: 'category' | 'type';
  itemId: string;
  itemName: string;
}

export function DeleteContentMetaButton({ type, itemId, itemName }: DeleteContentMetaButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();
  
  const typeName = type === 'category' ? 'Category' : 'Type';

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      const action = type === 'category' ? deleteContentCategoryAction : deleteContentTypeAction;
      const result = await action(await getIdTokenOrThrow(), itemId);
      if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: `${typeName} Deleted`,
          description: `"${itemName}" has been successfully deleted.`,
        });
        setIsOpen(false);
      }
    } catch (e) {
      setError(`An unexpected error occurred during deletion.`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="icon">
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the content {typeName.toLowerCase()} <span className="font-bold">{itemName}</span>.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Deletion Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

