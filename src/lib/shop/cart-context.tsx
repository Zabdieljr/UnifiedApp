
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { collection, doc, onSnapshot, writeBatch, getDocs, query, where } from 'firebase/firestore';
import type { PromoCode } from './products';

export interface CartItem {
  id: string; // This will be the product ID
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export interface AppliedCode {
  code: string;
  promoType: 'discount' | 'gift_card';
  // For discounts
  type?: 'percentage' | 'fixed';
  value?: number;
  // For gift cards
  balance?: number;
  // Calculated value
  displayValue: number;
}


interface CartContextType {
  cartItems: CartItem[];
  appliedCodes: AppliedCode[];
  affiliateRef: string | null;
  addToCart: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  applyCode: (code: string) => Promise<{ success: boolean; message: string; type: 'discount' | 'gift_card' | 'error' }>;
  removeCode: (code: string) => void;
  subtotal: number;
  discount: number;
  giftCardAmount: number;
  total: number;
  isLoading: boolean;
  setAffiliateRef: (ref: string | null) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY_CART = 'aetheria_anonymous_cart';
const LOCAL_STORAGE_KEY_CODES = 'aetheria_anonymous_codes';


export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [appliedCodes, setAppliedCodes] = useState<AppliedCode[]>([]);
  const [affiliateRef, setAffiliateRef] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  useEffect(() => {
    try {
      const ref = sessionStorage.getItem('aetheria_affiliate_ref');
      if (ref) {
        setAffiliateRef(ref);
      }
    } catch (error) {
      console.error("Could not read affiliate ref from sessionStorage", error);
    }
  }, []);

  const getLocalCart = (): CartItem[] => {
    try {
      const storedCart = localStorage.getItem(LOCAL_STORAGE_KEY_CART);
      return storedCart ? JSON.parse(storedCart) : [];
    } catch (error) {
      console.error("Failed to parse local cart from localStorage", error);
      return [];
    }
  };

  const setLocalCart = (items: CartItem[]) => {
    localStorage.setItem(LOCAL_STORAGE_KEY_CART, JSON.stringify(items));
  };

  const getLocalCodes = (): AppliedCode[] => {
    try {
      const storedCodes = localStorage.getItem(LOCAL_STORAGE_KEY_CODES);
      return storedCodes ? JSON.parse(storedCodes) : [];
    } catch (error) {
      console.error("Failed to parse local codes from localStorage", error);
      return [];
    }
  };

  const setLocalCodes = (codes: AppliedCode[]) => {
    localStorage.setItem(LOCAL_STORAGE_KEY_CODES, JSON.stringify(codes));
  };

  const mergeCartsAndClearLocal = useCallback(async () => {
    if (!firestore || !user) return;

    const localCart = getLocalCart();
    if (localCart.length === 0) return;

    const cartCollectionRef = collection(firestore, `users/${user.uid}/shopping_cart`);
    const q = query(cartCollectionRef);
    const serverSnapshot = await getDocs(q);
    const serverItems = serverSnapshot.docs.map(d => ({ id: d.id, ...d.data() } as CartItem));

    const batch = writeBatch(firestore);

    localCart.forEach(localItem => {
      const serverItem = serverItems.find(item => item.id === localItem.id);
      if (serverItem) {
        const docRef = doc(cartCollectionRef, localItem.id);
        batch.update(docRef, { quantity: serverItem.quantity + localItem.quantity });
      } else {
        const docRef = doc(cartCollectionRef, localItem.id);
        batch.set(docRef, {
          name: localItem.name,
          price: localItem.price,
          image: localItem.image,
          quantity: localItem.quantity
        });
      }
    });

    await batch.commit();
    localStorage.removeItem(LOCAL_STORAGE_KEY_CART);
    // Note: For simplicity, we are not merging discount codes. Local codes are discarded on login.
    localStorage.removeItem(LOCAL_STORAGE_KEY_CODES);

  }, [firestore, user]);


  useEffect(() => {
    let unsubscribeCart: (() => void) | undefined;
    let cleanupLocal: (() => void) | undefined;
    let isActive = true;

    if (isUserLoading) {
      setIsLoading(true);
      return;
    }

    if (user && firestore) {
      mergeCartsAndClearLocal().then(() => {
        if (!isActive) return;

        const cartCollectionRef = collection(firestore, `users/${user.uid}/shopping_cart`);
        unsubscribeCart = onSnapshot(cartCollectionRef, (snapshot) => {
          const items = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as CartItem));
          if (isActive) {
            setCartItems(items);
            setIsLoading(false);
          }
        }, (error) => {
          console.error("Error fetching cart from Firestore:", error);
          if (isActive) setIsLoading(false);
        });

        // For logged-in users, codes are not persisted in Firestore. Reset on mount.
        if (isActive) setAppliedCodes([]);
      });

    } else {
      // User is logged out, use localStorage
      setCartItems(getLocalCart());
      setAppliedCodes(getLocalCodes());
      setIsLoading(false);

      const handleStorageChange = (event: StorageEvent) => {
        if (event.key === LOCAL_STORAGE_KEY_CART) {
          setCartItems(getLocalCart());
        }
        if (event.key === LOCAL_STORAGE_KEY_CODES) {
          setAppliedCodes(getLocalCodes());
        }
      };
      window.addEventListener('storage', handleStorageChange);
      cleanupLocal = () => window.removeEventListener('storage', handleStorageChange);
    }

