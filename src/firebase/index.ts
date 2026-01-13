
'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase, get } from 'firebase/database';

// IMPORTANT: This configuration is used for CLIENT-SIDE initialization.
// Server-side initialization uses environment variables.
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  // databaseURL might not be returned in SDK config if RTDB isn't fully ready or used,
  // but usually it follows the pattern: https://<project-id>-default-rtdb.firebaseio.com/
  // I will check if list_resources returned it, otherwise I'll infer it.
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL
};

let firebaseApp: FirebaseApp;
let auth: ReturnType<typeof getAuth>;
let db: ReturnType<typeof getFirestore>;
let rtdb: ReturnType<typeof getDatabase>;

/**
 * Initializes and returns the Firebase App instance, ensuring it's a singleton.
 * This function handles both client-side and server-side contexts gracefully.
 */
export function initializeFirebase() {
  if (getApps().length === 0) {
    firebaseApp = initializeApp(firebaseConfig);
  } else {
    firebaseApp = getApp();
  }
  auth = getAuth(firebaseApp);
  db = getFirestore(firebaseApp);
  rtdb = getDatabase(firebaseApp);

  return { firebaseApp, auth, db, rtdb };
}

// Export all other necessary Firebase utilities
export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';

// Correctly export the db instance for use in components that need it.
export { db, rtdb };

