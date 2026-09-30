
'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { PromoCode } from '@/lib/products';
import { useToast } from '@/hooks/use-toast';
import { Copy, Package } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useBrand } from '@/context/brand-context';

interface GiftCardPreviewDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  discount?: PromoCode | null;
}

export function GiftCardPreviewDialog({
  isOpen,
  onOpenChange,
  discount,
}: GiftCardPreviewDialogProps) {
  const { toast } = useToast();
  const { brand } = useBrand();
  const brandName = brand?.identity?.name || 'Our Store';

  if (!discount) {
    return null;
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Code Copied!',
      description: 'The gift card code has been copied to your clipboard.',
    });
  };

  const initialValue = discount.initialValue || 0;
  const balance = discount.balance || 0;
  const percentageUsed = initialValue > 0 ? ( (initialValue - balance) / initialValue) * 100 : 0;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 border-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Gift Card Preview</DialogTitle>
          <DialogDescription>A preview of the generated gift card.</DialogDescription>
        </DialogHeader>
        <div className="relative aspect-[1.6/1] w-full rounded-t-lg bg-gradient-to-br from-primary/80 to-primary flex flex-col justify-between p-6 text-primary-foreground overflow-hidden">
            {/* Background pattern */}
            <div className="absolute inset-0 opacity-10">
                <Package className="absolute h-32 w-32 -top-4 -left-8" strokeWidth={1.5} />
                <Package className="absolute h-48 w-48 -bottom-10 -right-12" strokeWidth={1} />
            </div>

            <div className="relative z-10 flex justify-between items-start">
                 <div className="flex items-center gap-2">
                    <Package className="h-6 w-6" />
                    <span className="font-bold text-lg font-headline">{brandName}</span>
                </div>
                <div className="text-right">
                    <p className="font-semibold text-2xl">${balance.toFixed(2)}</p>
                    <p className="text-xs opacity-80">Initial: ${initialValue.toFixed(2)}</p>
                </div>
            </div>

            <div className="relative z-10 space-y-2">
                 <p className="font-mono text-center tracking-widest text-lg bg-black/20 backdrop-blur-sm rounded-md py-2 px-4">
                    {discount.code}
                </p>
                <div className="flex justify-between items-center text-xs opacity-80">
                     <p>Issued by {brandName}</p>
                     <p>Valid Thru: {discount.validThru}</p>
                </div>
            </div>
             <div className="absolute bottom-0 left-0 w-full h-1.5 bg-black/20">
                <div className="h-full bg-amber-300" style={{ width: `${100 - percentageUsed}%`}}></div>
            </div>
        </div>
         <DialogFooter className="p-4 bg-muted/50 sm:justify-center rounded-b-lg">
            <Button onClick={() => handleCopy(discount.code)}>
                <Copy className="mr-2 h-4 w-4" />
                Copy Code
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
