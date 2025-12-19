
'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase, get } from 'firebase/database';

// IMPORTANT: This configuration is used for CLIENT-SIDE initialization.
// Server-side initialization uses environment variables.
export const firebaseConfig = {
  apiKey: "AIzaSyDqoBMcmFusBooWWPushikYVtQV9FxRfvw",
  authDomain: "beza-nexus.firebaseapp.com",
  projectId: "beza-nexus",
  storageBucket: "beza-nexus.firebasestorage.app",
  messagingSenderId: "300510548806",
  appId: "1:300510548806:web:67a7c76ac724843d210b47",
  // databaseURL might not be returned in SDK config if RTDB isn't fully ready or used,
  // but usually it follows the pattern: https://<project-id>-default-rtdb.firebaseio.com/
  // I will check if list_resources returned it, otherwise I'll infer it.
  databaseURL: "https://beza-nexus-default-rtdb.firebaseio.com/"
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

