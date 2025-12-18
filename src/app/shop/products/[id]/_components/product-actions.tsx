
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/lib/shop/cart-context';
import type { Product } from '@/lib/shop/products';
import { useToast } from '@/hooks/use-toast';
import { Plus, Minus, Heart, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useFavorites } from '@/lib/shop/favorites-context';
import { cn } from '@/lib/utils';

export function ProductActions({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useCart();
  const { toast } = useToast();
  const { isFavorite, addToFavorites, removeFromFavorites, isLoading: isLoadingFavorites } = useFavorites();

  const isProductFavorite = isFavorite(product.id);

  const handleAddToCart = () => {
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: quantity,
    });
    toast({
      title: "Added to cart",
      description: `${quantity} x ${product.name} has been added.`,
    });
  };

  const handleQuantityChange = (change: number) => {
    setQuantity(prev => Math.max(1, prev + change));
  };

  const handleFavoriteToggle = () => {
    if (isLoadingFavorites) return;

    if (isProductFavorite) {
      removeFromFavorites(product.id);
      toast({ title: 'Removed from favorites' });
    } else {
      addToFavorites(product.id);
      toast({ title: 'Added to favorites' });
    }
  }


  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center border rounded-md">
        <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => handleQuantityChange(-1)}>
          <Minus className="h-4 w-4" />
        </Button>
        <Input
          value={quantity}
          type="number"
          onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
          className="w-12 h-11 text-center border-0 focus-visible:ring-0"
          min={1}
        />
        <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => handleQuantityChange(1)}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      <Button size="lg" onClick={handleAddToCart} className="flex-grow">
        Add to Cart
      </Button>
      <Button size="lg" variant="outline" className="px-3" onClick={handleFavoriteToggle} disabled={isLoadingFavorites}>
        {isLoadingFavorites ? <Loader2 className="h-5 w-5 animate-spin" /> :
          <Heart className={cn("h-5 w-5", isProductFavorite && "fill-destructive text-destructive")} />
        }
      </Button>
    </div>
  );
}
