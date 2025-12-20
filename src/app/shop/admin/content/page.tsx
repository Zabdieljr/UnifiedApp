
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { ArrowLeft, Loader2, Upload, X } from 'lucide-react';
import { useDoc, useFirestore, useAuth, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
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
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import Image from 'next/image';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { useRouter } from 'next/navigation';

type HomepageContent = {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  overlayOpacity?: number;
};

const formSchema = z.object({
  title: z.string().min(1, 'Title is required.'),
  subtitle: z.string().min(1, 'Subtitle is required.'),
  image: z.any(), // Can be a URL string or a File object
  overlayOpacity: z.number().min(0).max(100).default(50),
});

type FormValues = z.infer<typeof formSchema>;

export default function AdminContentPage() {
  const [isSaving, setIsSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const heroContentRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'homepage_content', 'hero-section') : null),
    [firestore]
  );
  const { data: heroContent, isLoading } = useDoc<HomepageContent>(heroContentRef);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onTouched',
    defaultValues: {
      title: '',
      subtitle: '',
      image: '',
      overlayOpacity: 50,
    }
  });

  useEffect(() => {
    if (heroContent) {
      form.reset({
        title: heroContent.title,
        subtitle: heroContent.subtitle,
        image: heroContent.imageUrl,
        overlayOpacity: heroContent.overlayOpacity ?? 50,
      });
      setImagePreview(heroContent.imageUrl);
    }
  }, [heroContent, form]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      form.setValue('image', file, { shouldValidate: true, shouldDirty: true });
    }
  };

  const uploadImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!auth.app) {
        return reject(new Error("Auth not initialized"));
      }
      const storage = getStorage(auth.app);
      const fileName = `homepage/hero-banner-${Date.now()}.${file.name.split('.').pop()}`;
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

  const onSubmit = async (values: FormValues) => {
    if (!firestore) return;
    setIsSaving(true);

    let newImageUrl = heroContent?.imageUrl || '';
    if (imageFile) {
      try {
        newImageUrl = await uploadImage(imageFile);
      } catch (error) {
        toast({ variant: 'destructive', title: 'Image Upload Failed', description: 'Please try again.' });
        setIsSaving(false);
        return;
      }
    }

    const docRef = doc(firestore, 'homepage_content', 'hero-section');
    const dataToSave = {
      title: values.title,
      subtitle: values.subtitle,
      imageUrl: newImageUrl,
      overlayOpacity: values.overlayOpacity,
    };

    setDocumentNonBlocking(docRef, dataToSave, { merge: true });

    toast({
      title: 'Homepage Content Updated',
      description: 'The hero section has been saved.',
    });

    setTimeout(() => {
      setIsSaving(false);
      form.reset(form.getValues()); // Resets dirty state
    }, 1000);
  };

  const handleCancel = () => {
    router.push('/admin');
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48 mt-2" />
          </div>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-40 w-full" />
            <div className="flex justify-end">
              <Skeleton className="h-10 w-24" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }


  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Button asChild variant="outline" size="icon">
          <Link href="/shop/admin">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Back to Admin</span>
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-headline">Content Management</h1>
          <p className="text-muted-foreground">
            Manage editable content for your website.
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle>Homepage Hero Section</CardTitle>
              <CardDescription>
                Update the main banner on your homepage.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={isSaving} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="subtitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subtitle</FormLabel>
                    <FormControl>
                      <Textarea {...field} disabled={isSaving} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="image"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Background Image</FormLabel>
                    <div className="grid gap-4 items-start">
                      {imagePreview && (
                        <div className="relative w-full aspect-video border rounded-md overflow-hidden">
                          <Image src={imagePreview} alt="Hero preview" fill className="object-cover" />
                        </div>
                      )}
                      <FormControl>
                        <label htmlFor="image-upload" className="w-full">
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full"
                            onClick={() => document.getElementById('image-upload')?.click()}
                            disabled={isSaving}
                          >
                            <Upload className="mr-2 h-4 w-4" />
                            {imagePreview ? 'Change Image' : 'Upload Image'}
                          </Button>
                          <Input
                            id="image-upload"
                            type="file"
                            className="hidden"
                            accept="image/*"
                            onChange={handleImageChange}
                            disabled={isSaving}
                          />
                        </label>
                      </FormControl>
                    </div>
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
                name="overlayOpacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Image Overlay Opacity ({field.value}%)</FormLabel>
                    <FormControl>
                      <Slider
                        defaultValue={[field.value]}
                        onValueChange={(value) => field.onChange(value[0])}
                        max={100}
                        step={1}
                        className="py-2"
                        disabled={isSaving}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="border-t px-6 py-4 flex justify-between">
              <Button type="button" variant="outline" onClick={handleCancel} disabled={isSaving}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving || !form.formState.isDirty}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>

      {/* Additional Content Sections */}
      <Card>
        <CardHeader>
          <CardTitle>Testimonials</CardTitle>
          <CardDescription>Manage customer testimonials displayed on the homepage.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/shop/admin/content/testimonials">Manage Testimonials</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}



