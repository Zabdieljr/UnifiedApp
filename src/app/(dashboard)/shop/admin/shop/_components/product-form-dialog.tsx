

'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { Product, Category } from '@/lib/products';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useAuth, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';
import { generateProductDescription } from '@/ai/flows/product-description-generator';
import { Loader2, Sparkles, Upload, X, PlusCircle, Trash2, Calculator, RefreshCw } from 'lucide-react';
import { PriceCalculatorDialog } from './price-calculator-dialog';
import Image from 'next/image';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface ProductFormDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  product?: Product | null;
}

const formSchema = z.object({
  name: z.string().min(2, 'Product name must be at least 2 characters.'),
  sku: z.string().regex(/^\d{10}$/, 'SKU must be a 10-digit number.'),
  categoryId: z.string().min(1, 'Category is required.'),
  price: z.coerce.number().min(0.01, 'Price must be a positive number.'),
  discountPrice: z.coerce.number().optional().nullable(),
  affiliatePrice: z.coerce.number().optional().nullable(),
  description: z.string().optional(),
  image: z.any(),
  featured: z.boolean().default(false),
  status: z.enum(['active', 'draft']).default('draft'),
  keyFeatures: z.string().optional(),
});

export function ProductFormDialog({
  isOpen,
  onOpenChange,
  product,
}: ProductFormDialogProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // Price Calculator State
  const [showCalculator, setShowCalculator] = useState(false);
  const [calculatorTargetField, setCalculatorTargetField] = useState<string | null>(null);

  const firestore = useFirestore();
  const { toast } = useToast();
  const auth = useAuth();

  const categoriesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'categories') : null, [firestore]);
  const { data: categories } = useCollection<Category>(categoriesQuery);


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      sku: '',
      categoryId: '',
      price: 0,
      discountPrice: undefined,
      affiliatePrice: undefined,
      description: '',
      image: '',
      featured: false,
      status: 'draft',
      keyFeatures: '',
    },
    mode: 'onTouched',
  });

  const generateSku = async () => {
    if (!firestore || product) return; // Only generate for new products

    try {
      const productsRef = collection(firestore, 'products');
      const q = query(productsRef, orderBy('sku', 'desc'), limit(1));
      const snapshot = await getDocs(q);

      let lastSku = '0000000000';
      if (!snapshot.empty) {
        const data = snapshot.docs[0].data();
        if (data.sku && /^\d{10}$/.test(data.sku)) {
          lastSku = data.sku;
        }
      }

      const nextSkuNum = parseInt(lastSku, 10) + 1;
      const nextSku = nextSkuNum.toString().padStart(10, '0');
      form.setValue('sku', nextSku);
    } catch (error) {
      console.error("Failed to generate SKU", error);
    }
  };

  useEffect(() => {
    if (isOpen) {
      console.log('ProductFormDialog opened with product:', product);
      const defaultValues = {
        name: product?.name || '',
        sku: product?.sku || '',
        categoryId: product?.categoryId || '',
        price: product?.price || 0,
        discountPrice: product?.discountPrice ?? undefined,
        affiliatePrice: product?.affiliatePrice ?? undefined,
        description: product?.description || '',
        image: product?.image || '',
        featured: product?.featured || false,
        status: (product?.status as 'active' | 'draft') || 'draft',
        keyFeatures: '',
      };
      console.log('Setting default values:', defaultValues);
      form.reset(defaultValues);

      setImageFile(null);
      setImagePreview(product?.image || null);
      setUploadProgress(null);

      setIsSaving(false);

      if (!product) {
        generateSku();
      }
    }
  }, [product, form, isOpen, firestore]);


  const handleGenerateDescription = async () => {
    setIsGenerating(true);
    const { name, keyFeatures, categoryId } = form.getValues();
    const categoryName = categories?.find(c => c.id === categoryId)?.name || 'General';

    if (!name || !categoryId || !keyFeatures) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description:
          'Please fill in Product Name, Category, and Key Features to generate a description.',
      });
      setIsGenerating(false);
      return;
    }
    try {
      const result = await generateProductDescription(await getIdTokenOrThrow(), {
        productName: name,
        productCategory: categoryName,
        keyFeatures: keyFeatures,
        targetAudience: 'Skincare enthusiasts',
      });
      form.setValue('description', result.description, { shouldValidate: true, shouldDirty: true });
      toast({
        title: 'Description Generated!',
        description: 'The AI-powered description has been added.',
      });
    } catch (error) {
      console.error('Failed to generate description:', error);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: 'Could not generate a description at this time.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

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
    // Reset the input value to ensure the change event fires even if the same file is selected again
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleApplyCalculatedValue = (value: number) => {
    if (calculatorTargetField) {
      form.setValue(calculatorTargetField as 'price' | 'discountPrice' | 'affiliatePrice', value, { shouldValidate: true, shouldDirty: true });
      setShowCalculator(false);
      setCalculatorTargetField(null);
    }
  };

  const uploadImage = async (file: File, path: string, progressSetter: (progress: number | null) => void): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!auth.app) {
        reject(new Error("Auth not initialized"));
        return;
      }
      const storage = getStorage(auth.app);
      const fileExtension = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExtension}`;
      const storageRef = ref(storage, `${path}/${fileName}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          progressSetter(progress);
        },
        (error) => {
          console.error("Upload failed:", error);
          progressSetter(null);
          reject(error);
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          progressSetter(null);
          resolve(downloadURL);
        }
      );
    });
  };


  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    console.log('Starting product submission with values:', values);
    try {
      if (!firestore) {
        console.error('Firestore not initialized');
        toast({ variant: 'destructive', title: 'Firestore not available' });
        return;
      }
      setIsSaving(true);

      let imageUrl = product?.image || '';
      if (imageFile) {
        try {
          console.log('Uploading image...');
          imageUrl = await uploadImage(imageFile, 'products', setUploadProgress);
          console.log('Image uploaded:', imageUrl);
        } catch (error) {
          console.error('Image upload failed:', error);
          toast({ variant: 'destructive', title: 'Image Upload Failed', description: 'Please try again.' });
          setIsSaving(false);
          return;
        }
      } else if (!imagePreview) {
        imageUrl = '';
      }

      const productsCollection = collection(firestore, 'products');
      const docRef = product
        ? doc(productsCollection, product.id)
        : doc(productsCollection);

      // Helper to remove undefined values
      const cleanData = (data: any) => {
        const cleaned = { ...data };
        Object.keys(cleaned).forEach((key) => {
          if (cleaned[key] === undefined) {
            delete cleaned[key];
          }
        });
        return cleaned;
      };

      const dataToSave = product
        ? {
          ...values,
          image: imageUrl
        }
        : {
          ...values,
          id: docRef.id,
          stockQuantity: 0,
          status: values.status as 'active' | 'draft', // Use value from form
          image: imageUrl,
          // Initialize all other fields to ensure document consistency
          form: 'Capsule' as const,
          size: '',
          availableIn: [],
          badges: [],
          primaryIngredients: [],
          infoBox: {
            enabled: false,
            title: '',
            text: '',
            imageUrl: '',
            imageHint: ''
          }
        };

      delete (dataToSave as any).keyFeatures;

      // Sanitize data before saving
      const sanitizedData = cleanData(dataToSave);
      console.log('Saving data to Firestore:', sanitizedData);

      await setDocumentNonBlocking(docRef, sanitizedData, { merge: true });
      console.log('Document saved successfully');

      toast({
        title: product ? 'Product Updated' : 'Product Created',
        description: `${values.name} has been saved.`,
      });

      setTimeout(() => {
        onOpenChange(false);
        setIsSaving(false);
      }, 500);
    } catch (error) {
      console.error('Error in onSubmit:', error);
      toast({ variant: 'destructive', title: 'Error Saving Product', description: String(error) });
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!isSaving) {
        onOpenChange(open);
      }
    }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {product ? 'Edit Product Details' : 'Create New Product'}
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={(e) => {
            e.preventDefault();
            console.log('Form submitted, current values:', form.getValues());
            console.log('Form state:', form.formState);
            form.handleSubmit(
              (data) => {
                console.log('Validation passed, calling onSubmit with:', data);
                onSubmit(data);
              },
              (errors) => {
                console.error('Form Validation Errors:', errors);
                console.error('Current form values:', form.getValues());
                toast({ variant: "destructive", title: "Validation Error", description: Object.keys(errors).length ? `Issues with: ${Object.keys(errors).join(', ')}` : "Please check the form for errors." });
              }
            )();
          }} className="space-y-6 max-h-[80vh] overflow-y-auto pr-6 pl-1">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Celestial Glow Serum" {...field} disabled={isSaving} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="sku"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>SKU</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input placeholder="e.g., 1234567890" {...field} disabled={isSaving} />
                    </FormControl>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={generateSku}
                      title="Generate Next SKU"
                      disabled={isSaving}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={isSaving}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories?.map(category => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={isSaving}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="draft">Draft</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" placeholder="e.g., 75.00" {...field} disabled={isSaving} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="discountPrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Discount Price (Optional)</FormLabel>
                    <div className="flex gap-2">
                      <FormControl>
                        <Input type="number" step="0.01" placeholder="e.g., 65.00" {...field} value={field.value ?? ''} disabled={isSaving} />
                      </FormControl>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => {
                          setCalculatorTargetField('discountPrice');
                          setShowCalculator(true);
                        }}
                        title="Calculate Discount"
                      >
                        <Calculator className="h-4 w-4" />
                      </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="affiliatePrice"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Affiliate Price (Optional)</FormLabel>
                    <div className="flex gap-2">
                      <FormControl>
                        <Input type="number" step="0.01" placeholder="e.g., 60.00" {...field} value={field.value ?? ''} disabled={isSaving} />
                      </FormControl>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => {
                          setCalculatorTargetField('affiliatePrice');
                          setShowCalculator(true);
                        }}
                        title="Calculate Affiliate Price"
                      >
                        <Calculator className="h-4 w-4" />
                      </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <PriceCalculatorDialog
              isOpen={showCalculator}
              onOpenChange={setShowCalculator}
              basePrice={parseFloat(form.watch('price') as any) || 0}
              onApply={handleApplyCalculatedValue}
              title={calculatorTargetField === 'discountPrice' ? 'Calculate Discount Price' : 'Calculate Affiliate Price'}
            />

            <FormField
              control={form.control}
              name="image"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Image</FormLabel>
                  <FormControl>
                    <div className="flex items-center gap-4">
                      {imagePreview && (
                        <div className="relative w-20 h-20 border rounded-md overflow-hidden">
                          <Image src={imagePreview} alt="Product preview" fill className="object-cover" />
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute top-0 right-0 h-5 w-5"
                            onClick={() => {
                              setImagePreview(null);
                              setImageFile(null);
                              form.setValue('image', '');
                            }}
                            disabled={isSaving}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                      <label htmlFor="image-upload" className="flex-grow">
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
              name="keyFeatures"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Key Features for AI</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., meteorite extracts, fast-absorbing"
                      {...field}
                      disabled={isSaving}
                    />
                  </FormControl>
                  <FormDescription>
                    Provide comma-separated keywords for AI description generation.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <div className="flex justify-between items-center">
                    <FormLabel>Description</FormLabel>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleGenerateDescription}
                      disabled={isGenerating || isSaving}
                    >
                      {isGenerating ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="mr-2 h-4 w-4" />
                      )}
                      Generate with AI
                    </Button>
                  </div>
                  <FormControl>
                    <Textarea
                      placeholder="A compelling product description..."
                      className="resize-y"
                      rows={5}
                      {...field}
                      disabled={isSaving}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Separator />

            <FormField
              control={form.control}
              name="featured"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5">
                    <FormLabel>Feature on homepage</FormLabel>
                    <FormDescription>
                      Enable to show this product in the featured collection.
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

            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="secondary" disabled={isSaving}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSaving ? 'Saving...' : 'Save Product'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog >
  );
}
