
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
import type { PromoCode } from '@/lib/products';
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
import { useFirestore } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Wand2, Calendar as CalendarIcon } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, addYears } from 'date-fns';
import { cn } from '@/lib/utils';

interface DiscountFormDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  discount?: PromoCode | null;
}

const formSchema = z.object({
  promoType: z.enum(['discount', 'gift_card']),
  code: z.string().min(3, 'Code must be at least 3 characters.'),
  type: z.enum(['percentage', 'fixed']).optional(),
  value: z.preprocess(
    (a) => a === '' ? undefined : parseFloat(z.string().parse(a)),
    z.number().positive('Value must be a positive number.')
  ).optional(),
  initialValue: z.preprocess(
    (a) => a === '' ? undefined : parseFloat(z.string().parse(a)),
    z.number().positive('Value must be a positive number.')
  ).optional(),
  validThru: z.date().optional(),
  status: z.enum(['active', 'inactive']),
}).refine(data => {
    if (data.promoType === 'discount') {
        return !!data.type && data.value !== undefined;
    }
    return true;
}, {
    message: "Discount type and value are required",
    path: ["value"], // Point error to the most relevant field
}).refine(data => {
    if (data.promoType === 'gift_card') {
        return data.initialValue !== undefined && !!data.validThru;
    }
    return true;
}, {
    message: "Initial value and expiration are required",
    path: ["initialValue"],
});

type FormValues = z.infer<typeof formSchema>;

const generateGiftCardCode = () => {
    const parts = Array.from({ length: 4 }, () => 
        Math.floor(1000 + Math.random() * 9000).toString()
    );
    return parts.join('-');
};

