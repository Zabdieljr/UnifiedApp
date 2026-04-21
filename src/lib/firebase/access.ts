'use server';

import { adminAuth, adminDb, isFirebaseAdminInitialized } from '@/lib/firebase/admin-app';

async function verifyAdmin(idToken: string): Promise<boolean> {
    try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        const claims = decoded as any;
        if (claims.isAdmin === true || claims.role === 'Admin') return true;
        const userDoc = await adminDb.doc(`users/${decoded.uid}`).get();
        return userDoc.exists && userDoc.data()?.role === 'Admin';
    } catch {
        return false;
    }
}

export type FoundUser = { uid: string; email: string; displayName: string };

/**
 * Given a list of emails, returns which ones have existing app accounts
 * and which ones don't. Chunks by 100 to stay within Firebase Auth limits.
 */
export async function lookupEmailsAction(
    idToken: string,
    emails: string[]
): Promise<{ found: FoundUser[]; notFound: string[] } | { error: string }> {
    if (!isFirebaseAdminInitialized) return { error: 'Firebase not initialized' };
    if (!(await verifyAdmin(idToken))) return { error: 'Unauthorized' };

    const found: FoundUser[] = [];
    const notFound: string[] = [];
    const CHUNK = 100;

    for (let i = 0; i < emails.length; i += CHUNK) {
        const chunk = emails.slice(i, i + CHUNK);
        const result = await adminAuth.getUsers(chunk.map(email => ({ email })));

        const foundEmails = new Set(result.users.map(u => u.email?.toLowerCase()));
        for (const user of result.users) {
            found.push({
                uid: user.uid,
                email: user.email || '',
                displayName: user.displayName || user.email || user.uid,
            });
        }
        for (const email of chunk) {
            if (!foundEmails.has(email.toLowerCase())) notFound.push(email);
        }
    }

    return { found, notFound };
}

/**
 * Writes purchase entitlements to users/{uid}/purchases/{documentId}.
 * Chunks by 500 to stay within Firestore batch limits.
 */
export async function airdropAccessAction(
    idToken: string,
    documentId: string,
    documentTitle: string,
    uids: string[]
): Promise<{ granted: number } | { error: string }> {
    if (!isFirebaseAdminInitialized) return { error: 'Firebase not initialized' };
    if (!(await verifyAdmin(idToken))) return { error: 'Unauthorized' };

    const CHUNK = 500;
    let granted = 0;
    const now = new Date().toISOString();

    for (let i = 0; i < uids.length; i += CHUNK) {
        const chunk = uids.slice(i, i + CHUNK);
        const batch = adminDb.batch();
        for (const uid of chunk) {
            const ref = adminDb.doc(`users/${uid}/purchases/${documentId}`);
            batch.set(ref, { documentId, documentTitle, grantedAt: now, grantedBy: 'airdrop' }, { merge: true });
        }
        await batch.commit();
        granted += chunk.length;
    }

    return { granted };
}
