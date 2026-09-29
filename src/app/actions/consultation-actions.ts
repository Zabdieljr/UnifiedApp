'use server';

import { adminDb, adminAuth } from '@/firebase/admin';
import { revalidatePath } from 'next/cache';
import { Consultation, ConsultantProfile, BookingRequest, Booking } from '@/types/video-consultation';
import { FieldValue, Transaction, Timestamp } from 'firebase-admin/firestore';
import { createNotificationAction } from '@/lib/notifications/create-notification';
import { addMinutes } from 'date-fns';
import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';

/**
 * SECURITY: verify the caller and that they are a participant of the consultation
 * (client or consultant) or an Admin. Returns the caller and the consultation data.
 */
async function requireParticipant(
    idToken: string,
    consultationId: string,
): Promise<{ uid: string; role: string; data: FirebaseFirestore.DocumentData } | { error: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return caller;
    if (!consultationId) return { error: 'Consultation ID required' };
    const snap = await adminDb.collection('consultations').doc(consultationId).get();
    if (!snap.exists) return { error: 'Consultation not found' };
    const data = snap.data()!;
    if (data.clientId !== caller.uid && data.consultantId !== caller.uid && caller.role !== 'Admin') {
        return { error: 'Permission denied.' };
    }
    return { ...caller, data };
}


export async function getExpertsAction(): Promise<{ experts: ConsultantProfile[], error?: string }> {
    try {
        // Query for both 'expert' and 'Advisor' roles
        // Firestore 'in' query supports up to 10 values
        const snapshot = await adminDb.collection('users')
            .where('role', 'in', ['expert', 'Advisor'])
            .get();

        if (snapshot.empty) {
            console.log('[getExpertsAction] No experts found.');
            return { experts: [] };
        }

        const experts = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                userId: doc.id,
                displayName: data.displayName || data.name || 'Unknown Expert',
                title: data.expertProfile?.title || 'Consultant',
                specialty: data.expertProfile?.specialties || [],
                bio: data.expertProfile?.bio || '',
                rating: data.expertProfile?.rating || 5.0,
                totalConsultations: data.expertProfile?.totalConsultations || 0,
                hourlyRate: data.expertProfile?.hourlyRate || 100,
                availability: data.expertProfile?.availability || [],
                badges: data.expertProfile?.badges || [],
                responseTime: data.expertProfile?.responseTime || '24 hours',
                photoURL: data.photoURL || null
            } as ConsultantProfile;
        });

        return { experts };
    } catch (error: any) {
        console.error('Error fetching experts:', error);
        return { experts: [], error: error.message };
    }
}

export async function getUserCreditsAction(idToken: string): Promise<{ credits: number, error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { credits: 0, error: caller.error };
    const userId = caller.uid;
    try {
        const userDoc = await adminDb.collection('users').doc(userId).get();
        if (!userDoc.exists) {
            return { credits: 0 };
        }
        const credits = userDoc.data()?.credits || 0;
        return { credits };
    } catch (error: any) {
        console.error('Error fetching user credits:', error);
        return { credits: 0, error: error.message };
    }
}

export async function getUserConsultationsAction(idToken: string): Promise<{ consultations: Consultation[], error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { consultations: [], error: caller.error };
    const userId = caller.uid;
    console.log('[getUserConsultationsAction] Fetching for userId:', userId);
    try {
        // Fetch consultations where user is the client
        const clientSnapshot = await adminDb.collection('consultations')
            .where('clientId', '==', userId)
            .get();

        // Fetch consultations where user is the consultant/host
        const consultantSnapshot = await adminDb.collection('consultations')
            .where('consultantId', '==', userId)
            .get();

        console.log('[getUserConsultationsAction] Found', clientSnapshot.docs.length, 'as client,', consultantSnapshot.docs.length, 'as consultant');

        // Combine and dedupe
        const allDocs = new Map<string, FirebaseFirestore.QueryDocumentSnapshot>();
        clientSnapshot.docs.forEach(doc => allDocs.set(doc.id, doc));
        consultantSnapshot.docs.forEach(doc => allDocs.set(doc.id, doc));

        const consultations = Array.from(allDocs.values()).map((doc: FirebaseFirestore.QueryDocumentSnapshot) => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                // Core dates
                scheduledAt: data.scheduledAt?.toDate?.() || new Date(),
                createdAt: data.createdAt?.toDate?.() || new Date(),
                updatedAt: data.updatedAt?.toDate?.() || null,
                startedAt: data.startedAt?.toDate?.() || null,
                endedAt: data.endedAt?.toDate?.() || null,
                // Session tracking dates
                actualStartTime: data.actualStartTime?.toDate?.() || null,
                actualEndTime: data.actualEndTime?.toDate?.() || null,
                // Ratings
                clientRatedAt: data.clientRatedAt?.toDate?.() || null,
                hostRatedAt: data.hostRatedAt?.toDate?.() || null,
            };
        }) as Consultation[];

        // Sort by scheduledAt descending
        consultations.sort((a, b) => b.scheduledAt.getTime() - a.scheduledAt.getTime());

        return { consultations };
    } catch (error: any) {
        console.error('Error fetching consultations:', error);
        return { consultations: [], error: error.message };
    }
}

