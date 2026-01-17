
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
} from '@/components/ui/form';
import { useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

interface UpdateStockDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  product?: Product | null;
}

const formSchema = z.object({
  stockQuantity: z.preprocess(
    (a) => parseInt(z.string().parse(a), 10),
    z.number().int().min(0, 'Stock cannot be negative.')
  ),
});

export function UpdateStockDialog({
  isOpen,
  onOpenChange,
  product,
}: UpdateStockDialogProps) {
  const [isSaving, setIsSaving] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      stockQuantity: 0,
    },
  });

  useEffect(() => {
    if (isOpen && product) {
      form.reset({
        stockQuantity: product.stockQuantity || 0,
      });
      setIsSaving(false);
    }
  }, [product, form, isOpen]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    const isValid = await form.trigger();
    if (!isValid) return;

    if (!firestore || !product) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not update stock.' });
      return;
    }
    setIsSaving(true);
    
    const docRef = doc(firestore, 'products', product.id);

    updateDocumentNonBlocking(docRef, { stockQuantity: values.stockQuantity });

    toast({
      title: 'Inventory Updated',
      description: `Stock for ${product.name} has been set to ${values.stockQuantity}.`,
    });
    
    setTimeout(() => {
      onOpenChange(false);
      setIsSaving(false);
    }, 500);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if(!isSaving) {
        onOpenChange(open);
      }
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update Stock for {product?.name}</DialogTitle>
          <DialogDescription>
            Enter the new stock quantity for this product.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="stockQuantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Stock Quantity</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 100" {...field} disabled={isSaving}/>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="secondary" disabled={isSaving}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSaving ? 'Updating...' : 'Update Stock'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