export function DiscountFormDialog({
  isOpen,
  onOpenChange,
  discount,
}: DiscountFormDialogProps) {
  const [isSaving, setIsSaving] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { promoType: 'discount', code: '', type: 'fixed', status: 'active', value: undefined, initialValue: undefined },
  });
  
  const promoType = form.watch('promoType');

  useEffect(() => {
    if (isOpen) {
      let validThruDate: Date | undefined = undefined;
      if (discount?.promoType === 'gift_card' && discount.validThru) {
        const [month, year] = discount.validThru.split('/');
        if (month && year) {
            validThruDate = new Date(parseInt(`20${year}`), parseInt(month) - 1);
        }
      } else if (!discount && promoType === 'gift_card') {
        validThruDate = addYears(new Date(), 1);
      }
      
      form.reset({
        promoType: discount?.promoType || 'discount',
        code: discount?.code || (promoType === 'gift_card' ? generateGiftCardCode() : ''),
        type: discount?.type || 'fixed',
        value: discount?.value || undefined,
        initialValue: discount?.initialValue || undefined,
        validThru: validThruDate,
        status: discount?.status || 'active'
      });

      setIsSaving(false);
    }
  }, [discount, form, isOpen]);
  
  useEffect(() => {
    if (isOpen && !discount) { // Only for new codes
        if (promoType === 'gift_card') {
            form.setValue('code', generateGiftCardCode(), { shouldValidate: true });
            if (!form.getValues('validThru')) {
              form.setValue('validThru', addYears(new Date(), 1));
            }
        } else {
            form.setValue('code', '');
        }
    }
   }, [promoType, discount, isOpen, form]);

  const onSubmit = async (values: FormValues) => {
    if (!firestore) {
      toast({ variant: 'destructive', title: 'Firestore not available' });
      return;
    }
    setIsSaving(true);
    
    const discountsCollection = collection(firestore, 'discounts');
    const docRef = discount
      ? doc(discountsCollection, discount.id)
      : doc(discountsCollection, values.code); // Use code as ID for simplicity on creation

    const dataToSave: Partial<PromoCode> = {
      id: docRef.id,
      promoType: values.promoType,
      code: values.code,
      status: values.status,
    };
    
    if (values.promoType === 'gift_card') {
      if (!discount) { // Only set initial value and balance on creation
        dataToSave.initialValue = values.initialValue;
        dataToSave.balance = values.initialValue;
        dataToSave.transactions = [];
      }
      dataToSave.validThru = values.validThru ? format(values.validThru, 'MM/yy') : undefined;
    } else {
      dataToSave.type = values.type;
      dataToSave.value = values.value;
    }

    setDocumentNonBlocking(docRef, dataToSave, { merge: true });

    toast({
      title: discount ? 'Code Updated' : 'Code Created',
      description: `Code "${values.code}" has been saved.`,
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {discount ? 'Edit Code' : 'Create New Code'}
          </DialogTitle>
           <DialogDescription>
            Create or update a discount code or gift card.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="promoType"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Type of Code</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex space-x-4"
                      disabled={isSaving || !!discount}
                    >
                      <FormItem className="flex items-center space-x-2">
                        <FormControl>
                          <RadioGroupItem value="discount" />
                        </FormControl>
                        <FormLabel className="font-normal">
                          Discount Code
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-2">
                        <FormControl>
                          <RadioGroupItem value="gift_card" />
                        </FormControl>
                        <FormLabel className="font-normal">
                          Gift Card
                        </FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Code</FormLabel>
                   {promoType === 'gift_card' ? (
                     <div className="flex items-center gap-2">
                       <FormControl>
                         <Input placeholder="XXXX-XXXX-XXXX-XXXX" {...field} disabled={isSaving || !!discount} readOnly={!!discount} />
                       </FormControl>
                        {!discount && (
                            <Button type="button" variant="outline" size="icon" onClick={() => form.setValue('code', generateGiftCardCode(), { shouldValidate: true })}>
                                <Wand2 className="h-4 w-4" />
                            </Button>
                        )}
                     </div>
                   ) : (
                     <FormControl>
                       <Input placeholder="e.g., SUMMER20" {...field} disabled={isSaving} onChange={(e) => field.onChange(e.target.value.toUpperCase())} />
                     </FormControl>
                   )}
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {promoType === 'discount' && (
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Discount Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value} disabled={isSaving}>
                            <FormControl>
                                <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="fixed">Fixed Amount</SelectItem>
                                <SelectItem value="percentage">Percentage</SelectItem>
                            </SelectContent>
                            </Select>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                    control={form.control}
                    name="value"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Value</FormLabel>
                        <FormControl>
                            <Input type="number" step={form.watch('type') === 'fixed' ? '0.01' : '1'} placeholder={form.watch('type') === 'fixed' ? '10.00' : '20'} {...field} value={field.value ?? ''} disabled={isSaving}/>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                </div>
            )}
            
            {promoType === 'gift_card' && (
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="initialValue"
                      render={({ field }) => (
                          <FormItem>
                          <FormLabel>Initial Balance</FormLabel>
                          <FormControl>
                              <Input type="number" step="0.01" placeholder="e.g., 100.00" {...field} value={field.value ?? ''} disabled={isSaving || !!discount}/>
                          </FormControl>
                          <FormMessage />
                          </FormItem>
                      )}
                    />
                    <FormField
                        control={form.control}
                        name="validThru"
                        render={({ field }) => (
                            <FormItem className="flex flex-col pt-2">
                            <FormLabel>Valid Thru</FormLabel>
                            <Popover>
                                <PopoverTrigger asChild>
                                <FormControl>
                                    <Button
                                    variant={"outline"}
                                    className={cn(
                                        "pl-3 text-left font-normal",
                                        !field.value && "text-muted-foreground"
                                    )}
                                    disabled={isSaving}
                                    >
                                    {field.value ? (
                                        format(field.value, "MM/yy")
                                    ) : (
                                        <span>Pick a date</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                    </Button>
                                </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={field.value}
                                    onSelect={field.onChange}
                                    disabled={(date) =>
                                    date < new Date(new Date().setHours(0,0,0,0))
                                    }
                                    initialFocus
                                />
                                </PopoverContent>
                            </Popover>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
            )}

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5">
                    <FormLabel>Status</FormLabel>
                    <FormDescription>
                       {field.value === 'active' ? 'Active and usable at checkout.' : 'Inactive and unusable.'}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value === 'active'}
                      onCheckedChange={(checked) => field.onChange(checked ? 'active' : 'inactive')}
                      disabled={isSaving}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="secondary" disabled={isSaving}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSaving || !form.formState.isDirty}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSaving ? 'Saving...' : 'Save Code'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
