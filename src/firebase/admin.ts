// src/firebase/admin.ts
// Uses lazy initialization with Proxy to avoid build-time errors

import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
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

  const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!serviceAccountString) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON environment variable is not set.');
  }

  const serviceAccount = JSON.parse(serviceAccountString);

  // The private_key in environment variables often has its newlines escaped.
  if (serviceAccount.private_key) {
    serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
  }

  app = initializeApp({
    credential: cert(serviceAccount),
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    databaseURL: `https://${process.env.FIREBASE_PROJECT_ID || 'beza-nexus'}-default-rtdb.firebaseio.com`,
  });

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
export { getAdminAuth, getAdminDb, getAdminStorage, getAdminRtdb };
export default { adminAuth, adminDb, adminStorage, adminRtdb };