export async function getConsultationByIdAction(idToken: string, consultationId: string): Promise<{ consultation?: Consultation, error?: string }> {
    const caller = await requireParticipant(idToken, consultationId);
    if ('error' in caller) return { error: caller.error };
    try {
        console.log(`[getConsultationById] Looking up: ${consultationId}`);
        const doc = await adminDb.collection('consultations').doc(consultationId).get();

        if (!doc.exists) {
            console.log(`[getConsultationById] NOT FOUND: ${consultationId}`);
            return { error: 'Consultation not found' };
        }

        console.log(`[getConsultationById] FOUND: ${consultationId}, status: ${doc.data()?.status}`);

        const consultation = {
            id: doc.id,
            ...doc.data(),
            scheduledAt: doc.data()?.scheduledAt?.toDate?.() || new Date(),
            createdAt: doc.data()?.createdAt?.toDate?.() || new Date(),
            updatedAt: doc.data()?.updatedAt?.toDate?.(),
            startedAt: doc.data()?.startedAt?.toDate?.(),
            endedAt: doc.data()?.endedAt?.toDate?.(),
        } as Consultation;

        return { consultation };
    } catch (error: any) {
        console.error('[getConsultationById] Error:', error);
        return { error: error.message };
    }
}

export async function promoteToExpertAction(
    idToken: string,
    userId: string,
    profile: Partial<ConsultantProfile>
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        const userRef = adminDb.collection('users').doc(userId);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return { success: false, error: 'User not found' };
        }

        await userRef.update({
            role: 'Advisor', // Ensure they have the correct role
            expertProfile: {
                title: profile.title || 'Consultant',
                specialties: profile.specialty || [],
                bio: profile.bio || '',
                hourlyRate: profile.hourlyRate || 100,
                rating: 5.0, // Default start rating
                totalConsultations: 0,
                badges: ['verified'],
                availability: profile.availability || [
                    { dayOfWeek: 1, startTime: '09:00', endTime: '17:00', isAvailable: true },
                    { dayOfWeek: 2, startTime: '09:00', endTime: '17:00', isAvailable: true },
                    { dayOfWeek: 3, startTime: '09:00', endTime: '17:00', isAvailable: true },
                    { dayOfWeek: 4, startTime: '09:00', endTime: '17:00', isAvailable: true },
                    { dayOfWeek: 5, startTime: '09:00', endTime: '17:00', isAvailable: true },
                ]
            },
            updatedAt: new Date()
        });

        revalidatePath('/video-consultations');
        revalidatePath('/users');

        return { success: true };
    } catch (error: any) {
        console.error('Error promoting user:', error);
        return { success: false, error: error.message };
    }
}

