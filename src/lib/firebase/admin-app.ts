import app, { adminAuth, adminDb, adminStorage, adminRtdb, getAdminApp } from '@/firebase/admin';
import admin from 'firebase-admin';

// Re-export instances from the single source of truth
export { adminAuth, adminDb, adminStorage, adminRtdb };
export const adminApp = app;

// Compatibility exports
export const isFirebaseAdminInitialized = !!app;

// The namespace API (admin.firestore(), admin.auth(), admin.database(), ...) reads
// the DEFAULT app, which only exists once '@/firebase/admin' has lazily initialized it.
// On a cold start where one of these runs before any adminDb/adminAuth access, it threw
// "The default Firebase app does not exist". Initialize on first touch of an accessor.
const APP_ACCESSORS = new Set(['firestore', 'auth', 'database', 'storage', 'messaging', 'app']);

const adminNamespace: typeof admin = new Proxy(admin, {
    get(target, prop, receiver) {
        if (typeof prop === 'string' && APP_ACCESSORS.has(prop)) {
            try {
                getAdminApp();
            } catch {
                // Leave the original error to surface from the actual call.
            }
        }
        return Reflect.get(target, prop, receiver);
    },
});

// Default export admin for legacy compatibility (though avoiding it is better)
export default adminNamespace;
