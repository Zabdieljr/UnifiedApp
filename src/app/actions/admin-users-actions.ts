'use server';

// Admin user directory data. SECURITY: this used to be fetched inside the /users server component,
// which was pre-rendered at build time: the full user list (emails included) was served to anyone
// who requested the page. It is now a permission-checked server action called from the browser.

import { adminAuth, adminDb } from '@/firebase/admin';
import { format } from 'date-fns';
import type { UserRecord } from 'firebase-admin/auth';
import type { UserData } from '@/components/users-table';
import { requirePermission } from '@/lib/security/require-auth';

async function getAllAuthUsers(nextPageToken?: string): Promise<UserRecord[]> {
    const listUsersResult = await adminAuth.listUsers(1000, nextPageToken);
    const users = listUsersResult.users;
    if (listUsersResult.pageToken) {
        const nextPageUsers = await getAllAuthUsers(listUsersResult.pageToken);
        users.push(...nextPageUsers);
    }
    return users;
}

export async function listUsersForAdminAction(idToken: string): Promise<{ users: UserData[]; error?: string }> {
    const caller = await requirePermission(idToken, 'Users', 'view');
    if ('error' in caller) return { users: [], error: caller.error };

    try {
        // 1. Firestore users (primary source)
        const usersSnapshot = await adminDb.collection('users').get();

        // 2. Auth users (enrichment). May fail without Admin permissions; don't block the UI.
        const authUsersMap = new Map<string, UserRecord>();
        try {
            const authUsers = await getAllAuthUsers();
            authUsers.forEach(u => authUsersMap.set(u.uid, u));
        } catch (authError) {
            console.error('Warning: Failed to fetch Auth users. Displaying Firestore data only.', authError);
        }

        // 3. Map to plain, serializable UserData
        const users: UserData[] = usersSnapshot.docs.map(doc => {
            const data = doc.data();
            const authUser = authUsersMap.get(doc.id);
            return {
                id: doc.id,
                uid: doc.id,
                displayName: data.displayName || data.name || authUser?.displayName || 'N/A',
                email: data.email || authUser?.email || 'N/A',
                role: data.role || 'pending',
                lastSignInTime: authUser?.metadata?.lastSignInTime
                    ? format(new Date(authUser.metadata.lastSignInTime), 'PPP')
                    : 'Unknown',
                disabled: authUser?.disabled ?? data.disabled ?? false,
                hasAuthRecord: !!authUser,
                avatarUrl: data.photoURL || authUser?.photoURL,
            };
        });

        return { users };
    } catch (error: any) {
        console.error('[listUsersForAdminAction] Error:', error);
        return { users: [], error: error.message || 'Failed to load users' };
    }
}

export interface UserProfile {
    uid: string;
    displayName: string;
    email: string;
    photoURL?: string;
    role: string;
    farmName?: string;
    farmLocation?: string;
    city?: string;
    country?: string;
    mainCrops?: string[];
    assignedAdvisorId?: string;
    assignedAdvisorName?: string;
    createdAt?: string;
    lastSignInTime?: string;
    emailVerified?: boolean;
    disabled?: boolean;
    tags?: string[];
}

export async function getUserProfileForAdminAction(idToken: string, userId: string): Promise<UserProfile | null> {
    // SECURITY: Admins and Advisors (CRM) only; this was rendered server-side with no auth check
    const caller = await requirePermission(idToken, 'CRM', 'view');
    if ('error' in caller) return null;

    try {
        // Get user from Firebase Auth
        const authUser = await adminAuth.getUser(userId);

        // Get user document from Firestore
        const userDoc = await adminDb.collection('users').doc(userId).get();
        const userData = userDoc.exists ? userDoc.data() : {};

        // Get advisor name if assigned
        let assignedAdvisorName = undefined;
        if (userData?.assignedAdvisorId) {
            const advisorDoc = await adminDb.collection('advisors').doc(userData.assignedAdvisorId).get();
            if (advisorDoc.exists) {
                assignedAdvisorName = advisorDoc.data()?.name;
            }
        }

        return {
            uid: authUser.uid,
            displayName: authUser.displayName || 'Unknown User',
            email: authUser.email || 'N/A',
            photoURL: authUser.photoURL || undefined,
            role: userData?.role || 'pending',
            farmName: userData?.farmName,
            farmLocation: userData?.farmLocation,
            city: userData?.city,
            country: userData?.country,
            mainCrops: userData?.mainCrops,
            assignedAdvisorId: userData?.assignedAdvisorId,
            assignedAdvisorName,
            createdAt: authUser.metadata.creationTime
                ? format(new Date(authUser.metadata.creationTime), 'PPP')
                : undefined,
            lastSignInTime: authUser.metadata.lastSignInTime
                ? format(new Date(authUser.metadata.lastSignInTime), 'PPP p')
                : 'Never',
            emailVerified: authUser.emailVerified,
            disabled: authUser.disabled,
            tags: userData?.tags,
        };
    } catch (error: any) {
        console.error('Error fetching user profile:', error);
        return null;
    }
}

