
'use server';

import { adminDb } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/security/require-auth';
import { createNotificationAction } from '@/lib/notifications/create-notification';

export async function followUserAction(idToken: string, targetUserId: string) {
    // SECURITY: the follower is the verified caller, never a client-sent id
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const currentUserId = caller.uid;
    if (!targetUserId) return { error: 'Invalid IDs' };
    if (currentUserId === targetUserId) return { error: 'Cannot follow yourself' };

    try {
        const currentUserRef = adminDb.collection('users').doc(currentUserId);
        const targetUserRef = adminDb.collection('users').doc(targetUserId);

        // Idempotent: following twice must not inflate the counters
        const currentSnap = await currentUserRef.get();
        const alreadyFollowing = (currentSnap.data()?.following ?? []).includes(targetUserId);
        if (alreadyFollowing) return { success: true };

        const batch = adminDb.batch();
        batch.update(currentUserRef, {
            following: FieldValue.arrayUnion(targetUserId),
            followingCount: FieldValue.increment(1)
        });

        batch.update(targetUserRef, {
            followers: FieldValue.arrayUnion(currentUserId),
            followersCount: FieldValue.increment(1)
        });

        await batch.commit();

        // Follow notification is sent here (server-side) with the verified follower as actor
        const follower = currentSnap.data() ?? {};
        const name = follower.displayName || 'Someone';
        createNotificationAction({
            userId: targetUserId,
            type: 'follow',
            title: 'New Follower!',
            message: `${name} started following you.`,
            actorId: currentUserId,
            actorName: follower.displayName || undefined,
            actorPhotoURL: follower.photoURL || undefined,
            actionUrl: `/profile/${currentUserId}`,
        }).catch(console.error);

        revalidatePath(`/profile/${targetUserId}`);
        return { success: true };
    } catch (error: any) {
        console.error('Follow error:', error);
        return { error: error.message };
    }
}

export async function unfollowUserAction(idToken: string, targetUserId: string) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { error: caller.error };
    const currentUserId = caller.uid;
    if (!targetUserId) return { error: 'Invalid IDs' };

    try {
        const currentUserRef = adminDb.collection('users').doc(currentUserId);
        const targetUserRef = adminDb.collection('users').doc(targetUserId);

        // Idempotent: unfollowing someone you don't follow must not decrement counters
        const currentSnap = await currentUserRef.get();
        const isFollowing = (currentSnap.data()?.following ?? []).includes(targetUserId);
        if (!isFollowing) return { success: true };

        const batch = adminDb.batch();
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
