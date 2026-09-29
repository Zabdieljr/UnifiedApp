

'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { uploadTestFileAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, Upload } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { withIdToken } from '@/firebase/id-token';

// Adds the caller's ID token to the FormData (the server action verifies it)
const uploadTestFileWithToken = withIdToken<FormState>(uploadTestFileAction);

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
      Upload File
    </Button>
  );
}

interface FormState {
    error?: string;
    success?: boolean;
    message?: string;
}

const initialState: FormState = {};

export function MediaUploadForm() {
  const [state, formAction] = useActionState(uploadTestFileWithToken, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (state?.success) {
      toast({
        title: 'Upload Successful',
        description: state.message || 'The file has been added to storage.',
      });
      formRef.current?.reset();
    }
  }, [state, toast]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="file">Select File</Label>
        <Input id="file" name="file" type="file" required />
      </div>
      {state?.error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Upload Error</AlertTitle>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      <SubmitButton />
    </form>
  );
}