export async function bookConsultationAction(idToken: string, data: BookingRequest & { userName: string }): Promise<{ success: boolean, consultationId?: string, error?: string }> {
    // SECURITY: the client is the verified caller, never a client-sent id
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const { userName, consultantId, scheduledAt, duration, topic, description, timezone, paymentMethod = 'credits', paymentDetails } = data;

        // SECURITY: only real payment paths; any other value used to skip payment entirely.
        // Duration drives the price, so it must be a sane positive number (0 used to cost 0).
        if (paymentMethod !== 'credits' && paymentMethod !== 'card') {
            return { success: false, error: 'Invalid payment method' };
        }
        if (!Number.isFinite(duration) || duration < 15 || duration > 240) {
            return { success: false, error: 'Invalid session duration' };
        }

        // 1. Fetch Expert Data from Firestore (Real Data)
        const expertDoc = await adminDb.collection('users').doc(consultantId).get();

        if (!expertDoc.exists) {
            return { success: false, error: 'Expert not found' };
        }

        const expertData = expertDoc.data();
        if (!expertData?.expertProfile) {
            return { success: false, error: 'User is not configured as an expert' };
        }

        const expertProfile = expertData.expertProfile;

        // Calculate Cost
        // Rate is per hour, duration is in minutes
        const rate = expertProfile.hourlyRate || 0;
        const creditCost = Math.ceil((rate / 60) * duration);

        // 1 credit = $0.10 cents => creditCost * 10 cents
        const dollarCostCents = creditCost * 10;

        let paymentReference = '';

        // If paying with card, process payment first
        if (paymentMethod === 'card') {
            if (!paymentDetails?.paymentMethodId) {
                return { success: false, error: 'Missing payment information' };
            }

            try {
                // Dynamic imports to avoid potential circular dependencies
                const { getGatewayHandler } = await import('@/lib/payments/gateway-router');
                const { getPaymentConfigAction } = await import('@/app/actions/subscription-actions');

                const config = await getPaymentConfigAction();
                const gateway = await getGatewayHandler(config.activeGateway);

                const chargeResult = await gateway.chargeOneTime({
                    amount: dollarCostCents,
                    currency: 'USD',
                    description: `Consultation: ${topic} (${duration} min)`,
                    customerId: userId,
                    paymentToken: paymentDetails.paymentMethodId,
                    metadata: {
                        userId,
                        consultantId,
                        consultationType: 'one-on-one',
                        duration
                    }
                });

                if (!chargeResult.success) {
                    return { success: false, error: chargeResult.error || 'Payment failed' };
                }

                paymentReference = chargeResult.transactionId || '';

            } catch (err: any) {
                console.error('Payment processing error:', err);
                return { success: false, error: 'Payment processing failed: ' + err.message };
            }
        }

        // Run as transaction to ensure atomic credit deduction (if credits) and creation
        const transactionResult = await adminDb.runTransaction(async (t: Transaction) => {
            const userRef = adminDb.collection('users').doc(userId);
            // Create Consultation Record
            const consultationRef = adminDb.collection('consultations').doc();
            const bookingRef = adminDb.collection('bookings').doc(); // New booking lock record
            const scheduledDate = new Date(scheduledAt);
            const endDate = addMinutes(scheduledDate, duration);

            // 1. Availability Check (Locking)
            // Check if a booking already exists for this consultant overlapping this time
            // Note: For strict slot systems, we can check exact start time. 
            // For flexible systems, we'd check overlaps.
            // Let's do exact start time check for simplicity/efficiency in this transaction
            // (Assuming slots are standardized)
            const existingBookingQuery = adminDb.collection('bookings')
                .where('consultantId', '==', consultantId)
                .where('scheduledAt', '==', scheduledDate)
                .where('status', 'in', ['scheduled', 'waiting', 'in-progress']);

            const existingBookingDocs = await t.get(existingBookingQuery);

            if (!existingBookingDocs.empty) {
                throw new Error('This time slot has just been booked by someone else. Please verify availability and try again.');
            }

            // Handle Credit Payment
            if (paymentMethod === 'credits') {
                const userDoc = await t.get(userRef);
                const currentCredits = userDoc.exists ? (userDoc.data()?.credits || 0) : 0;

                if (currentCredits < creditCost) {
                    throw new Error(`Insufficient credits. You need ${creditCost} credits but have ${currentCredits}.`);
                }

                // Deduct Credits
                t.update(userRef, { credits: currentCredits - creditCost });
            }

            const participants = [
                {
                    userId: userId,
                    displayName: userName,
                    role: 'client' as const,
                    isConnected: false,
                    isMuted: false,
                    isVideoOn: false,
                    isScreenSharing: false,
                    connectionQuality: 'excellent' as const
                },
                {
                    userId: consultantId,
                    displayName: expertData.displayName || expertData.name || 'Expert',
                    photoURL: expertData.photoURL || null,
                    role: 'host' as const,
                    isConnected: false,
                    isMuted: false,
                    isVideoOn: false,
                    isScreenSharing: false,
                    connectionQuality: 'excellent' as const
                }
            ];

            const consultation: Consultation = {
                id: consultationRef.id,
                type: 'one-on-one',
                status: 'scheduled',
                consultantId: consultantId,
                consultantName: expertData.displayName || expertData.name || 'Expert',
                consultantPhotoURL: expertData.photoURL || null,
                clientId: userId,
                clientName: userName,
                participants: participants,
                scheduledAt: scheduledDate,
                duration,
                timezone,
                topic,
                description,
                isRecordingEnabled: true,
                createdAt: new Date(),
                updatedAt: new Date(),
                peakParticipants: 0,
                handsRaisedCount: 0,
                reactionsCount: 0,
                // Store cost/payment info
                cost: paymentMethod === 'credits' ? creditCost : 0,
            };

            // Create Booking Lock Record
            const booking: Booking = {
                id: bookingRef.id,
                consultantId,
                clientId: userId,
                scheduledAt: scheduledDate,
                duration,
                endTime: endDate,
                status: 'scheduled',
                type: 'one-on-one',
                createdAt: new Date(),
            };

            t.set(consultationRef, consultation);
            t.set(bookingRef, booking);

            return { success: true, consultationId: consultationRef.id };
        });

        // Revalidate path only if the transaction was successful
        if (transactionResult.success) {
            revalidatePath('/video-consultations');

            // Send notification to the expert
            createNotificationAction({
                userId: consultantId,
                type: 'consultation_booked',
                priority: 'urgent',
                title: 'New Consultation Booked',
                message: `${userName} booked a session: ${topic} (${paymentMethod === 'card' ? 'Paid via Card' : 'Paid via Credits'})`,
                actorId: userId,
                actorName: userName,
                actionUrl: `/consultations/${transactionResult.consultationId}`,
            }).catch(console.error);

            // Schedule email reminders (24h, 1h, 15min before session)
            try {
                const { scheduleConsultationRemindersAction } = await import('./reminder-actions');
                await scheduleConsultationRemindersAction(
                    transactionResult.consultationId!,
                    new Date(scheduledAt),
                    topic,
                    { id: userId, name: userName },
                    { id: consultantId, name: expertData.displayName || expertData.name || 'Expert', email: expertData.email }
                );
                console.log('[bookConsultation] Reminders scheduled successfully');
            } catch (reminderError) {
                // Don't fail the booking if reminders fail
                console.error('[bookConsultation] Error scheduling reminders:', reminderError);
            }
        }

        return transactionResult;

    } catch (error: any) {
        console.error('Error booking consultation:', error);
        // If error was thrown inside transaction (like insufficient credits), catch it here
        return { success: false, error: error.message };
    }
}

/**
 * Reschedule a consultation to a new time
 * Updates both the consultation and booking records
 */
export async function rescheduleConsultationAction(
    consultationId: string,
    idToken: string,
    newScheduledAt: Date,
    reason?: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireParticipant(idToken, consultationId);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const consultationRef = adminDb.collection('consultations').doc(consultationId);
        const consultationDoc = await consultationRef.get();

        if (!consultationDoc.exists) {
            return { success: false, error: 'Consultation not found' };
        }

        const consultation = consultationDoc.data() as Consultation;

        // Verify user is a participant
        if (userId !== consultation.clientId && userId !== consultation.consultantId) {
            return { success: false, error: 'Unauthorized to reschedule this consultation' };
        }

        // Can only reschedule scheduled or waiting consultations
        if (!['scheduled', 'waiting'].includes(consultation.status)) {
            return { success: false, error: `Cannot reschedule a ${consultation.status} consultation` };
        }

        // Check new time is in the future
        if (newScheduledAt <= new Date()) {
            return { success: false, error: 'New time must be in the future' };
        }

        const duration = consultation.duration || consultation.durationMinutes || 30;
        const newEndTime = addMinutes(newScheduledAt, duration);

        // Find and update the booking lock record
        const bookingSnapshot = await adminDb.collection('bookings')
            .where('consultantId', '==', consultation.consultantId)
            .where('clientId', '==', consultation.clientId)
            .where('scheduledAt', '==', consultation.scheduledAt)
            .limit(1)
            .get();

        const batch = adminDb.batch();

        // Update consultation
        batch.update(consultationRef, {
            scheduledAt: newScheduledAt,
            updatedAt: new Date(),
            rescheduledAt: new Date(),
            rescheduledBy: userId,
            rescheduleReason: reason || null,
        });

        // Update booking if found
        if (!bookingSnapshot.empty) {
            batch.update(bookingSnapshot.docs[0].ref, {
                scheduledAt: newScheduledAt,
                endTime: newEndTime,
            });
        }

        await batch.commit();

        // Cancel existing reminders and schedule new ones
        try {
            const { cancelConsultationRemindersAction, scheduleConsultationRemindersAction } = await import('./reminder-actions');
            await cancelConsultationRemindersAction(consultationId);
            await scheduleConsultationRemindersAction(
                consultationId,
                newScheduledAt,
                consultation.topic,
                { id: consultation.clientId, name: consultation.clientName },
                { id: consultation.consultantId, name: consultation.consultantName }
            );
        } catch (reminderError) {
            console.error('[rescheduleConsultation] Error updating reminders:', reminderError);
        }

        // Notify the other party
        const otherPartyId = userId === consultation.clientId
            ? consultation.consultantId
            : consultation.clientId;
        const otherPartyName = userId === consultation.clientId
            ? consultation.consultantName
            : consultation.clientName;
        const reschedulerName = userId === consultation.clientId
            ? consultation.clientName
            : consultation.consultantName;

        createNotificationAction({
            userId: otherPartyId,
            type: 'consultation_rescheduled',
            priority: 'high',
            title: 'Consultation Rescheduled',
            message: `${reschedulerName} rescheduled your session to ${newScheduledAt.toLocaleString()}`,
            actorId: userId,
            actorName: reschedulerName,
            actionUrl: `/video-consultations/${consultationId}`,
        }).catch(console.error);

        revalidatePath('/video-consultations');
        return { success: true };
    } catch (error: any) {
        console.error('[rescheduleConsultation] Error:', error);
        return { success: false, error: error.message || 'Failed to reschedule consultation' };
    }
}

