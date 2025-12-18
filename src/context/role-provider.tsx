
'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { doc, onSnapshot } from 'firebase/firestore';

interface RoleContextType {
  userRole: string | null;
  isRoleLoading: boolean;
}

const RoleContext = createContext<RoleContextType>({
  userRole: null,
  isRoleLoading: true,
});

export function RoleProvider({ children }: { children: ReactNode }) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isRoleLoading, setIsRoleLoading] = useState(true);

  useEffect(() => {
    if (isUserLoading) {
      // Still waiting for auth state
      return;
    }

    if (!user) {
      // User is logged out
      setUserRole(null);
      setIsRoleLoading(false);
      return;
    }
    
    // User is logged in, listen for role changes in Firestore
    setIsRoleLoading(true);
    const userDocRef = doc(firestore, 'users', user.uid);
    const unsubscribe = onSnapshot(userDocRef, 
      (docSnap) => {
        if (docSnap.exists()) {
          const role = docSnap.data()?.role || 'pending';
          setUserRole(role);
          
          // Force refresh the token to get custom claims if the role changes
          user.getIdToken(true);

        } else {
          // User doc doesn't exist, default to pending
          setUserRole('pending');
        }
        setIsRoleLoading(false);
      },
      (error) => {
        console.error("Error fetching user role:", error);
        setUserRole('pending'); // Default to a restrictive role on error
        setIsRoleLoading(false);
      }
    );

    return () => unsubscribe();

  }, [user, isUserLoading, firestore]);
  
  const value = { userRole, isRoleLoading };

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole(): RoleContextType {
  const context = useContext(RoleContext);
  if (context === undefined) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
}

