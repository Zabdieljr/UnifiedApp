
'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { RefreshCw, Star } from 'lucide-react';
import type { Product } from '@/lib/shop/products';

interface PurchaseOptionsProps {
  product: Product;
}

export function PurchaseOptions({ product }: PurchaseOptionsProps) {
  const [purchaseType, setPurchaseType] = useState('one-time');
  const discountedPrice = (product.price * 0.85).toFixed(2);

  return (
    <div className="space-y-6">
      <Card className="bg-background/50">
        <CardContent className="p-6">
          <RadioGroup value={purchaseType} onValueChange={setPurchaseType}>
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="one-time" id="one-time" />
                <Label htmlFor="one-time" className="flex-grow font-semibold">
                  One-time purchase: ${product.price.toFixed(2)}
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="subscribe" id="subscribe" />
                <Label htmlFor="subscribe" className="flex-grow font-semibold">
                  <span>Subscribe & Save 15%:</span>
                  <span className="text-primary ml-2">${discountedPrice}</span>
                </Label>
              </div>
              <Button variant="link" size="sm" className="text-muted-foreground gap-2">
                <RefreshCw className="h-4 w-4" />
                Subscription details
              </Button>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>
    </div>
  );
}
