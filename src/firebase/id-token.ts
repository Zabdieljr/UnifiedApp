'use client';

import { getAuth } from 'firebase/auth';

/**
 * The signed-in user's Firebase ID token, to pass as the first argument of server actions
 * that verify the caller (see `src/lib/security/require-auth.ts`). Throws if signed out.
 * Works outside React components, so dialogs that only receive a `userId` prop can use it.
 */
export async function getIdTokenOrThrow(): Promise<string> {
    const user = getAuth().currentUser;
    if (!user) throw new Error('Not signed in.');
    return user.getIdToken();
}
