
'use client';

import { useState, useEffect } from 'react';
import { getDatabase, ref, onValue, off, Query } from 'firebase/database';
import { initializeFirebase } from '@/firebase';

// Initialize Firebase once
const { rtdb } = initializeFirebase();

/**
 * Hook to get a single value from the Realtime Database.
 * It listens for changes but returns the entire value snapshot.
 */
export function useRTDBValue<T>(path: string | undefined | null) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!path) {
      setIsLoading(false);
      setData(null);
      return;
    }
    
    const dbRef = ref(rtdb, path);
    const unsubscribe = onValue(
      dbRef,
      (snapshot) => {
        setData(snapshot.val());
        setIsLoading(false);
      },
      (err) => {
        setError(err as Error);
        setIsLoading(false);
      }
    );

    return () => off(dbRef, 'value', unsubscribe);
  }, [path]);

  return { data, isLoading, error };
}

/**
 * Hook to listen to a list of items from the Realtime Database.
 * Assumes the data at the path is an object/record of items.
 * Converts the object into an array of items, adding the key as `id`.
 */
export function useRTDBList<T>(path: string | Query | undefined | null) {
  const [data, setData] = useState<({ id: string } & T)[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!path) {
       setIsLoading(false);
       setData([]);
       return;
    }
    
    const dbRef = typeof path === 'string' ? ref(rtdb, path) : path;
    const listener = onValue(
      dbRef,
      (snapshot) => {
        const val = snapshot.val();
        if (val) {
          const list = Object.entries(val).map(([key, value]) => ({
            id: key,
            ...(value as T),
          }));
          setData(list);
        } else {
          setData([]);
        }
        setIsLoading(false);
      },
      (err) => {
        setError(err as Error);
        setIsLoading(false);
      }
    );

    return () => off(dbRef, 'value', listener);
  }, [path]);

  return { data, isLoading, error };
}

