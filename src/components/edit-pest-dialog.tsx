
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FilePenLine, Loader2, AlertTriangle } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { updatePestAction, Pest } from '@/app/actions';
import { DEFAULT_PEST_CATEGORIES } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import { getIdTokenOrThrow } from '@/firebase/id-token';

const formSchema = z.object({
  id: z.string().min(1),
  scientificName: z.string().min(1, "Scientific name is required."),
  description: z.string().min(1, "Description is required."),
  category: z.string().min(1, "Category is required."),
  type: z.string().min(1, "Pest type is required."),
  severity: z.string().optional(),
  commonNames: z.string().optional(),
  affectedCrops: z.string().optional(),
});

interface EditPestDialogProps {
  pest: Pest;
  pestTypes: string[];
  categories: string[];
}

export function EditPestDialog({ pest, pestTypes, categories: existingCategories }: EditPestDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Merge defaults with existing (unique) - memoized to prevent infinite re-renders
  const allCategories = useMemo(
    () => Array.from(new Set([...DEFAULT_PEST_CATEGORIES, ...existingCategories])),
    [existingCategories]
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id: pest.id,
      scientificName: pest.scientificName,
      description: pest.description,
      category: pest.category,
      type: pest.type,
      severity: pest.severity || 'Medium',
      commonNames: pest.commonNames ? pest.commonNames.join(', ') : '',
      affectedCrops: pest.affectedCrops ? pest.affectedCrops.join(', ') : '',
    },
  });

  // UI state for category selection ("Other" logic)
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [customCategory, setCustomCategory] = useState<string>("");

  // Initialize category state when pest changes
  useEffect(() => {
    if (pest.category) {
      if (allCategories.includes(pest.category)) {
        setSelectedCategory(pest.category);
        setCustomCategory("");
      } else {
        setSelectedCategory("Other");
        setCustomCategory(pest.category);
      }
    }
  }, [pest, allCategories]);

  // Sync state to form
  useEffect(() => {
    if (selectedCategory === "Other") {
      form.setValue("category", customCategory);
    } else {
      form.setValue("category", selectedCategory);
    }
  }, [selectedCategory, customCategory, form]);

  useEffect(() => {
    if (isOpen) {
      form.reset({
        id: pest.id,
        scientificName: pest.scientificName,
        description: pest.description,
        category: pest.category,
        type: pest.type,
        severity: pest.severity || 'Medium',
        commonNames: pest.commonNames ? pest.commonNames.join(', ') : '',
        affectedCrops: pest.affectedCrops ? pest.affectedCrops.join(', ') : '',
      });
      setError(null);
      // Re-trigger category logic
      if (allCategories.includes(pest.category)) {
        setSelectedCategory(pest.category);
        setCustomCategory("");
      } else {
        setSelectedCategory("Other");
        setCustomCategory(pest.category);
      }
    }
  }, [isOpen, pest, form, allCategories]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('id', values.id);
      formData.append('scientificName', values.scientificName);
      formData.append('description', values.description);
      formData.append('category', values.category);
      formData.append('type', values.type);
      formData.append('severity', values.severity || 'Medium');
      formData.append('commonNames', values.commonNames || '');
      formData.append('affectedCrops', values.affectedCrops || '');

      // Images addition
      const fileInput = document.getElementById('edit-pest-images') as HTMLInputElement;
      if (fileInput && fileInput.files) {
        for (let i = 0; i < fileInput.files.length; i++) {
          formData.append('images', fileInput.files[i]);
        }
      }

      // TODO: Handle deleted images via another state/input if implemented

      const result = await updatePestAction(await getIdTokenOrThrow(), formData);

      if (result.error) {
        setError(result.error);
      } else {
        toast({
          title: 'Pest Updated',
          description: `Pest "${values.scientificName}" has been successfully updated.`,
        });
        setIsOpen(false);
      }
    } catch (e: any) {
      setError(e.message || 'An unexpected error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <FilePenLine className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Pest</DialogTitle>
          <DialogDescription>
            Update the details for the pest below.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <FormField
              control={form.control}
              name="scientificName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Scientific Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej. Aphis gossypii" {...field} />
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
                  <FormLabel>Description *</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Enter a description..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category *</FormLabel>
                  <div className="space-y-2">
                    <Select
                      onValueChange={(val) => {
                        setSelectedCategory(val);
                        if (val !== 'Other') setCustomCategory('');
                      }}
                      value={selectedCategory}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {allCategories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                        <SelectItem value="Other">Other (Specify)</SelectItem>
                      </SelectContent>
                    </Select>
                    {selectedCategory === 'Other' && (
                      <Input
                        placeholder="Enter custom category..."
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                      />
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pest Type *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {pestTypes.map(type => <SelectItem key={type} value={type}>{type}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="affectedCrops"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Affected Crops</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Tomato, Potato (comma separated)" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {/* Image Management Section */}
            <div>
              <FormLabel>Images</FormLabel>
              <div className="flex flex-wrap gap-2 mb-2">
                {pest.images?.map((url: string, idx: number) => (
                  <div key={idx} className="relative w-16 h-16 border rounded overflow-hidden group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="Pest" className="object-cover w-full h-full" />
                    {/* Delete functionality would go here (e.g. a small X button overlay) */}
                  </div>
                ))}
                {(!pest.images || pest.images.length === 0) && (
                  <p className="text-sm text-muted-foreground italic">No images</p>
                )}
              </div>
              <Input id="edit-pest-images" type="file" accept="image/*" multiple />
              <p className="text-[0.8rem] text-muted-foreground">Upload new images to add to gallery.</p>
            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

