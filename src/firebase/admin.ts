// src/firebase/admin.ts
import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { getDatabase } from 'firebase-admin/database';

let app: App;

if (!getApps().length) {
  try {
    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!serviceAccountString) {
      throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON environment variable is not set.');
    }

    const serviceAccount = JSON.parse(serviceAccountString);

    // The private_key in environment variables often has its newlines escaped.
    // We need to replace them back to actual newlines for the SDK to parse it correctly.
    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
    }

    app = initializeApp({
      credential: cert(serviceAccount),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      databaseURL: `https://${process.env.FIREBASE_PROJECT_ID || 'beza-nexus'}-default-rtdb.firebaseio.com`,
    });
  } catch (error: any) {
    console.error('Firebase Admin SDK initialization failed:', error.message);
    // In a real app, you might want to handle this more gracefully,
    // but for now, we'll log the error. The app will likely fail on auth-gated
    // server actions if this initialization fails.
  }
} else {
  app = getApps()[0];
}

const adminAuth = getAuth(app!);
const adminDb = getFirestore(app!);
const adminStorage = getStorage(app!).bucket();
const adminRtdb = getDatabase(app!);

export { adminAuth, adminDb, adminStorage, adminRtdb };
export default app;
