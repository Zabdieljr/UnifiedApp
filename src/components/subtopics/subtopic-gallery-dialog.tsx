

'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';
import { Image as ImageIcon, Loader2, AlertTriangle, Trash2, Upload, FilePenLine, Replace } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { uploadImageToSubtopicGalleryAction, deleteImageFromSubtopicGalleryAction, GalleryImage } from '@/app/actions/subtopic-actions';
import { useToast } from '@/hooks/use-toast';
import { SubTopic } from '@/app/actions/subtopic-actions';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { EditGalleryImageDialog } from './edit-gallery-image-dialog';
import { ReplaceGalleryImageDialog } from './replace-gallery-image-dialog';


interface SubtopicGalleryDialogProps {
    topicId: string;
    subTopic: SubTopic;
    onActionComplete: () => void;
}

const formSchema = z.object({
    name: z.string().min(1, 'Image name is required.'),
    description: z.string().optional(),
    image: z.instanceof(File, { message: 'Image file is required.' })
        .refine(file => file.size > 0, 'Image file is required.'),
});


export function SubtopicGalleryDialog({ topicId, subTopic, onActionComplete }: SubtopicGalleryDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null); // Store URL of image being deleted
  const { toast } = useToast();
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
        name: '',
        description: '',
        image: undefined,
    },
  });


  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsUploading(true);
    setUploadError(null);
    setDeleteError(null);

    const formData = new FormData();
    formData.append('topicId', topicId);
    formData.append('subTopicId', subTopic.id);
    formData.append('name', values.name);
    if (values.description) formData.append('description', values.description);
    if (values.image) formData.append('image', values.image);

    try {
      const result = await uploadImageToSubtopicGalleryAction(formData);
      if (result.error) {
        setUploadError(result.error);
      } else {
        toast({
          title: 'Image Uploaded',
          description: 'The new image has been added to the gallery.',
        });
        onActionComplete();
        form.reset();
      }
    } catch (e: any) {
      setUploadError(e.message || 'An unexpected error occurred during upload.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleImageDelete = async (imageUrl: string, imageName: string) => {
    setIsDeleting(imageUrl);
    setDeleteError(null);
    setUploadError(null);
    try {
        const result = await deleteImageFromSubtopicGalleryAction(topicId, subTopic.id, imageUrl);
        if (result.error) {
            setDeleteError(result.error);
        } else {
            toast({
                title: 'Image Deleted',
                description: `"${imageName}" has been removed from the gallery.`,
            });
            onActionComplete();
        }
    } catch (e: any) {
        setDeleteError(e.message || 'An unexpected error occurred during deletion.');
    } finally {
        setIsDeleting(null);
    }
  }


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <ImageIcon className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Image Gallery: {subTopic.name}</DialogTitle>
          <DialogDescription>Manage the image gallery for this sub-topic.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4 max-h-[70vh] overflow-y-auto pr-2">
            <div className="space-y-4">
                <h3 className="font-medium text-lg">Upload New Image</h3>
                 <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Image Name</FormLabel>
                                <FormControl>
                                    <Input placeholder="e.g., Close-up of affected leaf" {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Description (Optional)</FormLabel>
                                <FormControl>
                                    <Textarea placeholder="Describe what the image shows..." {...field} />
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
                                <FormLabel>Image File</FormLabel>
                                <FormControl>
                                     <Input 
                                        type="file" 
                                        accept="image/*"
                                        onChange={(e) => field.onChange(e.target.files ? e.target.files[0] : null)}
                                    />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        {uploadError && (
                            <Alert variant="destructive">
                                <AlertTriangle className="h-4 w-4" />
                                <AlertTitle>Upload Error</AlertTitle>
                                <AlertDescription>{uploadError}</AlertDescription>
                            </Alert>
                        )}
                        <Button type="submit" disabled={isUploading} className="w-full">
                            {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                            Upload Image
                        </Button>
                    </form>
                </Form>
            </div>
            <div className="space-y-4">
                <h3 className="font-medium text-lg">Current Images</h3>
                 {deleteError && (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Deletion Error</AlertTitle>
                        <AlertDescription>{deleteError}</AlertDescription>
                    </Alert>
                )}
                {subTopic.galleryImageUrls && subTopic.galleryImageUrls.length > 0 ? (
                    <div className="space-y-4">
                        {subTopic.galleryImageUrls.map((image, index) => (
                            <div key={`${image.url}-${index}`} className="relative group flex items-start gap-4 rounded-md border p-2">
                                <Image 
                                    src={image.url} 
                                    alt={image.name} 
                                    width={100}
                                    height={100}
                                    className="rounded-md object-cover aspect-square"
                                />
                                <div className="flex-1 text-sm">
                                    <p className="font-semibold">{image.name}</p>
                                    <p className="text-muted-foreground">{image.description || 'No description.'}</p>
                                </div>
                                <div className="flex flex-col">
                                    <EditGalleryImageDialog
                                        topicId={topicId}
                                        subTopicId={subTopic.id}
                                        image={image}
                                        onActionComplete={onActionComplete}
                                    />
                                    <ReplaceGalleryImageDialog
                                        topicId={topicId}
                                        subTopicId={subTopic.id}
                                        oldImageUrl={image.url}
                                        onActionComplete={onActionComplete}
                                    />
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="shrink-0"
                                        onClick={() => handleImageDelete(image.url, image.name)}
                                        disabled={isDeleting === image.url}
                                    >
                                        {isDeleting === image.url ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 text-destructive" />}
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center text-muted-foreground py-16">
                        <p>No images in this gallery yet.</p>
                    </div>
                )}
            </div>
        </div>
        
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