    return () => {
      isActive = false;
      if (unsubscribeCart) unsubscribeCart();
      if (cleanupLocal) cleanupLocal();
    };
  }, [user, isUserLoading, firestore, mergeCartsAndClearLocal]);

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const { discount, giftCardAmount, total } = React.useMemo(() => {
    let calculatedDiscount = 0;
    let calculatedGiftCardAmount = 0;

    const discountCode = appliedCodes.find(c => c.promoType === 'discount');
    if (discountCode) {
      if (discountCode.type === 'percentage') {
        calculatedDiscount = subtotal * ((discountCode.value || 0) / 100);
      } else {
        calculatedDiscount = discountCode.value || 0;
      }
    }

    const subtotalAfterDiscount = Math.max(0, subtotal - calculatedDiscount);

    const giftCard = appliedCodes.find(c => c.promoType === 'gift_card');
    if (giftCard) {
      calculatedGiftCardAmount = Math.min(giftCard.balance || 0, subtotalAfterDiscount);
    }

    const calculatedTotal = Math.max(0, subtotalAfterDiscount - calculatedGiftCardAmount);

    return { discount: calculatedDiscount, giftCardAmount: calculatedGiftCardAmount, total: calculatedTotal };
  }, [subtotal, appliedCodes]);

  const applyCode = async (code: string): Promise<{ success: boolean; message: string; type: 'discount' | 'gift_card' | 'error' }> => {
    if (!firestore) {
      return { success: false, message: 'Database not available.', type: 'error' };
    }

    const upperCaseCode = code.toUpperCase();

    const discountsRef = collection(firestore, 'discounts');
    const q = query(discountsRef, where('code', '==', upperCaseCode), where('status', '==', 'active'));

    try {
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        return { success: false, message: 'Invalid or expired code.', type: 'error' };
      }

      const discountDoc = querySnapshot.docs[0];
      const codeData = discountDoc.data() as PromoCode;

      // Check if a code of the same type is already applied
      if (appliedCodes.some(c => c.promoType === codeData.promoType)) {
        return { success: false, message: `A ${codeData.promoType} code is already applied.`, type: 'error' };
      }

      let newAppliedCode: AppliedCode;

      if (codeData.promoType === 'gift_card') {
        if (!codeData.balance || codeData.balance <= 0) {
          return { success: false, message: 'This gift card has no balance.', type: 'error' };
        }
        newAppliedCode = {
          code: codeData.code,
          promoType: 'gift_card',
          balance: codeData.balance,
          displayValue: Math.min(codeData.balance, total)
        }
      } else { // discount
        newAppliedCode = {
          code: codeData.code,
          promoType: 'discount',
          type: codeData.type!,
          value: codeData.value!,
          displayValue: 0 // Will be calculated in useMemo
        };
      }

      const newCodes = [...appliedCodes, newAppliedCode];

      setAppliedCodes(newCodes);
      if (!user) {
        setLocalCodes(newCodes);
      }
      return { success: true, message: `${codeData.promoType === 'gift_card' ? 'Gift card' : 'Discount'} applied!`, type: codeData.promoType };
    } catch (error) {
      console.error("Error applying code:", error);
      return { success: false, message: 'An unexpected error occurred.', type: 'error' };
    }
  };

  const removeCode = (code: string) => {
    const newCodes = appliedCodes.filter(c => c.code !== code);
    setAppliedCodes(newCodes);
    if (!user) {
      setLocalCodes(newCodes);
    }
  };

  const addToCart = async (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => {
    const quantityToAdd = item.quantity || 1;
    if (user && firestore) {
      const cartCollectionRef = collection(firestore, `users/${user.uid}/shopping_cart`);
      const docRef = doc(cartCollectionRef, item.id);
      const existingItem = cartItems.find(i => i.id === item.id);
      const newQuantity = existingItem ? existingItem.quantity + quantityToAdd : quantityToAdd;
      await writeBatch(firestore).set(docRef, {
        name: item.name,
        price: item.price,
        image: item.image,
        quantity: newQuantity
      }, { merge: true }).commit();
    } else {
      setCartItems(prevItems => {
        const existingItem = prevItems.find(i => i.id === item.id);
        let newItems;
        if (existingItem) {
          newItems = prevItems.map(i =>
            i.id === item.id ? { ...i, quantity: i.quantity + quantityToAdd } : i
          );
        } else {
          newItems = [...prevItems, { ...item, quantity: quantityToAdd }];
        }
        setLocalCart(newItems);
        return newItems;
      });
    }
  };

  const removeFromCart = async (productId: string) => {
    if (user && firestore) {
      const docRef = doc(firestore, `users/${user.uid}/shopping_cart`, productId);
      await writeBatch(firestore).delete(docRef).commit();
    } else {
      const newItems = cartItems.filter(item => item.id !== productId);
      setLocalCart(newItems);
      setCartItems(newItems);
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    if (user && firestore) {
      const docRef = doc(firestore, `users/${user.uid}/shopping_cart`, productId);
      await writeBatch(firestore).update(docRef, { quantity }).commit();
    } else {
      const newItems = cartItems.map(item => (item.id === productId ? { ...item, quantity } : item));
      setLocalCart(newItems);
      setCartItems(newItems);
    }
  };

  const clearCart = async () => {
    if (user && firestore) {
      const cartCollectionRef = collection(firestore, `users/${user.uid}/shopping_cart`);
      const snapshot = await getDocs(cartCollectionRef);
      const batch = writeBatch(firestore);
      snapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
    } else {
      setLocalCart([]);
      setCartItems([]);
    }
    // Also clear applied codes
    setAppliedCodes([]);
    if (!user) {
      setLocalCodes([]);
    }
  };

  return (
    <CartContext.Provider
      value={{ cartItems, appliedCodes, affiliateRef, setAffiliateRef, addToCart, removeFromCart, updateQuantity, clearCart, subtotal, discount, giftCardAmount, total, isLoading, applyCode, removeCode }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