/**
 * Cancel a consultation with optional refund
 * Refunds credits to client if paid with credits
 */
export async function cancelConsultationAction(
    consultationId: string,
    idToken: string,
    reason?: string,
    processRefund: boolean = true
): Promise<{ success: boolean; refundedCredits?: number; error?: string }> {
    const caller = await requireParticipant(idToken, consultationId);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;
    try {
        const consultationRef = adminDb.collection('consultations').doc(consultationId);
        const consultationDoc = await consultationRef.get();

        if (!consultationDoc.exists) {
            return { success: false, error: 'Consultation not found' };
        }

        const consultation = consultationDoc.data() as Consultation;

        // Verify user is a participant
        if (userId !== consultation.clientId && userId !== consultation.consultantId) {
            return { success: false, error: 'Unauthorized to cancel this consultation' };
        }

        // Can only cancel scheduled or waiting consultations
        if (!['scheduled', 'waiting'].includes(consultation.status)) {
            return { success: false, error: `Cannot cancel a ${consultation.status} consultation` };
        }

        // Calculate refund amount based on cancellation timing
        // Full refund if > 24h before, 50% if > 2h before, no refund if < 2h
        const now = new Date();
        const scheduledAt = consultation.scheduledAt instanceof Date
            ? consultation.scheduledAt
            : new Date(consultation.scheduledAt);
        const hoursUntilSession = (scheduledAt.getTime() - now.getTime()) / (1000 * 60 * 60);

        let refundPercentage = 0;
        if (hoursUntilSession > 24) {
            refundPercentage = 100;
        } else if (hoursUntilSession > 2) {
            refundPercentage = 50;
        }

        let refundedCredits = 0;
        const creditCost = consultation.cost || 0;

        await adminDb.runTransaction(async (t: Transaction) => {
            // Update consultation status
            t.update(consultationRef, {
                status: 'cancelled',
                cancelledAt: new Date(),
                cancelledBy: userId,
                cancelReason: reason || null,
                updatedAt: new Date(),
            });

            // Find and update booking
            const bookingSnapshot = await t.get(
                adminDb.collection('bookings')
                    .where('consultantId', '==', consultation.consultantId)
                    .where('clientId', '==', consultation.clientId)
                    .where('scheduledAt', '==', scheduledAt)
                    .limit(1)
            );

            if (!bookingSnapshot.empty) {
                t.update(bookingSnapshot.docs[0].ref, { status: 'cancelled' });
            }

            // Process refund if applicable
            if (processRefund && creditCost > 0 && refundPercentage > 0) {
                refundedCredits = Math.floor(creditCost * (refundPercentage / 100));
                const clientRef = adminDb.collection('users').doc(consultation.clientId);
                t.update(clientRef, {
                    credits: FieldValue.increment(refundedCredits)
                });
            }
        });

        // Cancel reminders
        try {
            const { cancelConsultationRemindersAction } = await import('./reminder-actions');
            await cancelConsultationRemindersAction(consultationId);
        } catch (reminderError) {
            console.error('[cancelConsultation] Error cancelling reminders:', reminderError);
        }

        // Notify the other party
        const otherPartyId = userId === consultation.clientId
            ? consultation.consultantId
            : consultation.clientId;
        const cancellerName = userId === consultation.clientId
            ? consultation.clientName
            : consultation.consultantName;

        createNotificationAction({
            userId: otherPartyId,
            type: 'consultation_cancelled',
            priority: 'high',
            title: 'Consultation Cancelled',
            message: `${cancellerName} cancelled the consultation "${consultation.topic}"${reason ? `: ${reason}` : ''}`,
            actorId: userId,
            actorName: cancellerName,
            actionUrl: '/video-consultations',
        }).catch(console.error);

        // Notify client about refund
        if (refundedCredits > 0) {
            createNotificationAction({
                userId: consultation.clientId,
                type: 'credit_refund',
                priority: 'medium',
                title: 'Credit Refund',
                message: `You received a refund of ${refundedCredits} credits for the cancelled consultation.`,
            }).catch(console.error);
        }

        revalidatePath('/video-consultations');
        return { success: true, refundedCredits };
    } catch (error: any) {
        console.error('[cancelConsultation] Error:', error);
        return { success: false, error: error.message || 'Failed to cancel consultation' };
    }
}

