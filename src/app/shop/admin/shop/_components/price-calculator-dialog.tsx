'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calculator } from 'lucide-react';

interface PriceCalculatorDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    basePrice: number;
    onApply: (calculatedPrice: number) => void;
    title?: string;
}

export function PriceCalculatorDialog({
    isOpen,
    onOpenChange,
    basePrice,
    onApply,
    title = "Calculate Price",
}: PriceCalculatorDialogProps) {
    const [percentage, setPercentage] = useState<string>('');
    const [calculatedPrice, setCalculatedPrice] = useState<number | null>(null);

    useEffect(() => {
        if (isOpen) {
            setPercentage('');
            setCalculatedPrice(null);
        }
    }, [isOpen]);

    useEffect(() => {
        const numericPercentage = parseFloat(percentage);
        if (!isNaN(numericPercentage) && basePrice > 0) {
            // Calculate price: Base Price - (Base Price * (Percentage / 100))
            const discountAmount = basePrice * (numericPercentage / 100);
            const newPrice = Math.max(0, basePrice - discountAmount);
            setCalculatedPrice(parseFloat(newPrice.toFixed(2)));
        } else {
            setCalculatedPrice(null);
        }
    }, [percentage, basePrice]);

    const handleApply = () => {
        if (calculatedPrice !== null) {
            onApply(calculatedPrice);
            onOpenChange(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Calculator className="h-5 w-5" />
                        {title}
                    </DialogTitle>
                    <DialogDescription>
                        Enter a discount percentage to calculate the new price based on the base price of ${basePrice.toFixed(2)}.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="percentage" className="text-right">
                            Discount %
                        </Label>
                        <div className="col-span-3">
                            <Input
                                id="percentage"
                                type="number"
                                placeholder="e.g. 20"
                                value={percentage}
                                onChange={(e) => setPercentage(e.target.value)}
                                min="0"
                                max="100"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label className="text-right font-semibold">
                            Result
                        </Label>
                        <div className="col-span-3 flex items-center">
                            <span className="text-2xl font-bold">
                                {calculatedPrice !== null ? `$${calculatedPrice.toFixed(2)}` : '---'}
                            </span>
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button type="button" onClick={handleApply} disabled={calculatedPrice === null}>
                        Apply Price
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
