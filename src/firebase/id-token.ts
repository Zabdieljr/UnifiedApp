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

/**
 * Wrap a form server action used with `useActionState` so the caller's ID token is added to the
 * FormData as `idToken` (form actions have a fixed `(state, formData)` signature).
 * Define the wrapped action at module level: `const action = withIdToken(myServerAction);`
 */
export function withIdToken<S>(action: (state: S, formData: FormData) => Promise<S>) {
    return async (state: S, formData: FormData): Promise<S> => {
        formData.set('idToken', await getIdTokenOrThrow());
        return action(state, formData);
    };
}
