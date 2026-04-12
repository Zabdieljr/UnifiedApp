'use server';

/**
 * Consent Tracking Server Actions
 *
 * Records and queries user consent for legal disclaimers.
 * Consent records are IMMUTABLE — they are never updated or deleted.
 * This creates a legally compliant audit trail.
 */

import { adminDb, adminAuth } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { headers } from 'next/headers';
import { getConsentDocId } from '@/types/disclaimer';
import type { UserConsent } from '@/types/disclaimer';

// ============================================
// Helpers
// ============================================

function serializeConsent(doc: FirebaseFirestore.DocumentSnapshot): UserConsent {
    const data = doc.data()!;
    return {
        id: doc.id,
        disclaimerId: data.disclaimerId,
        disclaimerSlug: data.disclaimerSlug,
        version: data.version,
        agreedAt: data.agreedAt?.toDate() || new Date(),
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
    };
}

// ============================================
// Server Actions
// ============================================

/**
 * Records a user's consent to a specific disclaimer version.
 *
 * Uses a deterministic document ID (`{disclaimerId}_v{version}`) to prevent
 * duplicate consent records for the same disclaimer version.
 *
 * Automatically captures IP address and User-Agent from request headers
 * for the audit trail.
 */
export async function submitConsentAction(
    idToken: string,
    disclaimerId: string,
    disclaimerSlug: string,
    version: number,
) {
    try {
        // Verify the user
        const decoded = await adminAuth.verifyIdToken(idToken);
        const userId = decoded.uid;

        // Capture audit data from request headers
        const headersList = await headers();
        const ipAddress =
            headersList.get('x-forwarded-for')?.split(',')[0]?.trim() ||
            headersList.get('x-real-ip') ||
            'unknown';
        const userAgent = headersList.get('user-agent') || 'unknown';

        // Deterministic ID prevents duplicates
        const consentDocId = getConsentDocId(disclaimerId, version);
        const consentRef = adminDb.doc(`users/${userId}/consents/${consentDocId}`);

        // Check if already consented to this exact version
        const existing = await consentRef.get();
        if (existing.exists) {
            return { success: true, alreadyConsented: true };
        }

        // Write the immutable consent record
        await consentRef.set({
            disclaimerId,
            disclaimerSlug,
            version,
            agreedAt: FieldValue.serverTimestamp(),
            ipAddress,
            userAgent,
        });

        return { success: true, alreadyConsented: false };
    } catch (error: any) {
        console.error('[submitConsentAction] Error:', error);
        return { error: error.message || 'Failed to record consent' };
    }
}

/**
 * Checks whether a user has consented to the CURRENT version of a disclaimer.
 *
 * This is the core function used by the `useDisclaimer` hook to determine
 * whether to show a consent prompt.
 */
export async function checkConsentAction(
    idToken: string,
    disclaimerSlug: string,
) {
    try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        const userId = decoded.uid;

        // First, get the active disclaimer for this slug
        const disclaimerSnapshot = await adminDb
            .collection('disclaimers')
            .where('slug', '==', disclaimerSlug)
            .where('isActive', '==', true)
            .limit(1)
            .get();

        if (disclaimerSnapshot.empty) {
            // No active disclaimer with this slug — no consent needed
            return { hasConsented: true, disclaimerNotFound: true };
        }

        const disclaimer = disclaimerSnapshot.docs[0];
        const disclaimerId = disclaimer.id;
        const currentVersion = disclaimer.data().version || 1;

        // Check if user has consented to the current version
        const consentDocId = getConsentDocId(disclaimerId, currentVersion);
        const consentRef = adminDb.doc(`users/${userId}/consents/${consentDocId}`);
        const consentDoc = await consentRef.get();

        return {
            hasConsented: consentDoc.exists,
            disclaimerId,
            currentVersion,
            publicTitle: disclaimer.data().publicTitle,
            content: disclaimer.data().content,
            isRequired: disclaimer.data().isRequired,
            displayType: disclaimer.data().displayType,
        };
    } catch (error: any) {
        console.error('[checkConsentAction] Error:', error);
        return { error: error.message || 'Failed to check consent' };
    }
}

