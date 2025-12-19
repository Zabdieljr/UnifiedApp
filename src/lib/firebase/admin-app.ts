import app, { adminAuth, adminDb, adminStorage, adminRtdb } from '@/firebase/admin';
import admin from 'firebase-admin';

// Re-export instances from the single source of truth
export { adminAuth, adminDb, adminStorage, adminRtdb };
export const adminApp = app;

// Compatibility exports
export const isFirebaseAdminInitialized = !!app;

// Default export admin for legacy compatibility (though avoiding it is better)
export default admin;

