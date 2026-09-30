'use server';

import admin, { adminDb, adminStorage, isFirebaseAdminInitialized } from '@/lib/firebase/admin-app';
import {
    LibraryDocument,
    LibraryCategory,
    AccessType,
    HeroStyle,
    HeroEffect,
    CardEffect,
    GradientPreset
} from '@/types/library';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';
import { getStorage } from 'firebase-admin/storage';
import { parseStorageDownloadUrl } from '@/lib/storage/download-url';

const COLLECTION_NAME = 'library_documents';

/**
 * Serialize Firestore document for client components
 * Converts Firestore Timestamps to ISO strings
 */
function serializeDocument(doc: FirebaseFirestore.DocumentSnapshot): any {
    const data = doc.data();
    if (!data) return null;

    // SECURITY: never send the file's download URL in listings (paid PDFs would be free).
    // Readers get a short-lived link from getLibraryDocumentFileUrl after an access check.
    const { url, ...rest } = data;
    return {
        id: doc.id,
        ...rest,
        hasFile: Boolean(url),
        createdAt: data.createdAt?.toDate?.()?.toISOString() || null,
        updatedAt: data.updatedAt?.toDate?.()?.toISOString() || null,
    };
}

// ============================================
// READ Operations
// ============================================

/**
 * Get all library documents
 */
export async function getLibraryDocuments(category?: string): Promise<any[]> {
    if (!isFirebaseAdminInitialized) {
        console.error('[LibraryActions] Firebase Admin not initialized');
        return [];
    }

    try {
        let query: FirebaseFirestore.Query = adminDb.collection(COLLECTION_NAME)
            .orderBy('createdAt', 'desc');

        if (category && category !== 'all') {
            query = adminDb.collection(COLLECTION_NAME)
                .where('category', '==', category)
                .orderBy('createdAt', 'desc');
        }

        const snapshot = await query.get();
        // Hidden documents stay in the database but are never listed
        return snapshot.docs.filter(doc => doc.get('hidden') !== true).map(doc => serializeDocument(doc)).filter(Boolean);
    } catch (error) {
        console.error('[LibraryService] Error fetching documents:', error);
        throw error;
    }
}

/**
 * Get a single document by ID
 */
export async function getLibraryDocument(id: string): Promise<any | null> {
    if (!isFirebaseAdminInitialized) {
        console.error('[LibraryActions] Firebase Admin not initialized');
        return null;
    }

    try {
        const docRef = adminDb.collection(COLLECTION_NAME).doc(id);
        const docSnap = await docRef.get();

        if (!docSnap.exists) {
            return null;
        }

        // Increment view count
        await docRef.update({
            viewCount: admin.firestore.FieldValue.increment(1)
        });

        return serializeDocument(docSnap);
    } catch (error) {
        console.error('[LibraryService] Error fetching document:', error);
        throw error;
    }
}

// ============================================
// CREATE Operations
// ============================================

/** Full document creation data */
export interface CreateDocumentData {
    // Required
    title: string;
    url: string;

    // Content
    description?: string;
    longDescription?: string;
    tagline?: string;
    language?: string;
    category?: LibraryCategory | string;
    highlights?: string[];
    author?: string;
    pageCount?: number;
    readingTime?: number;
    fileSize?: number;

    // Visual Customization
    thumbnailUrl?: string;
    heroImageUrl?: string;
    heroVideoUrl?: string;
    heroStyle?: HeroStyle;
    gradientPreset?: GradientPreset;
    customGradient?: { from: string; via?: string; to: string };
    heroEffect?: HeroEffect;
    cardEffect?: CardEffect;

    // Access & Pricing
    accessType?: AccessType;
    price?: number;
    currency?: string;
    requiredSubscription?: string;
    allowedRoles?: string[];
    showTeaser?: boolean;
}

/**
 * Create a new library document
 */
export async function createLibraryDocument(
    idToken: string,
    metadata: CreateDocumentData
): Promise<{ id: string } | { error: string }> {
    const caller = await requirePermission(idToken, 'Library', 'edit');
    if ('error' in caller) return { error: caller.error };
    const userId = caller.uid;
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase Admin not initialized' };
    }

    try {
        const docData = {
            // Required
            title: metadata.title,
            url: metadata.url,

            // Content
            description: metadata.description || '',
            longDescription: metadata.longDescription || '',
            tagline: metadata.tagline || '',
            language: metadata.language || 'English',
            category: metadata.category || 'Other',
            highlights: metadata.highlights || [],
            author: metadata.author || '',
            pageCount: metadata.pageCount || 0,
            readingTime: metadata.readingTime || 0,
            fileSize: metadata.fileSize || 0,

            // Visual Customization
            thumbnailUrl: metadata.thumbnailUrl || '',
            heroImageUrl: metadata.heroImageUrl || '',
            heroVideoUrl: metadata.heroVideoUrl || '',
            heroStyle: metadata.heroStyle || 'gradient',
            gradientPreset: metadata.gradientPreset || 'ocean',
            customGradient: metadata.customGradient || null,
            heroEffect: metadata.heroEffect || 'none',
            cardEffect: metadata.cardEffect || 'none',

            // Access & Pricing
            accessType: metadata.accessType || 'free',
            price: metadata.price || 0,
            currency: metadata.currency || 'USD',
            requiredSubscription: metadata.requiredSubscription || '',
            allowedRoles: metadata.allowedRoles || [],
            showTeaser: metadata.showTeaser ?? true,

            // Metadata
            viewCount: 0,
            createdBy: userId,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        };

        const docRef = await adminDb.collection(COLLECTION_NAME).add(docData);

        return { id: docRef.id };
    } catch (error: any) {
        console.error('[LibraryService] Error creating document:', error);
        return { error: error.message };
    }
}

