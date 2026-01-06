
'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase, get } from 'firebase/database';
import { getStorage } from 'firebase/storage';

// Firebase configuration loaded from environment variables
// These NEXT_PUBLIC_ prefixed variables are available in the browser
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || '',
};

// Validate that essential config is present
if (typeof window !== 'undefined' && !firebaseConfig.apiKey) {
  console.warn(
    '[Firebase] Missing NEXT_PUBLIC_FIREBASE_API_KEY environment variable. ' +
    'Firebase will not initialize correctly. Check your .env file.'
  );
}

let firebaseApp: FirebaseApp;
let auth: ReturnType<typeof getAuth>;
let db: ReturnType<typeof getFirestore>;
let rtdb: ReturnType<typeof getDatabase>;
let storage: ReturnType<typeof getStorage>;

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
  storage = getStorage(firebaseApp);

  return { firebaseApp, auth, db, rtdb, storage };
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
export { db, rtdb, storage };

