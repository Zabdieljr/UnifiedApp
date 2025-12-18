
"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useCart, type CartItem as CartItemType } from '@/lib/shop/cart-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2, Plus, Minus, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { useDebounceCallback } from 'usehooks-ts'

interface CartItemProps {
  item: CartItemType;
}

export function CartItem({ item }: CartItemProps) {
  const { updateQuantity, removeFromCart } = useCart();
  const { toast } = useToast();
  const [displayQuantity, setDisplayQuantity] = useState(item.quantity);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const debouncedUpdateQuantity = useDebounceCallback(updateQuantity, 300);

  const handleQuantityChange = (newQuantity: number) => {
    const quantity = isNaN(newQuantity) || newQuantity < 1 ? 1 : newQuantity;
    setDisplayQuantity(quantity);
    debouncedUpdateQuantity(item.id, quantity);
  };
  
  const handleIncrement = () => {
    const newQuantity = displayQuantity + 1;
    setDisplayQuantity(newQuantity);
    debouncedUpdateQuantity(item.id, newQuantity);
  }
  
  const handleDecrement = () => {
    const newQuantity = displayQuantity - 1;
    if (newQuantity <= 0) {
      handleRemove();
    } else {
      setDisplayQuantity(newQuantity);
      debouncedUpdateQuantity(item.id, newQuantity);
    }
  }


  const handleRemove = () => {
    removeFromCart(item.id);
    toast({
      title: "Item removed",
      description: `${item.name} has been removed from your cart.`,
    });
  };

  if (!isClient) {
    return (
       <div className="flex items-center gap-4 p-4 border rounded-lg h-32">
          <Loader2 className="h-5 w-5 animate-spin" />
       </div>
    );
  }

  return (
    <div className="flex items-center gap-4 p-4 border rounded-lg">
      <div className="relative h-24 w-24 rounded-md overflow-hidden">
        <Image src={item.image} alt={item.name} fill className="object-cover" />
      </div>
      <div className="flex-grow">
        <Link href={`/products/${item.id}`} className="font-semibold hover:text-primary">{item.name}</Link>
        <p className="text-muted-foreground">${item.price.toFixed(2)}</p>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleDecrement}>
          <Minus className="h-4 w-4" />
        </Button>
        <Input 
          type="number" 
          className="w-14 h-8 text-center" 
          value={displayQuantity} 
          onChange={(e) => handleQuantityChange(parseInt(e.target.value, 10))}
          min={1}
        />
        <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleIncrement}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      <p className="font-semibold w-20 text-right">${(item.price * item.quantity).toFixed(2)}</p>
      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={handleRemove}>
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}

