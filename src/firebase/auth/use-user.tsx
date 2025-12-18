
'use client';

import { Auth, User } from 'firebase/auth';
import { useFirebase } from '@/firebase/provider'; 

// Define the shape of the hook's return value, including role information
export interface UserHookResult {
  user: User | null;
  isUserLoading: boolean;
  userError: Error | null;
  userRole: string | null;
  isRoleLoading: boolean;
}

/**
 * A hook to get the current Firebase user's authentication state and role.
 * It primarily relies on the centralized FirebaseProvider for its state.
 *
 * @returns {UserHookResult} An object containing the user, role, loading states, and error.
 */
export const useUser = (): UserHookResult => {
  const { user, isUserLoading, userError, userRole, isRoleLoading } = useFirebase();
  
  return {
    user,
    isUserLoading,
    userError,
    userRole,
    isRoleLoading,
  };
};

