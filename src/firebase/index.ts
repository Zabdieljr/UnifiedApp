
'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase, get } from 'firebase/database';

// IMPORTANT: This configuration is used for CLIENT-SIDE initialization.
// Server-side initialization uses environment variables.
import { firebaseConfig } from '@/lib/firebase/config';
export { firebaseConfig };

import { getStorage } from 'firebase/storage';

// ... (existing imports)

let firebaseApp: FirebaseApp;
let auth: ReturnType<typeof getAuth>;
let db: ReturnType<typeof getFirestore>;
let rtdb: ReturnType<typeof getDatabase>;
let storage: ReturnType<typeof getStorage>; // Add storage type

export function initializeFirebase() {
  if (getApps().length === 0) {
    firebaseApp = initializeApp(firebaseConfig);
  } else {
    firebaseApp = getApp();
  }
  auth = getAuth(firebaseApp);
  db = getFirestore(firebaseApp);
  rtdb = getDatabase(firebaseApp);
  storage = getStorage(firebaseApp); // Initialize storage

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
export { db, rtdb, storage }; // Export storage

