'use server';

// ============================================
// Live Rooms — Poll Actions
// Polls live at: rooms/{roomId}/polls/{pollId}
// Clients read them in real time via onSnapshot; these actions handle writes.
// ============================================

import { adminDb } from '@/firebase/admin';
import {
    RoomPoll,
    POLL_MIN_OPTIONS,
    POLL_MAX_OPTIONS,
    POLL_MAX_QUESTION_LENGTH,
    POLL_MAX_OPTION_LENGTH,
} from '@/types/rooms';
import { applyPollVote } from '@/lib/rooms/poll-utils';
import { requireUser } from '@/lib/security/require-auth';

/** Host or assigned moderator (coHost) may manage polls. */
function isAuthorizedModerator(roomData: FirebaseFirestore.DocumentData, callerId: string): boolean {
    return roomData.hostId === callerId || (roomData.coHosts ?? []).includes(callerId);
}

/** Anyone currently in the room (speaker or listener) may vote. */
function isRoomMember(roomData: FirebaseFirestore.DocumentData, userId: string): boolean {
    const inSpeakers = (roomData.speakers ?? []).some((s: any) => s.userId === userId);
    const inListeners = (roomData.listeners ?? []).some((l: any) => l.userId === userId);
    return inSpeakers || inListeners;
}

export async function createPollAction(
    roomId: string,
    idToken: string,
    question: string,
    optionTexts: string[],
): Promise<{ success: boolean; pollId?: string; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !userId) return { success: false, error: 'Room ID and User ID required' };

    const cleanQuestion = (question ?? '').trim();
    if (!cleanQuestion) return { success: false, error: 'Poll question is required' };
    if (cleanQuestion.length > POLL_MAX_QUESTION_LENGTH) {
        return { success: false, error: `Question must be ${POLL_MAX_QUESTION_LENGTH} characters or fewer` };
    }

    const cleanOptions = (optionTexts ?? [])
        .map(o => (o ?? '').trim())
        .filter(Boolean)
        .slice(0, POLL_MAX_OPTIONS);

    if (cleanOptions.length < POLL_MIN_OPTIONS) {
        return { success: false, error: `Provide at least ${POLL_MIN_OPTIONS} options` };
    }
    if (cleanOptions.some(o => o.length > POLL_MAX_OPTION_LENGTH)) {
        return { success: false, error: `Options must be ${POLL_MAX_OPTION_LENGTH} characters or fewer` };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        const roomData = roomDoc.data()!;
        if (!isAuthorizedModerator(roomData, userId)) {
            return { success: false, error: 'Only the host or a moderator can create polls' };
        }

        const createdByName =
            roomData.speakers?.find((s: any) => s.userId === userId)?.displayName ||
            roomData.hostName ||
            'Host';

        const pollRef = roomRef.collection('polls').doc();
        const poll: Omit<RoomPoll, 'id'> = {
            question: cleanQuestion,
            options: cleanOptions.map((text, i) => ({ id: `opt_${i}`, text, votes: 0 })),
            createdBy: userId,
            createdByName,
            createdAt: new Date(),
            status: 'open',
            totalVotes: 0,
            voters: {},
        };

        await pollRef.set({ id: pollRef.id, ...poll });
        return { success: true, pollId: pollRef.id };
    } catch (error: any) {
        console.error('[createPollAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function voteInPollAction(
    roomId: string,
    pollId: string,
    idToken: string,
    optionId: string,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !pollId || !userId || !optionId) {
        return { success: false, error: 'Room ID, Poll ID, User ID, and option required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const pollRef = roomRef.collection('polls').doc(pollId);

        const result = await adminDb.runTransaction(async (tx) => {
            const [roomSnap, pollSnap] = await Promise.all([tx.get(roomRef), tx.get(pollRef)]);
            if (!roomSnap.exists) return { success: false, error: 'Room not found' };
            if (!pollSnap.exists) return { success: false, error: 'Poll not found' };

            const roomData = roomSnap.data()!;
            if (!isRoomMember(roomData, userId)) {
                return { success: false, error: 'You must be in the room to vote' };
            }

            const poll = pollSnap.data() as RoomPoll;
            const outcome = applyPollVote(
                { status: poll.status, options: poll.options || [], voters: poll.voters },
                userId,
                optionId,
            );

            if (!outcome.ok) return { success: false, error: outcome.error };
            if (outcome.noop) return { success: true }; // same choice re-submitted

            tx.update(pollRef, {
                options: outcome.options,
                voters: outcome.voters,
                totalVotes: outcome.totalVotes,
            });
            return { success: true };
        });

        return result;
    } catch (error: any) {
        console.error('[voteInPollAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function closePollAction(
    roomId: string,
    pollId: string,
    idToken: string,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !pollId || !userId) {
        return { success: false, error: 'Room ID, Poll ID, and User ID required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        if (!isAuthorizedModerator(roomDoc.data()!, userId)) {
            return { success: false, error: 'Only the host or a moderator can close polls' };
        }

        await roomRef.collection('polls').doc(pollId).update({ status: 'closed' });
        return { success: true };
    } catch (error: any) {
        console.error('[closePollAction] Error:', error);
        return { success: false, error: error.message };
    }
}

export async function deletePollAction(
    roomId: string,
    pollId: string,
    idToken: string,
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    if (!roomId || !pollId || !userId) {
        return { success: false, error: 'Room ID, Poll ID, and User ID required' };
    }

    try {
        const roomRef = adminDb.collection('rooms').doc(roomId);
        const roomDoc = await roomRef.get();
        if (!roomDoc.exists) return { success: false, error: 'Room not found' };

        if (!isAuthorizedModerator(roomDoc.data()!, userId)) {
            return { success: false, error: 'Only the host or a moderator can delete polls' };
        }

        await roomRef.collection('polls').doc(pollId).delete();
        return { success: true };
    } catch (error: any) {
        console.error('[deletePollAction] Error:', error);
        return { success: false, error: error.message };
    }
}
