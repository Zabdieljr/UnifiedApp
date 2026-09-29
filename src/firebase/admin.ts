// src/firebase/admin.ts
// Uses lazy initialization with Proxy to avoid build-time errors

import { initializeApp, getApps, cert, App, applicationDefault } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { getDatabase, Database } from 'firebase-admin/database';
import { Bucket } from '@google-cloud/storage';

// Lazy initialization flags and instances
let app: App | null = null;
let _adminAuth: Auth | null = null;
let _adminDb: Firestore | null = null;
let _adminStorage: Bucket | null = null;
let _adminRtdb: Database | null = null;

function initializeAdmin(): App {
  if (app) return app;

  if (getApps().length > 0) {
    app = getApps()[0];
    return app;
  }

  // Use Application Default Credentials (ADC)
  // This automatically uses the identity of the App Hosting environment.
  // We MUST have FIREBASE_PROJECT_ID set in the environment (apphosting.yaml).
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT;

  if (!projectId) {
    throw new Error('FATAL: FIREBASE_PROJECT_ID and GCLOUD_PROJECT are not set. Cannot initialize Admin SDK.');
  }

  // Check for Service Account JSON in env (deployed or local fallback)
  // Check for Service Account JSON in env (deployed or local fallback)
  // const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  // let credential;

  // DEBUG: Check if we have the key
  // console.log(`[AdminInit] Checking credentials. JSON Key Present: ${!!serviceAccountJson}`);

  /*
  if (serviceAccountJson) {
    try {
      const serviceAccount = JSON.parse(serviceAccountJson);
      credential = cert(serviceAccount);
      console.log('[AdminInit] Successfully loaded Service Account from JSON.');
    } catch (e) {
      console.error('[AdminInit] Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON', e);
      // Fallback to avoid crash, but likely won't work for admin tasks
      credential = applicationDefault();
    }
  } else {
    */
  // Use Application Default Credentials (ADC)
  // This uses the "App Hosting Compute" identity we just fixed in IAM.
  console.log('[AdminInit] Enforcing Application Default Credentials (ADC).');
  const credential = applicationDefault();
  // }

  app = initializeApp({
    credential,
    projectId: projectId,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || `${projectId}.firebasestorage.app`,
    databaseURL: process.env.FIREBASE_DATABASE_URL || `https://${projectId}-default-rtdb.firebaseio.com`,
  });

  // Ensure App Hosting uses the Secret Manager key
  return app;
}

// Lazy getters
function getAdminAuth(): Auth {
  if (!_adminAuth) {
    _adminAuth = getAuth(initializeAdmin());
  }
  return _adminAuth;
}

function getAdminDb(): Firestore {
  if (!_adminDb) {
    _adminDb = getFirestore(initializeAdmin());
  }
  return _adminDb;
}

function getAdminStorage(): Bucket {
  if (!_adminStorage) {
    _adminStorage = getStorage(initializeAdmin()).bucket();
  }
  return _adminStorage;
}

function getAdminRtdb(): Database {
  if (!_adminRtdb) {
    _adminRtdb = getDatabase(initializeAdmin());
  }
  return _adminRtdb;
}

// Create Proxy objects that lazily initialize on first access
// This allows existing code like `adminDb.collection(...)` to work without changes
const adminDb: Firestore = new Proxy({} as Firestore, {
  get(_target, prop) {
    const instance = getAdminDb();
    const value = (instance as any)[prop];
    if (typeof value === 'function') {
      return value.bind(instance);
    }
    return value;
  }
});

const adminAuth: Auth = new Proxy({} as Auth, {
  get(_target, prop) {
    const instance = getAdminAuth();
    const value = (instance as any)[prop];
    if (typeof value === 'function') {
      return value.bind(instance);
    }
    return value;
  }
});

const adminStorage: Bucket = new Proxy({} as Bucket, {
  get(_target, prop) {
    const instance = getAdminStorage();
    const value = (instance as any)[prop];
    if (typeof value === 'function') {
      return value.bind(instance);
    }
    return value;
  }
});

const adminRtdb: Database = new Proxy({} as Database, {
  get(_target, prop) {
    const instance = getAdminRtdb();
    const value = (instance as any)[prop];
    if (typeof value === 'function') {
      return value.bind(instance);
    }
    return value;
  }
});

export { adminAuth, adminDb, adminStorage, adminRtdb };
export { initializeAdmin as getAdminApp, getAdminAuth, getAdminDb, getAdminStorage, getAdminRtdb };
export default { adminAuth, adminDb, adminStorage, adminRtdb };
