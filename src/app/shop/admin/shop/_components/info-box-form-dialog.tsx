
'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { Product } from '@/lib/products';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { useFirestore, useAuth } from '@/firebase';
import { doc } from 'firebase/firestore';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload, X } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import Image from 'next/image';
import { Progress } from '@/components/ui/progress';

interface InfoBoxFormDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  product?: Product | null;
}

const formSchema = z.object({
  infoBox: z.object({
    enabled: z.boolean().default(false),
    title: z.string().optional(),
    text: z.string().optional(),
    imageUrl: z.any().optional(),
    imageHint: z.string().optional(),
  }).optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function InfoBoxFormDialog({
  isOpen,
  onOpenChange,
  product,
}: InfoBoxFormDialogProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      infoBox: {
        enabled: false,
        title: '',
        text: '',
        imageUrl: '',
        imageHint: ''
      },
    },
    mode: 'onTouched',
  });

  useEffect(() => {
    if (isOpen && product) {
      form.reset({
        infoBox: product.infoBox || { enabled: false, title: '', text: '', imageUrl: '', imageHint: '' },
      });
      setImageFile(null);
      setImagePreview(product.infoBox?.imageUrl || null);
      setUploadProgress(null);
      setIsSaving(false);
    }
  }, [product, form, isOpen]);
  
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      form.setValue('infoBox.imageUrl', file, { shouldValidate: true, shouldDirty: true });
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!auth.app) {
        reject(new Error("Auth not initialized"));
        return;
      }
      const storage = getStorage(auth.app);
      const fileExtension = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExtension}`;
      const storageRef = ref(storage, `products/infobox/${fileName}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
        },
        (error) => {
          console.error("Upload failed:", error);
          setUploadProgress(null);
          reject(error);
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          setUploadProgress(null);
          resolve(downloadURL);
        }
      );
    });
  };

  const onSubmit = async (values: FormValues) => {
    if (!firestore || !product) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not update info box.' });
      return;
    }
    setIsSaving(true);
    
    let infoBoxImageUrl = product.infoBox?.imageUrl || '';
    if (imageFile) {
        try {
            infoBoxImageUrl = await uploadImage(imageFile);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Info Box Image Upload Failed', description: 'Please try again.'});
            setIsSaving(false);
            return;
        }
    } else if (!imagePreview) {
        infoBoxImageUrl = '';
    }

    const docRef = doc(firestore, 'products', product.id);
    const dataToUpdate = {
        infoBox: {
            ...values.infoBox,
            imageUrl: infoBoxImageUrl
        }
    };

    updateDocumentNonBlocking(docRef, dataToUpdate);

    toast({
      title: 'Info Box Updated',
      description: `Info Box for ${product.name} has been saved.`,
    });
    
    setTimeout(() => {
      onOpenChange(false);
      setIsSaving(false);
    }, 500);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if(!isSaving) onOpenChange(open);
    }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Manage Info Box for {product?.name}</DialogTitle>
           <DialogDescription>
            Update the special info box that appears on the product page.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[80vh] overflow-y-auto pr-6 pl-1">
             <FormField
                control={form.control}
                name="infoBox.enabled"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel>Enable Info Box</FormLabel>
                      <FormDescription>
                        Show this info box on the product page.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        disabled={isSaving}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              {form.watch('infoBox.enabled') && (
                <div className="space-y-4 pt-4">
                   <FormField
                    control={form.control}
                    name="infoBox.title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Info Box Title</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Special Offer" {...field} value={field.value ?? ''} disabled={isSaving}/>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="infoBox.text"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Info Box Text</FormLabel>
                        <FormControl>
                          <Textarea placeholder="e.g., Get a free gift..." {...field} value={field.value ?? ''} disabled={isSaving}/>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="infoBox.imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Info Box Image</FormLabel>
                          <FormControl>
                            <div className="flex items-center gap-4">
                                {imagePreview && (
                                    <div className="relative w-20 h-20 border rounded-md overflow-hidden">
                                        <Image src={imagePreview} alt="Info box preview" fill className="object-cover" />
                                        <Button
                                          type="button"
                                          variant="destructive"
                                          size="icon"
                                          className="absolute top-0 right-0 h-5 w-5"
                                          onClick={() => {
                                              setImagePreview(null);
                                              setImageFile(null);
                                              form.setValue('infoBox.imageUrl', '');
                                          }}
                                          disabled={isSaving}
                                        >
                                          <X className="h-3 w-3"/>
                                        </Button>
                                    </div>
                                )}
                                <label htmlFor="infobox-image-upload" className="flex-grow">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full"
                                    onClick={() => document.getElementById('infobox-image-upload')?.click()}
                                    disabled={isSaving}
                                  >
                                    <Upload className="mr-2 h-4 w-4" />
                                    {imagePreview ? 'Change Image' : 'Upload Image'}
                                  </Button>
                                  <Input
                                    id="infobox-image-upload"
                                    type="file"
                                    className="hidden"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    disabled={isSaving}
                                  />
                                </label>
                              </div>
                          </FormControl>
                           {uploadProgress !== null && (
                            <div className="mt-2">
                              <Progress value={uploadProgress} className="w-full" />
                              <p className="text-xs text-muted-foreground mt-1 text-center">{Math.round(uploadProgress)}% uploaded</p>
                            </div>
                          )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="infoBox.imageHint"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Info Box Image AI Hint</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., fruit lemon" {...field} value={field.value ?? ''} disabled={isSaving}/>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="secondary" disabled={isSaving}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSaving ? 'Saving...' : 'Save Info Box'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
