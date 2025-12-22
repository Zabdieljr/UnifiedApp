
'use server';

import { adminDb } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';

export async function followUserAction(currentUserId: string, targetUserId: string) {
    if (!currentUserId || !targetUserId) return { error: 'Invalid IDs' };
    if (currentUserId === targetUserId) return { error: 'Cannot follow yourself' };

    try {
        const batch = adminDb.batch();
        const currentUserRef = adminDb.collection('users').doc(currentUserId);
        const targetUserRef = adminDb.collection('users').doc(targetUserId);

        batch.update(currentUserRef, {
            following: FieldValue.arrayUnion(targetUserId),
            followingCount: FieldValue.increment(1)
        });

        batch.update(targetUserRef, {
            followers: FieldValue.arrayUnion(currentUserId),
            followersCount: FieldValue.increment(1)
        });

        await batch.commit();
        revalidatePath(`/profile/${targetUserId}`);
        return { success: true };
    } catch (error: any) {
        console.error('Follow error:', error);
        return { error: error.message };
    }
}

export async function unfollowUserAction(currentUserId: string, targetUserId: string) {
    if (!currentUserId || !targetUserId) return { error: 'Invalid IDs' };

    try {
        const batch = adminDb.batch();
        const currentUserRef = adminDb.collection('users').doc(currentUserId);
        const targetUserRef = adminDb.collection('users').doc(targetUserId);

        batch.update(currentUserRef, {
            following: FieldValue.arrayRemove(targetUserId),
            followingCount: FieldValue.increment(-1)
        });

        batch.update(targetUserRef, {
            followers: FieldValue.arrayRemove(currentUserId),
            followersCount: FieldValue.increment(-1)
        });

        await batch.commit();
        revalidatePath(`/profile/${targetUserId}`);
        return { success: true };
    } catch (error: any) {
        console.error('Unfollow error:', error);
        return { error: error.message };
    }
}