/**
 * Fetches all consent records for a user (for their profile / consent history).
 */
export async function getUserConsentsAction(idToken: string) {
    try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        const userId = decoded.uid;

        const snapshot = await adminDb
            .collection(`users/${userId}/consents`)
            .orderBy('agreedAt', 'desc')
            .get();

        const consents: UserConsent[] = snapshot.docs.map(serializeConsent);
        return { consents };
    } catch (error: any) {
        console.error('[getUserConsentsAction] Error:', error);
        return { error: error.message || 'Failed to fetch consents' };
    }
}

/**
 * Admin: Fetches all consent records for a specific disclaimer across all users.
 * Useful for compliance auditing — "How many users agreed to v3 of TOS?"
 */
export async function getDisclaimerConsentsAction(
    idToken: string,
    disclaimerSlug: string,
    version?: number,
) {
    try {
        // Verify admin
        const decoded = await adminAuth.verifyIdToken(idToken);
        const claims = decoded as any;
        const isAdmin =
            claims.isAdmin === true ||
            claims.role === 'Admin';

        if (!isAdmin) {
            // Fallback check
            const userDoc = await adminDb.doc(`users/${decoded.uid}`).get();
            if (!userDoc.exists || userDoc.data()?.role !== 'Admin') {
                return { error: 'Unauthorized. Admin role required.' };
            }
        }

        // Use collection group query to search across all user consent sub-collections
        let query = adminDb
            .collectionGroup('consents')
            .where('disclaimerSlug', '==', disclaimerSlug);

        if (version !== undefined) {
            query = query.where('version', '==', version);
        }

        const snapshot = await query.orderBy('agreedAt', 'desc').limit(500).get();

        const consents = snapshot.docs.map(doc => {
            const data = doc.data();
            // Extract userId from the document path: users/{userId}/consents/{id}
            const pathParts = doc.ref.path.split('/');
            const userId = pathParts[1];
            return {
                ...serializeConsent(doc),
                userId,
            };
        });

        return { consents, totalCount: consents.length };
    } catch (error: any) {
        console.error('[getDisclaimerConsentsAction] Error:', error);
        return { error: error.message || 'Failed to fetch disclaimer consents' };
    }
}

/**
 * Checks consent status for multiple disclaimers at once.
 * Used on dashboard load to check ALL required disclaimers in one call.
 */
export async function checkMultipleConsentsAction(
    idToken: string,
    slugs: string[],
) {
    try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        const userId = decoded.uid;

        const results: Record<string, {
            hasConsented: boolean;
            disclaimerId?: string;
            currentVersion?: number;
            isRequired?: boolean;
        }> = {};

        // Fetch all active disclaimers for the given slugs
        const disclaimerSnapshot = await adminDb
            .collection('disclaimers')
            .where('isActive', '==', true)
            .get();

        const activeDisclaimers = disclaimerSnapshot.docs.filter(doc =>
            slugs.includes(doc.data().slug),
        );

        // Check consent for each
        for (const disclaimerDoc of activeDisclaimers) {
            const data = disclaimerDoc.data();
            const consentDocId = getConsentDocId(disclaimerDoc.id, data.version || 1);
            const consentRef = adminDb.doc(`users/${userId}/consents/${consentDocId}`);
            const consentDoc = await consentRef.get();

            results[data.slug] = {
                hasConsented: consentDoc.exists,
                disclaimerId: disclaimerDoc.id,
                currentVersion: data.version || 1,
                isRequired: data.isRequired,
            };
        }

        // Mark missing slugs as not needing consent
        for (const slug of slugs) {
            if (!results[slug]) {
                results[slug] = { hasConsented: true };
            }
        }

        return { results };
    } catch (error: any) {
        console.error('[checkMultipleConsentsAction] Error:', error);
        return { error: error.message || 'Failed to check consents' };
    }
}
