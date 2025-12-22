'use server';

import { adminDb } from '@/firebase/admin';
import { LiveStream } from '@/types/live';
import { LiveRoom, CreateRoomData } from '@/types/rooms';
import { FieldValue } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';

// ============================================
// Live Stream Actions
// ============================================

export async function getLiveStreamsAction(): Promise<LiveStream[]> {
    try {
        const snapshot = await adminDb
            .collection('live_streams')
            .where('status', 'in', ['live', 'scheduled'])
            .orderBy('startedAt', 'desc')
            .limit(20)
            .get();

        if (snapshot.empty) {
            return [];
        }

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                startedAt: data.startedAt?.toDate(),
                scheduledAt: data.scheduledAt?.toDate(),
                createdAt: data.createdAt?.toDate(),
                updatedAt: data.updatedAt?.toDate(),
            } as LiveStream;
        });
    } catch (error) {
        console.error('[getLiveStreamsAction] Error:', error);
        return [];
    }
}

// ============================================
// Room Actions
// ============================================

export async function getLiveRoomsAction(): Promise<LiveRoom[]> {
    try {
        const snapshot = await adminDb
            .collection('rooms')
            .where('status', 'in', ['live', 'scheduled'])
            .orderBy('createdAt', 'desc')
            .limit(20)
            .get();

        if (snapshot.empty) {
            return [];
        }

        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                startedAt: data.startedAt?.toDate(),
                scheduledFor: data.scheduledFor?.toDate(),
                createdAt: data.createdAt?.toDate(),
                // Map participants/listeners timestamps if needed, relying on UI to handle ISO string or Date object mismatch if types are loose
                // Assuming types expect Date objects
            } as any as LiveRoom;
        });
    } catch (error) {
        console.error('[getLiveRoomsAction] Error:', error);
        return [];
    }
}

export async function createRoomAction(userId: string, data: CreateRoomData): Promise<{ success: boolean; roomId?: string; error?: string }> {
    if (!userId) return { success: false, error: 'User ID required' };

    try {
        const roomRef = adminDb.collection('rooms').doc();
        const now = new Date();


        // Fetch host details
        const userDoc = await adminDb.collection('users').doc(userId).get();
        const userData = userDoc.data();
        const hostName = userData?.name || userData?.displayName || 'Hidden User';
        const hostPhotoURL = userData?.avatarUrl || userData?.photoURL || null;

        const newRoom = {
            id: roomRef.id,
            title: data.title,
            description: data.description,
            categoryId: data.categoryId,
            status: 'live',
            visibility: data.visibility,
            hostId: userId,
            hostName,
            hostPhotoURL,
            createdAt: now,
            startedAt: now,
            totalParticipants: 1,
            maxParticipants: 50,
            listeners: [],
            speakers: [],
            isRecording: data.allowRecording ?? false,
            tags: data.tags || [],
        };

        await roomRef.set(newRoom);
        revalidatePath('/rooms');
        return { success: true, roomId: roomRef.id };
    } catch (error: any) {
        console.error('[createRoomAction] Error:', error);
        return { success: false, error: error.message };
    }
}
