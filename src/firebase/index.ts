
'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase, get } from 'firebase/database';

// IMPORTANT: This configuration is used for CLIENT-SIDE initialization.
// Server-side initialization uses environment variables.
export const firebaseConfig = {
  apiKey: "AIzaSyC9tw-J8qWMs5aPEXqVpFLptLlb2WrRZTw",
  authDomain: "studio-6890520057-7f8f3.firebaseapp.com",
  projectId: "studio-6890520057-7f8f3",
  storageBucket: "studio-6890520057-7f8f3.firebasestorage.app",
  messagingSenderId: "510548406217",
  appId: "1:510548406217:web:6cabbbed3194c9ea514218",
  databaseURL: "https://studio-6890520057-7f8f3-default-rtdb.firebaseio.com/"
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