// ============================================
// UPDATE Operations
// ============================================

/** Update document data (all fields except id and timestamps) */
export type UpdateDocumentData = Partial<Omit<CreateDocumentData, 'url'>>;

/**
 * Update document metadata
 */
export async function updateLibraryDocument(
    idToken: string,
    id: string,
    updates: UpdateDocumentData
): Promise<{ success: boolean } | { error: string }> {
    const caller = await requirePermission(idToken, 'Library', 'edit');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase Admin not initialized' };
    }

    try {
        // Remove undefined values
        const cleanUpdates = Object.fromEntries(
            Object.entries(updates).filter(([_, v]) => v !== undefined)
        );

        await adminDb.collection(COLLECTION_NAME).doc(id).update({
            ...cleanUpdates,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        return { success: true };
    } catch (error: any) {
        console.error('[LibraryService] Error updating document:', error);
        return { error: error.message };
    }
}

// ============================================
// DELETE Operations
// ============================================

/**
 * Delete a document
 */
export async function deleteLibraryDocument(idToken: string, id: string): Promise<{ success: boolean } | { error: string }> {
    const caller = await requirePermission(idToken, 'Library', 'delete');
    if ('error' in caller) return { error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { error: 'Firebase Admin not initialized' };
    }

    try {
        await adminDb.collection(COLLECTION_NAME).doc(id).delete();
        return { success: true };
    } catch (error: any) {
        console.error('[LibraryService] Error deleting document:', error);
        return { error: error.message };
    }
}

// ============================================
// ACCESS Control & Purchases
// ============================================

const PURCHASES_COLLECTION = 'library_purchases';

/**
 * Check if a user has purchased a document
 */
async function hasUserPurchased(userId: string, documentId: string): Promise<boolean> {
    try {
        const purchaseQuery = await adminDb
            .collection(PURCHASES_COLLECTION)
            .where('userId', '==', userId)
            .where('documentId', '==', documentId)
            .limit(1)
            .get();

        return !purchaseQuery.empty;
    } catch (error) {
        console.error('[LibraryService] Error checking purchase:', error);
        return false;
    }
}

/**
 * Get user's subscription tier
 */
async function getUserSubscriptionTier(userId: string): Promise<string | null> {
    try {
        const subscriptionQuery = await adminDb
            .collection('subscriptions')
            .where('userId', '==', userId)
            .where('status', '==', 'active')
            .limit(1)
            .get();

        if (subscriptionQuery.empty) return null;

        return subscriptionQuery.docs[0].data().tierId || null;
    } catch (error) {
        console.error('[LibraryService] Error checking subscription:', error);
        return null;
    }
}

/**
 * Check if a user has access to a document
 * Checks: free access, role-based, purchases, and subscriptions
 */
export async function checkDocumentAccess(
    idToken: string,
    documentId: string
): Promise<{ hasAccess: boolean; reason?: string; purchaseRequired?: boolean; price?: number }> {
    // SECURITY: user and role come from the verified token, never from the client
    const caller = await requireUser(idToken);
    if ('error' in caller) return { hasAccess: false, reason: caller.error };
    const userId = caller.uid;
    const userRole = caller.role;
    if (!isFirebaseAdminInitialized) {
        return { hasAccess: false, reason: 'Server not initialized' };
    }

    try {
        const doc = await adminDb.collection(COLLECTION_NAME).doc(documentId).get();
        if (!doc.exists) {
            return { hasAccess: false, reason: 'Document not found' };
        }

        const data = doc.data()!;
        const accessType = data.accessType || 'free';

        // Free documents are accessible to all authenticated users
        if (accessType === 'free') {
            return { hasAccess: true };
        }

        // Role-based access - check if user's role is allowed
        if (accessType === 'role') {
            const allowedRoles = data.allowedRoles || [];
            if (allowedRoles.length === 0) {
                return { hasAccess: true }; // Empty = all authenticated
            }
            if (userRole && allowedRoles.includes(userRole)) {
                return { hasAccess: true };
            }
            return { hasAccess: false, reason: 'This content is for specific members only' };
        }

        // Paid access - check if user has purchased
        if (accessType === 'paid') {
            const hasPurchased = await hasUserPurchased(userId, documentId);
            if (hasPurchased) {
                return { hasAccess: true };
            }
            return {
                hasAccess: false,
                reason: 'Purchase required',
                purchaseRequired: true,
                price: data.price || 0
            };
        }

        // Subscription access - check user's subscription tier
        if (accessType === 'subscription') {
            const requiredTier = data.requiredSubscription || 'sprout';
            const userTier = await getUserSubscriptionTier(userId);

            if (!userTier) {
                return { hasAccess: false, reason: 'Active subscription required' };
            }

            // Tier hierarchy: seed < sprout < bloom < harvest
            const tierOrder = ['seed', 'sprout', 'bloom', 'harvest'];
            const userTierIndex = tierOrder.indexOf(userTier);
            const requiredTierIndex = tierOrder.indexOf(requiredTier);

            if (userTierIndex >= requiredTierIndex) {
                return { hasAccess: true };
            }

            return {
                hasAccess: false,
                reason: `Requires ${requiredTier.charAt(0).toUpperCase() + requiredTier.slice(1)} subscription or higher`
            };
        }

        // External purchase — granted via Magic Drop airdrop
        if (accessType === 'external') {
            const entitlement = await adminDb.doc(`users/${userId}/purchases/${documentId}`).get();
            if (entitlement.exists) {
                return { hasAccess: true };
            }
            return { hasAccess: false, reason: 'Available to external buyers only' };
        }

        return { hasAccess: false, reason: 'Unknown access type' };
    } catch (error: any) {
        console.error('[LibraryService] Error checking access:', error);
        return { hasAccess: false, reason: error.message };
    }
}

/**
 * Get a link to read a document's file. Access is checked first (free, role, purchase,
 * subscription or granted), then a 15-minute signed URL is returned, so a shared link expires.
 */
export async function getLibraryDocumentFileUrl(
    idToken: string,
    documentId: string
): Promise<{ url: string } | { error: string }> {
    const access = await checkDocumentAccess(idToken, documentId);
    if (!access.hasAccess) return { error: access.reason || 'Access denied' };

    try {
        const doc = await adminDb.collection(COLLECTION_NAME).doc(documentId).get();
        const storedUrl = doc.data()?.url as string | undefined;
        if (!storedUrl) return { error: 'This document has no file' };

        const location = parseStorageDownloadUrl(storedUrl);
        if (location) {
            try {
                const [signedUrl] = await getStorage().bucket(location.bucket).file(location.path).getSignedUrl({
                    action: 'read',
                    expires: Date.now() + 15 * 60 * 1000,
                });
                return { url: signedUrl };
            } catch (error) {
                // e.g. local ADC can't sign; the caller is entitled, so fall back to the stored URL
                console.error('[getLibraryDocumentFileUrl] Signing failed, using stored URL:', error);
            }
        }
        return { url: storedUrl };
    } catch (error) {
        console.error('[getLibraryDocumentFileUrl] Error:', error);
        return { error: 'Failed to open document' };
    }
}

/**
 * Record a document purchase
 */
export async function recordDocumentPurchase(
    idToken: string,
    documentId: string,
    userId: string,
    paymentDetails: {
        amount: number;
        currency: string;
        paymentId: string;
        paymentMethod: string;
    }
): Promise<{ success: boolean; purchaseId?: string; error?: string }> {
    // Manual grant only (Admin). Real purchases must be verified with the payment gateway.
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    if (!isFirebaseAdminInitialized) {
        return { success: false, error: 'Server not initialized' };
    }

    try {
        // Check if already purchased
        const existingPurchase = await hasUserPurchased(userId, documentId);
        if (existingPurchase) {
            return { success: false, error: 'Document already purchased' };
        }

        // Get document details
        const doc = await adminDb.collection(COLLECTION_NAME).doc(documentId).get();
        if (!doc.exists) {
            return { success: false, error: 'Document not found' };
        }

        const docData = doc.data()!;

        // Record the purchase
        const purchaseRef = await adminDb.collection(PURCHASES_COLLECTION).add({
            userId,
            documentId,
            documentTitle: docData.title,
            amount: paymentDetails.amount,
            currency: paymentDetails.currency,
            paymentId: paymentDetails.paymentId,
            paymentMethod: paymentDetails.paymentMethod,
            purchasedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        return { success: true, purchaseId: purchaseRef.id };
    } catch (error: any) {
        console.error('[LibraryService] Error recording purchase:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Get user's purchased documents
 */
export async function getUserPurchases(idToken: string): Promise<any[]> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return [];
    const userId = caller.uid;
    if (!isFirebaseAdminInitialized) {
        return [];
    }

    try {
        const purchasesSnapshot = await adminDb
            .collection(PURCHASES_COLLECTION)
            .where('userId', '==', userId)
            .orderBy('purchasedAt', 'desc')
            .get();

        return purchasesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            purchasedAt: doc.data().purchasedAt?.toDate?.()?.toISOString() || null,
        }));
    } catch (error) {
        console.error('[LibraryService] Error fetching purchases:', error);
        return [];
    }
}