export async function updateConsultantProfileAction(
    idToken: string,
    userId: string,
    profileData: ConsultantProfile
): Promise<{ success: boolean; error?: string }> {
    // SECURITY: experts edit their own profile; Admin can edit anyone's
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    if (caller.uid !== userId && caller.role !== 'Admin') return { success: false, error: 'Permission denied.' };
    try {
        const userRef = adminDb.collection('users').doc(userId);

        await userRef.update({
            'displayName': profileData.displayName,
            'expertProfile.title': profileData.title,
            'expertProfile.bio': profileData.bio,
            'expertProfile.specialties': profileData.specialty, // Map singular interface 'specialty' to DB 'specialties'
            'expertProfile.hourlyRate': profileData.hourlyRate,
            'expertProfile.responseTime': profileData.responseTime,
            // We don't update badges here for safety, or we could if needed
        });

        revalidatePath('/video-consultations');
        return { success: true };
    } catch (error: any) {
        console.error('Error updating consultant profile:', error);
        return { success: false, error: error.message };
    }
}

export async function getConsultantAnalyticsAction(idToken: string, consultantId: string) {
    try {
        // SECURITY: an expert sees their own analytics; Admin can see anyone's
        const caller = await requireUser(idToken);
        if ('error' in caller) throw new Error(caller.error);
        if (caller.uid !== consultantId && caller.role !== 'Admin') throw new Error('Permission denied.');
        // 1. Fetch Completed Consultations for Stats
        const completedSnapshot = await adminDb.collection('consultations')
            .where('consultantId', '==', consultantId)
            .where('status', '==', 'completed')
            .get();

        let totalRevenue = 0;
        let totalSessions = completedSnapshot.size;
        let totalRating = 0;
        let ratedSessions = 0;

        // Monthly earnings aggregation for last 6 months
        const now = new Date();
        const monthlyData: Record<string, number> = {};
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        // Initialize last 6 months
        for (let i = 5; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${months[date.getMonth()]}-${date.getFullYear()}`;
            monthlyData[key] = 0;
        }

        completedSnapshot.forEach(doc => {
            const data = doc.data();
            const cost = data.cost || 0;
            totalRevenue += cost;

            if (data.rating) {
                totalRating += data.rating;
                ratedSessions++;
            }

            // Aggregate monthly earnings
            if (data.scheduledAt) {
                const sessionDate = data.scheduledAt.toDate ? data.scheduledAt.toDate() : new Date(data.scheduledAt);
                const key = `${months[sessionDate.getMonth()]}-${sessionDate.getFullYear()}`;
                if (monthlyData[key] !== undefined) {
                    monthlyData[key] += cost;
                }
            }
        });

        const averageRating = ratedSessions > 0 ? (totalRating / ratedSessions).toFixed(1) : 'N/A';

        // 2. Fetch Upcoming Bookings count
        const upcomingSnapshot = await adminDb.collection('bookings')
            .where('consultantId', '==', consultantId)
            .where('status', 'in', ['scheduled', 'confirmed'])
            .get();

        const upcomingCount = upcomingSnapshot.size;

        // 3. Format monthly earnings for chart
        const monthlyEarnings = Object.entries(monthlyData).map(([key, value]) => ({
            name: key.split('-')[0], // Just the month abbreviation
            value
        }));

        return {
            totalRevenue,
            totalSessions,
            averageRating,
            upcomingCount,
            monthlyEarnings
        };

    } catch (error) {
        console.error('Error fetching consultant analytics:', error);
        return {
            totalRevenue: 0,
            totalSessions: 0,
            averageRating: 'N/A',
            upcomingCount: 0,
            monthlyEarnings: []
        };
    }
}

/**
 * Create an instant video call (bypasses booking flow)
 * For admins/testing purposes
 */
export async function createInstantCallAction(idToken: string, data: {
    hostName: string;
    guestId: string;
    guestName: string;
    topic?: string;
}): Promise<{ success: boolean; consultationId?: string; error?: string }> {
    // SECURITY: the host is the verified caller, and instant calls are a permission-gated feature
    const caller = await requirePermission(idToken, 'InstantCall', 'edit');
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        const now = new Date();

        // Create consultation document
        const consultationRef = adminDb.collection('consultations').doc();
        const consultationId = consultationRef.id;

        const consultation: Partial<Consultation> = {
            id: consultationId,
            type: 'one-on-one',
            status: 'waiting', // Ready to join immediately
            consultantId: caller.uid,
            consultantName: data.hostName,
            clientId: data.guestId,
            clientName: data.guestName,
            participants: [],
            scheduledAt: now,
            duration: 30, // Default 30 min
            timezone: 'UTC',
            topic: data.topic || 'Instant Call',
            isRecordingEnabled: false,
            createdAt: now,
            updatedAt: now,
        };

        await consultationRef.set(consultation);

        // Notify the guest user
        await createNotificationAction({
            userId: data.guestId,
            type: 'consultation_reminder',
            title: '📞 Incoming Video Call',
            message: `${data.hostName} is calling you. Join now!`,
            actionUrl: `/video-consultations/${consultationId}`,
            metadata: { consultationId }
        });

        return { success: true, consultationId };

    } catch (error) {
        console.error('[createInstantCall] Error:', error);
        return { success: false, error: 'Failed to create instant call' };
    }
}

/**
 * Get users list for the instant call picker
 */
export async function getUsersForCallAction(idToken: string): Promise<{ users: { id: string; name: string; photoURL?: string }[]; error?: string }> {
    const caller = await requirePermission(idToken, 'InstantCall', 'view');
    if ('error' in caller) return { users: [], error: caller.error };
    try {
        // Get up to 50 users (for the picker dropdown)
        const usersSnapshot = await adminDb.collection('users')
            .limit(50)
            .get();

        const users = usersSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name || data.displayName || data.email || 'Unknown User',
                photoURL: data.photoURL || undefined
            };
        });

        return { users };
    } catch (error) {
        console.error('[getUsersForCall] Error:', error);
        return { users: [], error: 'Failed to fetch users' };
    }
}

// ============================================
// Session Tracking & Rating Actions
// ============================================

/**
 * Start the session timer - records the actual start time
 */
export async function startSessionAction(idToken: string, consultationId: string): Promise<{ success: boolean; error?: string }> {
    const caller = await requireParticipant(idToken, consultationId);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        if (!consultationId) {
            return { success: false, error: 'Consultation ID is required' };
        }

        await adminDb.collection('consultations').doc(consultationId).update({
            actualStartTime: FieldValue.serverTimestamp(),
            status: 'in_progress',
        });

        console.log('[Session] Started for consultation:', consultationId);
        return { success: true };
    } catch (error) {
        console.error('[startSession] Error:', error);
        return { success: false, error: 'Failed to start session' };
    }
}

/**
 * End the session - records end time and calculates duration
 */
export async function endSessionAction(
    idToken: string,
    consultationId: string,
    actualDurationSeconds: number
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireParticipant(idToken, consultationId);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        if (!consultationId) {
            return { success: false, error: 'Consultation ID is required' };
        }

        await adminDb.collection('consultations').doc(consultationId).update({
            actualEndTime: FieldValue.serverTimestamp(),
            actualDurationSeconds,
            status: 'completed',
        });

        console.log('[Session] Ended for consultation:', consultationId, 'Duration:', actualDurationSeconds, 'seconds');
        return { success: true };
    } catch (error) {
        console.error('[endSession] Error:', error);
        return { success: false, error: 'Failed to end session' };
    }
}

/**
 * Submit a rating for a completed session
 */
export async function submitSessionRatingAction(idToken: string, params: {
    consultationId: string;
    rating: number;
    feedback?: string;
}): Promise<{ success: boolean; error?: string }> {
    // SECURITY: only participants rate, as themselves; the role comes from the consultation
    const caller = await requireParticipant(idToken, params.consultationId);
    if ('error' in caller) return { success: false, error: caller.error };
    if (!Number.isFinite(params.rating) || params.rating < 1 || params.rating > 5) {
        return { success: false, error: 'Rating must be between 1 and 5' };
    }
    try {
        const { consultationId, rating, feedback } = params;
        const raterUserId = caller.uid;
        const raterRole: 'client' | 'host' = caller.data.clientId === caller.uid ? 'client' : 'host';

        if (!consultationId || !rating || rating < 1 || rating > 5) {
            return { success: false, error: 'Invalid rating data' };
        }

        const updateData: Record<string, any> = {
            [raterRole === 'client' ? 'clientRating' : 'hostRating']: rating,
            [raterRole === 'client' ? 'clientFeedback' : 'hostFeedback']: feedback || null,
            [`${raterRole}RatedAt`]: FieldValue.serverTimestamp(),
        };

        await adminDb.collection('consultations').doc(consultationId).update(updateData);

        // Also update the expert's average rating
        const consultationDoc = await adminDb.collection('consultations').doc(consultationId).get();
        const consultationData = consultationDoc.data();

        if (consultationData && raterRole === 'client') {
            const expertId = consultationData.consultantId;
            if (expertId) {
                // Get all ratings for this expert
                const expertConsultations = await adminDb.collection('consultations')
                    .where('consultantId', '==', expertId)
                    .where('clientRating', '>', 0)
                    .get();

                if (!expertConsultations.empty) {
                    let totalRating = 0;
                    let count = 0;
                    expertConsultations.docs.forEach(doc => {
                        const data = doc.data();
                        if (data.clientRating) {
                            totalRating += data.clientRating;
                            count++;
                        }
                    });

                    const avgRating = count > 0 ? Math.round((totalRating / count) * 10) / 10 : 5.0;

                    await adminDb.collection('users').doc(expertId).update({
                        'expertProfile.rating': avgRating,
                        'expertProfile.totalConsultations': FieldValue.increment(1),
                    });
                }
            }
        }

        console.log('[Rating] Submitted for consultation:', consultationId, 'Rating:', rating);
        return { success: true };
    } catch (error) {
        console.error('[submitSessionRating] Error:', error);
        return { success: false, error: 'Failed to submit rating' };
    }
}

/**
 * Get session history for a user (as client or host)
 */
export async function getSessionHistoryAction(idToken: string, role: 'client' | 'host', limit = 20): Promise<{
    sessions: any[];
    error?: string;
}> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { sessions: [], error: caller.error };
    const userId = caller.uid;
    try {
        if (!userId) {
            return { sessions: [], error: 'User ID is required' };
        }

        const field = role === 'client' ? 'clientId' : 'consultantId';

        const snapshot = await adminDb.collection('consultations')
            .where(field, '==', userId)
            .where('status', 'in', ['completed', 'cancelled'])
            .orderBy('scheduledAt', 'desc')
            .limit(limit)
            .get();

        const sessions = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                scheduledAt: data.scheduledAt?.toDate?.() || null,
                actualStartTime: data.actualStartTime?.toDate?.() || null,
                actualEndTime: data.actualEndTime?.toDate?.() || null,
            };
        });

        return { sessions };
    } catch (error) {
        console.error('[getSessionHistory] Error:', error);
        return { sessions: [], error: 'Failed to fetch session history' };
    }
}

/**
 * Get earnings summary for an expert
 */
export async function getExpertEarningsAction(idToken: string): Promise<{
    totalEarnings: number;
    thisMonthEarnings: number;
    totalSessions: number;
    thisMonthSessions: number;
    avgRating: number;
    error?: string;
}> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { totalEarnings: 0, thisMonthEarnings: 0, totalSessions: 0, thisMonthSessions: 0, avgRating: 0, error: caller.error };
    const expertId = caller.uid;
    try {
        if (!expertId) {
            return {
                totalEarnings: 0,
                thisMonthEarnings: 0,
                totalSessions: 0,
                thisMonthSessions: 0,
                avgRating: 0,
                error: 'Expert ID is required'
            };
        }

        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        // Get all completed sessions
        const allSessionsSnapshot = await adminDb.collection('consultations')
            .where('consultantId', '==', expertId)
            .where('status', '==', 'completed')
            .get();

        let totalEarnings = 0;
        let thisMonthEarnings = 0;
        let totalRating = 0;
        let ratingCount = 0;
        let thisMonthCount = 0;

        allSessionsSnapshot.docs.forEach(doc => {
            const data = doc.data();
            const creditsCost = data.creditsCost || 0;
            totalEarnings += creditsCost;

            if (data.clientRating) {
                totalRating += data.clientRating;
                ratingCount++;
            }

            const sessionDate = data.scheduledAt?.toDate?.();
            if (sessionDate && sessionDate >= startOfMonth) {
                thisMonthEarnings += creditsCost;
                thisMonthCount++;
            }
        });

        return {
            totalEarnings,
            thisMonthEarnings,
            totalSessions: allSessionsSnapshot.size,
            thisMonthSessions: thisMonthCount,
            avgRating: ratingCount > 0 ? Math.round((totalRating / ratingCount) * 10) / 10 : 5.0,
        };
    } catch (error) {
        console.error('[getExpertEarnings] Error:', error);
        return {
            totalEarnings: 0,
            thisMonthEarnings: 0,
            totalSessions: 0,
            thisMonthSessions: 0,
            avgRating: 0,
            error: 'Failed to fetch earnings'
        };
    }
}

// ============================================
// Consultation Management Actions
// ============================================

/**
 * Archive a consultation (soft delete - moves to archived status)
 */
export async function archiveConsultationAction(idToken: string, consultationId: string): Promise<{ success: boolean; error?: string }> {
    const caller = await requireParticipant(idToken, consultationId);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        if (!consultationId) {
            return { success: false, error: 'Consultation ID is required' };
        }

        await adminDb.collection('consultations').doc(consultationId).update({
            status: 'archived',
            archivedAt: FieldValue.serverTimestamp(),
        });

        console.log('[Consultation] Archived:', consultationId);
        revalidatePath('/video-consultations');
        return { success: true };
    } catch (error) {
        console.error('[archiveConsultation] Error:', error);
        return { success: false, error: 'Failed to archive consultation' };
    }
}

/**
 * Permanently delete a consultation
 */
export async function deleteConsultationAction(idToken: string, consultationId: string): Promise<{ success: boolean; error?: string }> {
    const caller = await requireParticipant(idToken, consultationId);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        if (!consultationId) {
            return { success: false, error: 'Consultation ID is required' };
        }

        await adminDb.collection('consultations').doc(consultationId).delete();

        console.log('[Consultation] Deleted:', consultationId);
        revalidatePath('/video-consultations');
        return { success: true };
    } catch (error) {
        console.error('[deleteConsultation] Error:', error);
        return { success: false, error: 'Failed to delete consultation' };
    }
}

/**
 * Bulk delete multiple consultations
 */
export async function bulkDeleteConsultationsAction(idToken: string, consultationIds: string[]): Promise<{ success: boolean; deletedCount: number; error?: string }> {
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, deletedCount: 0, error: caller.error };
    try {
        if (!consultationIds || consultationIds.length === 0) {
            return { success: false, deletedCount: 0, error: 'No consultation IDs provided' };
        }

        const batch = adminDb.batch();
        consultationIds.forEach(id => {
            batch.delete(adminDb.collection('consultations').doc(id));
        });
        await batch.commit();

        console.log('[Consultation] Bulk deleted:', consultationIds.length);
        revalidatePath('/video-consultations');
        return { success: true, deletedCount: consultationIds.length };
    } catch (error) {
        console.error('[bulkDeleteConsultations] Error:', error);
        return { success: false, deletedCount: 0, error: 'Failed to bulk delete' };
    }
}

/**
 * Mark a consultation as completed manually
 */
export async function markConsultationCompleteAction(
    idToken: string,
    consultationId: string,
    actualDurationSeconds?: number
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireParticipant(idToken, consultationId);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        if (!consultationId) {
            return { success: false, error: 'Consultation ID is required' };
        }

        const updateData: Record<string, any> = {
            status: 'completed',
            actualEndTime: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
        };

        if (actualDurationSeconds) {
            updateData.actualDurationSeconds = actualDurationSeconds;
        }

        await adminDb.collection('consultations').doc(consultationId).update(updateData);

        console.log('[Consultation] Marked complete:', consultationId);
        revalidatePath('/video-consultations');
        return { success: true };
    } catch (error) {
        console.error('[markConsultationComplete] Error:', error);
        return { success: false, error: 'Failed to mark as complete' };
    }
}

// cancelConsultationAction is defined earlier in this file with full refund logic

/**
 * Add a note/comment to a consultation
 */
export async function addConsultationNoteAction(idToken: string, params: {
    consultationId: string;
    note: string;
    userName: string;
}): Promise<{ success: boolean; noteId?: string; error?: string }> {
    // SECURITY: only participants add notes, and the author is the verified caller
    const caller = await requireParticipant(idToken, params.consultationId);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        const { consultationId, note, userName } = params;
        const userId = caller.uid;

        if (!consultationId || !note) {
            return { success: false, error: 'Consultation ID and note are required' };
        }

        // Add to notes subcollection
        const noteRef = await adminDb
            .collection('consultations')
            .doc(consultationId)
            .collection('notes')
            .add({
                content: note,
                authorId: userId,
                authorName: userName,
                createdAt: FieldValue.serverTimestamp(),
            });

        // Also update the consultation's updatedAt
        await adminDb.collection('consultations').doc(consultationId).update({
            updatedAt: FieldValue.serverTimestamp(),
            hasNotes: true,
        });

        console.log('[Consultation] Note added to:', consultationId);
        return { success: true, noteId: noteRef.id };
    } catch (error) {
        console.error('[addConsultationNote] Error:', error);
        return { success: false, error: 'Failed to add note' };
    }
}

/**
 * Get notes for a consultation
 */
export async function getConsultationNotesAction(idToken: string, consultationId: string): Promise<{
    notes: Array<{ id: string; content: string; authorName: string; createdAt: Date }>;
    error?: string;
}> {
    const caller = await requireParticipant(idToken, consultationId);
    if ('error' in caller) return { notes: [], error: caller.error };
    try {
        if (!consultationId) {
            return { notes: [], error: 'Consultation ID is required' };
        }

        const snapshot = await adminDb
            .collection('consultations')
            .doc(consultationId)
            .collection('notes')
            .orderBy('createdAt', 'desc')
            .get();

        const notes = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                content: data.content,
                authorName: data.authorName,
                createdAt: data.createdAt?.toDate?.() || new Date(),
            };
        });

        return { notes };
    } catch (error) {
        console.error('[getConsultationNotes] Error:', error);
        return { notes: [], error: 'Failed to fetch notes' };
    }
}

/**
 * Update consultation status
 */
export async function updateConsultationStatusAction(
    idToken: string,
    consultationId: string,
    status: 'scheduled' | 'waiting' | 'in-progress' | 'completed' | 'cancelled' | 'no-show' | 'archived'
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireParticipant(idToken, consultationId);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        if (!consultationId || !status) {
            return { success: false, error: 'Consultation ID and status are required' };
        }

        await adminDb.collection('consultations').doc(consultationId).update({
            status,
            updatedAt: FieldValue.serverTimestamp(),
        });

        console.log('[Consultation] Status updated:', consultationId, '->', status);
        revalidatePath('/video-consultations');
        return { success: true };
    } catch (error) {
        console.error('[updateConsultationStatus] Error:', error);
        return { success: false, error: 'Failed to update status' };
    }
}

/**
 * Send booking confirmation email
 */
export async function sendBookingConfirmationEmailAction(idToken: string, params: {
    consultationId: string;
    clientEmail: string;
    clientName: string;
    expertName: string;
    scheduledAt: Date;
    duration: number;
    topic: string;
}): Promise<{ success: boolean; error?: string }> {
    // SECURITY: sends email to an arbitrary address; unused by the app, so Admin-only
    const caller = await requireRole(idToken, ['Admin']);
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        const { clientEmail, clientName, expertName, scheduledAt, duration, topic, consultationId } = params;

        // Format date nicely
        const dateStr = scheduledAt.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
        const timeStr = scheduledAt.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });

        const meetingUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://yourapp.com'}/video-consultations/${consultationId}`;

        // Using Resend API
        const resendApiKey = process.env.RESEND_API_KEY;
        const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@yourdomain.com';

        if (!resendApiKey) {
            console.warn('[Email] RESEND_API_KEY not configured, skipping email');
            return { success: true }; // Silently succeed if email not configured
        }

        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${resendApiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: fromEmail,
                to: clientEmail,
                subject: `✅ Booking Confirmed: Session with ${expertName}`,
                html: `
                    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                        <div style="background: linear-gradient(135deg, #8B5CF6, #7C3AED); padding: 30px; border-radius: 16px; text-align: center; color: white; margin-bottom: 24px;">
                            <h1 style="margin: 0 0 8px 0;">🎉 Booking Confirmed!</h1>
                            <p style="margin: 0; opacity: 0.9;">Your consultation has been scheduled</p>
                        </div>
                        
                        <div style="background: #f9fafb; padding: 24px; border-radius: 12px; margin-bottom: 24px;">
                            <h2 style="margin: 0 0 16px 0; color: #1f2937;">Session Details</h2>
                            <table style="width: 100%; border-collapse: collapse;">
                                <tr>
                                    <td style="padding: 8px 0; color: #6b7280;">Expert</td>
                                    <td style="padding: 8px 0; text-align: right; font-weight: 600;">${expertName}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px 0; color: #6b7280;">Date</td>
                                    <td style="padding: 8px 0; text-align: right; font-weight: 600;">${dateStr}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px 0; color: #6b7280;">Time</td>
                                    <td style="padding: 8px 0; text-align: right; font-weight: 600;">${timeStr}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px 0; color: #6b7280;">Duration</td>
                                    <td style="padding: 8px 0; text-align: right; font-weight: 600;">${duration} minutes</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px 0; color: #6b7280;">Topic</td>
                                    <td style="padding: 8px 0; text-align: right; font-weight: 600;">${topic}</td>
                                </tr>
                            </table>
                        </div>
                        
                        <div style="text-align: center; margin-bottom: 24px;">
                            <a href="${meetingUrl}" style="display: inline-block; background: linear-gradient(135deg, #8B5CF6, #7C3AED); color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 600;">
                                Join Your Session →
                            </a>
                        </div>
                        
                        <p style="color: #6b7280; font-size: 14px; text-align: center;">
                            A reminder will be sent 15 minutes before your session.
                        </p>
                    </div>
                `,
            }),
        });

        if (!response.ok) {
            const error = await response.text();
            console.error('[Email] Failed to send:', error);
            return { success: false, error: 'Failed to send email' };
        }

        console.log('[Email] Confirmation sent to:', clientEmail);
        return { success: true };
    } catch (error) {
        console.error('[sendBookingConfirmationEmail] Error:', error);
        return { success: false, error: 'Failed to send confirmation email' };
    }
}


