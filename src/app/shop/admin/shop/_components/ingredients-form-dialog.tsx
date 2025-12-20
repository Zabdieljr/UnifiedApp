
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
import { useForm, useFieldArray } from 'react-hook-form';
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
import { Loader2, PlusCircle, Trash2, Upload, X } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { Progress } from '@/components/ui/progress';
import Image from 'next/image';

interface IngredientsFormDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  product?: Product | null;
}

const formSchema = z.object({
  ingredientsImage: z.string().optional(),
  primaryIngredients: z.array(z.object({
    name: z.string().min(1, 'Ingredient name is required.'),
    description: z.string().min(1, 'Ingredient description is required.'),
  })).optional(),
});

export function IngredientsFormDialog({
  isOpen,
  onOpenChange,
  product,
}: IngredientsFormDialogProps) {
  const [isSaving, setIsSaving] = useState(false);
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();

  // Image Upload State
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ingredientsImage: '',
      primaryIngredients: [],
    },
    mode: 'onTouched',
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "primaryIngredients"
  });

  useEffect(() => {
    if (isOpen && product) {
      form.reset({
        ingredientsImage: product.ingredientsImage || '',
        primaryIngredients: product.primaryIngredients || [],
      });
      setImagePreview(product.ingredientsImage || null);
      setImageFile(null);
      setUploadProgress(null);
      setIsSaving(false);
    }
  }, [product, form, isOpen]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validation: Check if PNG
      if (file.type !== 'image/png') {
        toast({
          variant: 'destructive',
          title: 'Invalid File Type',
          description: 'Please upload a PNG image.',
        });
        return;
      }

      // Validation: Check if size < 2MB
      if (file.size > 2 * 1024 * 1024) {
        toast({
          variant: 'destructive',
          title: 'File Too Large',
          description: 'Image must be less than 2MB.',
        });
        return;
      }

      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      // We don't set the form value directly here since we upload on submit, 
      // but we could set it to the file name or a placeholder if needed for validation.
      // For this schema, optional string is fine.
    }
    if (e.target) {
      e.target.value = '';
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!auth.app) {
        reject(new Error("Auth not initialized"));
        return;
      }
      const storage = getStorage(auth.app);
      const fileName = `ingredients/${Date.now()}_${file.name}`; // Simplified path
      const storageRef = ref(storage, fileName);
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

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!firestore || !product) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not update ingredients.' });
      return;
    }
    setIsSaving(true);

    try {
      let imageUrl = values.ingredientsImage;

      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      } else if (!imagePreview) {
        imageUrl = ''; // Image removed
      }

      const docRef = doc(firestore, 'products', product.id);

      // Use the uploaded URL or existing one
      const dataToSave = {
        ...values,
        ingredientsImage: imageUrl
      };

      updateDocumentNonBlocking(docRef, dataToSave);

      toast({
        title: 'Ingredients Updated',
        description: `Ingredients for ${product.name} have been saved.`,
      });

      setTimeout(() => {
        onOpenChange(false);
        setIsSaving(false);
      }, 500);

    } catch (error) {
      console.error("Error saving ingredients:", error);
      toast({
        variant: 'destructive',
        title: 'Save Failed',
        description: 'There was an error saving the ingredients.'
      });
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!isSaving) onOpenChange(open);
    }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Manage Ingredients for {product?.name}</DialogTitle>
          <DialogDescription>
            Update the primary ingredients and illustration for this product.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[80vh] overflow-y-auto pr-6 pl-1">

            <div className="space-y-4">
              <h3 className="text-lg font-medium">Primary Ingredients Section</h3>
              <FormField
                control={form.control}
                name="ingredientsImage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ingredients Illustration (PNG, max 2MB)</FormLabel>
                    <FormControl>
                      <div className="flex items-center gap-4">
                        {imagePreview && (
                          <div className="relative w-20 h-20 border rounded-md overflow-hidden bg-muted">
                            <Image
                              src={imagePreview}
                              alt="Ingredients preview"
                              fill
                              className="object-contain p-1"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              className="absolute top-0 right-0 h-5 w-5 rounded-bl-md"
                              onClick={() => {
                                setImagePreview(null);
                                setImageFile(null);
                                form.setValue('ingredientsImage', '');
                              }}
                              disabled={isSaving}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        )}
                        <label htmlFor="ing-image-upload" className="flex-grow cursor-pointer">
                          <div className="flex items-center justify-center w-full h-10 px-4 py-2 text-sm font-medium transition-colors border rounded-md hover:bg-muted/50 border-input">
                            <Upload className="mr-2 h-4 w-4" />
                            {imagePreview ? 'Change Image' : 'Upload PNG Image'}
                          </div>
                          <input
                            id="ing-image-upload"
                            type="file"
                            className="hidden"
                            accept="image/png"
                            onChange={handleImageChange}
                            disabled={isSaving}
                          />
                        </label>
                      </div>
                    </FormControl>
                    {uploadProgress !== null && (
                      <div className="mt-2">
                        <Progress value={uploadProgress} className="w-full h-2" />
                      </div>
                    )}
                    <FormDescription>
                      Only .png files under 2MB are allowed.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="p-4 border rounded-lg space-y-4 relative">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 h-6 w-6 text-muted-foreground hover:text-destructive"
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <FormField
                      control={form.control}
                      name={`primaryIngredients.${index}.name`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Ingredient Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Certified Organic Camu Camu Berry" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`primaryIngredients.${index}.description`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Ingredient Description</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Describe the ingredient and its benefits..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ name: '', description: '' })}
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Ingredient
              </Button>
            </div>

            <Separator />

            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="secondary" disabled={isSaving}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSaving ? 'Uploading & Saving...' : 'Save Ingredients'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
