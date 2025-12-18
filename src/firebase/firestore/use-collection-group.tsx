'use client';

import { useState, useEffect } from 'react';
import {
  Query,
  onSnapshot,
  DocumentData,
  FirestoreError,
  QuerySnapshot,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export type WithId<T> = T & { id: string };

export interface UseCollectionGroupResult<T> {
  data: WithId<T>[] | null;
  isLoading: boolean;
  error: FirestoreError | Error | null;
}

/**
 * React hook to subscribe to a Firestore collection group query in real-time.
 * It can optionally extract the parent document ID (e.g., userId) and include it in the result.
 * 
 * IMPORTANT! YOU MUST MEMOIZE the inputted query or this will cause infinite re-renders.
 * Use useMemoFirebase for this.
 * 
 * @template T Type of the document data.
 * @param {Query<DocumentData> | null | undefined} query - The Firestore collection group query.
 * @param {string} [parentIdKey] - Optional. The key to use for storing the parent document's ID. If provided, the parent ID is extracted.
 * @returns {UseCollectionGroupResult<T>} Object with data, isLoading, error.
 */
export function useCollectionGroup<T = any>(
  query: Query<DocumentData> | null | undefined,
  idKey?: string
): UseCollectionGroupResult<T> {
  type ResultItemType = WithId<T>;
  type StateDataType = ResultItemType[] | null;

  const [data, setData] = useState<StateDataType>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

  useEffect(() => {
    if (!query) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const unsubscribe = onSnapshot(
      query,
      (snapshot: QuerySnapshot<DocumentData>) => {
        const results: ResultItemType[] = [];
        for (const doc of snapshot.docs) {
           const docData: any = {
            ...(doc.data() as T),
          };
          
          if (idKey) {
            docData[idKey] = doc.id;
          } else {
            docData.id = doc.id;
          }
          
          results.push(docData as ResultItemType);
        }
        setData(results);
        setError(null);
        setIsLoading(false);
      },
      (err: FirestoreError) => {
        const path = (query as any)._query.path?.canonicalString() || 'collection group';
        const contextualError = new FirestorePermissionError({
          operation: 'list',
          path: path,
        });

        setError(contextualError);
        setData(null);
        setIsLoading(false);
        errorEmitter.emit('permission-error', contextualError);
      }
    );

    return () => unsubscribe();
  }, [query, idKey]);

  return { data, isLoading, error };
}

