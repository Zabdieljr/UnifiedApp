
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { collection, doc, onSnapshot, writeBatch, getDocs, deleteDoc, setDoc, serverTimestamp } from 'firebase/firestore';

interface Favorite {
  productId: string;
  addedAt: any;
}

interface FavoritesContextType {
  favoriteProductIds: string[];
  addToFavorites: (productId: string) => void;
  removeFromFavorites: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
  isLoading: boolean;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY_FAVORITES = 'aetheria_anonymous_favorites';

export const FavoritesProvider = ({ children }: { children: ReactNode }) => {
  const [favoriteProductIds, setFavoriteProductIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const getLocalFavorites = (): string[] => {
    try {
      const storedFavorites = localStorage.getItem(LOCAL_STORAGE_KEY_FAVORITES);
      return storedFavorites ? JSON.parse(storedFavorites) : [];
    } catch (error) {
      console.error("Failed to parse local favorites from localStorage", error);
      return [];
    }
  };

  const setLocalFavorites = (productIds: string[]) => {
    localStorage.setItem(LOCAL_STORAGE_KEY_FAVORITES, JSON.stringify(productIds));
  };

  const mergeFavoritesAndClearLocal = useCallback(async () => {
    if (!firestore || !user) return;

    const localFavorites = getLocalFavorites();
    if (localFavorites.length === 0) return;

    const favoritesCollectionRef = collection(firestore, `users/${user.uid}/favorites`);
    const batch = writeBatch(firestore);

    localFavorites.forEach(productId => {
      const docRef = doc(favoritesCollectionRef, productId);
      batch.set(docRef, { productId, addedAt: serverTimestamp() });
    });

    await batch.commit();
    localStorage.removeItem(LOCAL_STORAGE_KEY_FAVORITES);

  }, [firestore, user]);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cleanupLocal: (() => void) | undefined;
    let isActive = true;

    if (isUserLoading) {
      setIsLoading(true);
      return;
    }

    if (user && firestore) {
      mergeFavoritesAndClearLocal().then(() => {
        if (!isActive) return;

        const favoritesCollectionRef = collection(firestore, `users/${user.uid}/favorites`);
        unsubscribe = onSnapshot(favoritesCollectionRef, (snapshot) => {
          const ids = snapshot.docs.map(doc => doc.id);
          if (isActive) {
            setFavoriteProductIds(ids);
            setIsLoading(false);
          }
        }, (error) => {
          console.error("Error fetching favorites from Firestore:", error);
          if (isActive) setIsLoading(false);
        });
      });
    } else {
      setFavoriteProductIds(getLocalFavorites());
      setIsLoading(false);

      const handleStorageChange = (event: StorageEvent) => {
        if (event.key === LOCAL_STORAGE_KEY_FAVORITES) {
          setFavoriteProductIds(getLocalFavorites());
        }
      };
      window.addEventListener('storage', handleStorageChange);
      cleanupLocal = () => window.removeEventListener('storage', handleStorageChange);
    }

    return () => {
      isActive = false;
      if (unsubscribe) unsubscribe();
      if (cleanupLocal) cleanupLocal();
    };
  }, [user, isUserLoading, firestore, mergeFavoritesAndClearLocal]);

  const addToFavorites = async (productId: string) => {
    if (isFavorite(productId)) return;

    if (user && firestore) {
      const docRef = doc(firestore, `users/${user.uid}/favorites`, productId);
      await setDoc(docRef, { productId, addedAt: serverTimestamp() });
    } else {
      const newFavorites = [...favoriteProductIds, productId];
      setLocalFavorites(newFavorites);
      setFavoriteProductIds(newFavorites);
    }
  };

  const removeFromFavorites = async (productId: string) => {
    if (!isFavorite(productId)) return;

    if (user && firestore) {
      const docRef = doc(firestore, `users/${user.uid}/favorites`, productId);
      await deleteDoc(docRef);
    } else {
      const newFavorites = favoriteProductIds.filter(id => id !== productId);
      setLocalFavorites(newFavorites);
      setFavoriteProductIds(newFavorites);
    }
  };

  const isFavorite = (productId: string) => {
    return favoriteProductIds.includes(productId);
  };

  return (
    <FavoritesContext.Provider
      value={{ favoriteProductIds, addToFavorites, removeFromFavorites, isFavorite, isLoading }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (context === undefined) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
};

