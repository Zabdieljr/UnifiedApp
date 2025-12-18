import admin from 'firebase-admin';
import { config } from 'dotenv';
config();

// Initialize Admin SDK exactly once — synchronously at import time
// Initialize Admin SDK exactly once — synchronously at import time
if (!admin.apps.length) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET;

  // Configuration check
  if (!storageBucket) {
    console.error('FIREBASE_STORAGE_BUCKET is missing in environment variables.');
    // We don't throw immediately to allow basic app build, but storage calls will fail.
  }

  // Determine credential type: Explicit (local dev) or ADC (App Hosting/Cloud)
  let credential;

  if (clientEmail && privateKey && projectId) {
    // Local development with .env variables
    credential = admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    });
  } else {
    // Production / App Hosting using Application Default Credentials (ADC)
    // This requires the App Hosting environment to provide credentials automatically
    credential = admin.credential.applicationDefault();
  }

  admin.initializeApp({
    credential,
    projectId: projectId || undefined, // projectId is optional with ADC but good to valid
    storageBucket: storageBucket,
    databaseURL: `https://${projectId}-default-rtdb.firebaseio.com`, // Robust fallback
  });
}

// These are now 100% safe — app is already initialized with both URLs
export const adminApp = admin.app();
export const adminAuth = admin.auth();
export const adminDb = admin.firestore();        // ← your existing Firestore
export const adminRtdb = admin.database();       // ← new chat / live features
export const adminStorage = admin.storage().bucket();
export const isFirebaseAdminInitialized = admin.apps.length > 0;

export default admin;

