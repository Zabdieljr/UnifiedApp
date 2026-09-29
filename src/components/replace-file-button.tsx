
'use client';

import { useState, useRef, useEffect } from 'react';
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Replace, Loader2, AlertTriangle, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { replaceStorageFileAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { withIdToken } from '@/firebase/id-token';

// Adds the caller's ID token to the FormData (the server action verifies it)
const replaceStorageFileWithToken = withIdToken(replaceStorageFileAction);

interface ReplaceFileButtonProps {
  filePath: string;
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
      Replace File
    </Button>
  );
}

export function ReplaceFileButton({ filePath }: ReplaceFileButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction] = useActionState(replaceStorageFileWithToken, {});
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();

  const shortFileName = filePath.split('/').pop() || '';
  const truncatedFileName = shortFileName.length > 20 ? shortFileName.substring(0, 20) + '...' : shortFileName;

  useEffect(() => {
    if (state?.success) {
      toast({
        title: 'File Replaced',
        description: state.message || 'The file has been successfully replaced.',
      });
      setIsOpen(false);
      formRef.current?.reset();
      state.success = false; // Reset state
    }
  }, [state, toast]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon">
          <Replace className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Replace File</DialogTitle>
          <DialogDescription>
            Select a new file to replace <span className="font-bold break-all" title={shortFileName}>{truncatedFileName}</span>. The new file must be a PNG or JPEG under 5MB.
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={formAction} className="space-y-4">
            <input type="hidden" name="filePath" value={filePath} />
            <div className="space-y-2">
                <Label htmlFor="file-replace">Select New File</Label>
                <Input id="file-replace" name="file" type="file" required />
            </div>
            {state?.error && (
                <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Replace Error</AlertTitle>
                <AlertDescription>{state.error}</AlertDescription>
                </Alert>
            )}
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="outline">
                    Cancel
                    </Button>
                </DialogClose>
                <SubmitButton />
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

