
'use client';

import React, { DependencyList, createContext, useContext, ReactNode, useMemo, useState, useEffect } from 'react';
import { FirebaseApp } from 'firebase/app';
import { Firestore, doc, getDoc } from 'firebase/firestore';
import { Auth, User, onAuthStateChanged } from 'firebase/auth';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener'
import { getDatabase } from 'firebase/database';
import { Loader2 } from 'lucide-react';

// Combined state for the Firebase context
export interface FirebaseContextState {
  firebaseApp: FirebaseApp | null;
  firestore: Firestore | null;
  auth: Auth | null;
  rtdb: ReturnType<typeof getDatabase> | null;
  // User authentication state
  user: User | null;
  isUserLoading: boolean; // True during initial auth check
  userError: Error | null; // Error from auth listener
  userRole: string | null;
  isRoleLoading: boolean;
}

// Return type for useFirebase()
export interface FirebaseServicesAndUser extends Omit<FirebaseContextState, 'areServicesAvailable'> {
  firebaseApp: FirebaseApp;
  firestore: Firestore;
  auth: Auth;
  rtdb: ReturnType<typeof getDatabase>;
}


// React Context
export const FirebaseContext = createContext<FirebaseContextState | undefined>(undefined);

/**
 * FirebaseProvider manages and provides Firebase services and user authentication state.
 */
export const FirebaseProvider: React.FC<{ children: ReactNode, firebaseApp: FirebaseApp, firestore: Firestore, auth: Auth, rtdb: ReturnType<typeof getDatabase> }> = ({
  children,
  firebaseApp,
  firestore,
  auth,
  rtdb
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isRoleLoading, setIsRoleLoading] = useState(true);
  const [userError, setUserError] = useState<Error | null>(null);

  // Effect to subscribe to Firebase auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        setUser(firebaseUser);
        setIsAuthLoading(false);

        if (firebaseUser) {
          setIsRoleLoading(true);
          try {
            // Force refresh the token to get latest custom claims
            const idTokenResult = await firebaseUser.getIdTokenResult(true);
            const role = (idTokenResult.claims.role as string) || 'pending';
            setUserRole(role);
          } catch (error) {
            console.error("FirebaseProvider: Error getting user role from token:", error);
            setUserRole('pending'); // Default to a restrictive role on error
          } finally {
            setIsRoleLoading(false);
          }
        } else {
          // No user, so no role
          setUserRole(null);
          setIsRoleLoading(false);
        }
      },
      (error) => {
        console.error("FirebaseProvider: onAuthStateChanged error:", error);
        setUser(null);
        setUserRole(null);
        setUserError(error);
        setIsAuthLoading(false);
        setIsRoleLoading(false);
      }
    );
    return () => unsubscribe();
  }, [auth, firestore]);

  // Memoize the context value
  const contextValue = useMemo((): FirebaseContextState => ({
    firebaseApp,
    firestore,
    auth,
    rtdb,
    user,
    isUserLoading: isAuthLoading,
    userError,
    userRole,
    isRoleLoading: isAuthLoading || isRoleLoading,
  }), [firebaseApp, firestore, auth, rtdb, user, isAuthLoading, userError, userRole, isRoleLoading]);
  
  const isLoading = isAuthLoading || (user && isRoleLoading);

  return (
    <FirebaseContext.Provider value={contextValue}>
      <FirebaseErrorListener />
      {isLoading ? (
         <div className="flex h-screen w-full items-center justify-center bg-background">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : children}
    </FirebaseContext.Provider>
  );
};

/**
 * Hook to access core Firebase services and user authentication state.
 * Throws error if core services are not available or used outside provider.
 */
export const useFirebase = (): FirebaseServicesAndUser => {
  const context = useContext(FirebaseContext);

  if (context === undefined) {
    throw new Error('useFirebase must be used within a FirebaseProvider.');
  }

  if (!context.firebaseApp || !context.firestore || !context.auth || !context.rtdb) {
    throw new Error('Firebase core services not available. Check FirebaseProvider props.');
  }

  return {
    firebaseApp: context.firebaseApp,
    firestore: context.firestore,
    auth: context.auth,
    rtdb: context.rtdb,
    user: context.user,
    isUserLoading: context.isUserLoading,
    userError: context.userError,
    userRole: context.userRole,
    isRoleLoading: context.isRoleLoading,
  };
};

/** Hook to access Firebase Auth instance. */
export const useAuth = (): Auth => {
  const { auth } = useFirebase();
  return auth;
};

/** Hook to access Firestore instance. */
export const useFirestore = (): Firestore => {
  const { firestore } = useFirebase();
  return firestore;
};

/** Hook to access Firebase App instance. */
export const useFirebaseApp = (): FirebaseApp => {
  const { firebaseApp } = useFirebase();
  return firebaseApp;
};

/** Hook to access Realtime Database instance */
export const useRTDB = (): ReturnType<typeof getDatabase> => {
    const { rtdb } = useFirebase();
    return rtdb;
}

type MemoFirebase <T> = T & {__memo?: boolean};

export function useMemoFirebase<T>(factory: () => T, deps: DependencyList): T | (MemoFirebase<T>) {
  const memoized = useMemo(factory, deps);
  
  if(typeof memoized !== 'object' || memoized === null) return memoized;
  (memoized as MemoFirebase<T>).__memo = true;
  
  return memoized;
}

/**
 * Hook specifically for accessing the authenticated user's state.
 * This provides the User object, loading status, and any auth errors.
 */
export const useUser = (): Omit<FirebaseContextState, 'firebaseApp' | 'firestore' | 'auth' | 'rtdb'> => {
  const { user, isUserLoading, userError, userRole, isRoleLoading } = useFirebase();
  return { user, isUserLoading, userError, userRole, isRoleLoading };
};

/**
 * Hook to get just the user's role and its loading state.
 */
export const useRole = (): { userRole: string | null; isRoleLoading: boolean; } => {
    const { userRole, isRoleLoading } = useFirebase();
    return { userRole, isRoleLoading };
}

