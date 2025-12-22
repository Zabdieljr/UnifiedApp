'use server';

import { adminDb, adminAuth } from '@/firebase/admin';
import { revalidatePath } from 'next/cache';
import { Consultation, ConsultantProfile, BookingRequest } from '@/types/video-consultation';
import { FieldValue, Transaction } from 'firebase-admin/firestore';
import { createNotificationAction } from '@/app/actions/notification-actions';

// Mock experts to seed if none exist (for demo purposes)
const MOCK_EXPERTS: ConsultantProfile[] = [
    {
        userId: 'expert-1',
        displayName: 'Dr. Sarah Chen',
        title: 'Senior Business Advisor',
        specialty: ['Strategy', 'Leadership', 'Scaling'],
        bio: 'Former Fortune 500 executive with 15+ years helping startups grow.',
        rating: 4.9,
        totalConsultations: 342,
        hourlyRate: 150,
        availability: [
            { dayOfWeek: 1, startTime: '09:00', endTime: '17:00', isAvailable: true },
            { dayOfWeek: 2, startTime: '09:00', endTime: '17:00', isAvailable: true },
            { dayOfWeek: 3, startTime: '09:00', endTime: '17:00', isAvailable: true },
            { dayOfWeek: 4, startTime: '09:00', endTime: '17:00', isAvailable: true },
            { dayOfWeek: 5, startTime: '09:00', endTime: '15:00', isAvailable: true },
        ],
        badges: ['verified', 'top-rated', 'fast-responder'],
        responseTime: 'Usually responds within 2 hours',
    },
    {
        userId: 'expert-2',
        displayName: 'Marcus Johnson',
        title: 'Technical Architect',
        specialty: ['System Design', 'Cloud', 'DevOps'],
        bio: 'Ex-Google engineer specializing in scalable architecture.',
        rating: 4.8,
        totalConsultations: 187,
        hourlyRate: 200,
        availability: [
            { dayOfWeek: 1, startTime: '10:00', endTime: '18:00', isAvailable: true },
            { dayOfWeek: 3, startTime: '10:00', endTime: '18:00', isAvailable: true },
            { dayOfWeek: 5, startTime: '10:00', endTime: '16:00', isAvailable: true },
        ],
        badges: ['verified', 'expert'],
        responseTime: 'Usually responds within 4 hours',
    },
    {
        userId: 'expert-3',
        displayName: 'Emily Rodriguez',
        title: 'Marketing Strategist',
        specialty: ['Growth', 'Branding', 'Social Media'],
        bio: 'Helped 50+ startups achieve product-market fit.',
        rating: 4.7,
        totalConsultations: 256,
        hourlyRate: 120,
        availability: [
            { dayOfWeek: 2, startTime: '08:00', endTime: '16:00', isAvailable: true },
            { dayOfWeek: 4, startTime: '08:00', endTime: '16:00', isAvailable: true },
        ],
        badges: ['verified'],
        responseTime: 'Usually responds within 1 hour',
    }
];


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

export async function getUserCreditsAction(userId: string): Promise<{ credits: number, error?: string }> {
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

export async function getUserConsultationsAction(userId: string): Promise<{ consultations: Consultation[], error?: string }> {
    console.log('[getUserConsultationsAction] Fetching for userId:', userId);
    try {
        const snapshot = await adminDb.collection('consultations')
            .where('clientId', '==', userId)
            .orderBy('scheduledAt', 'desc')
            .get();

        console.log('[getUserConsultationsAction] Found', snapshot.docs.length, 'consultations');

        const consultations = snapshot.docs.map((doc: FirebaseFirestore.QueryDocumentSnapshot) => ({
            id: doc.id,
            ...doc.data(),
            scheduledAt: doc.data().scheduledAt.toDate(),
            createdAt: doc.data().createdAt.toDate(),
            updatedAt: doc.data().updatedAt?.toDate(),
            startedAt: doc.data().startedAt?.toDate(),
            endedAt: doc.data().endedAt?.toDate(),
        })) as Consultation[];

        return { consultations };
    } catch (error: any) {
        // Index might be missing for complex queries
        if (error.code === 9) { // FAILED_PRECONDITION (missing index)
            const snapshot = await adminDb.collection('consultations')
                .where('clientId', '==', userId)
                .get();

            const consultations = snapshot.docs
                .map((doc: FirebaseFirestore.QueryDocumentSnapshot) => ({
                    id: doc.id,
                    ...doc.data(),
                    scheduledAt: doc.data().scheduledAt.toDate(),
                    createdAt: doc.data().createdAt.toDate(),
                    updatedAt: doc.data().updatedAt?.toDate(),
                    startedAt: doc.data().startedAt?.toDate(),
                    endedAt: doc.data().endedAt?.toDate(),
                })) as Consultation[];

            // Client-side sort
            consultations.sort((a, b) => b.scheduledAt.getTime() - a.scheduledAt.getTime());
            return { consultations };
        }
        console.error('Error fetching consultations:', error);
        return { consultations: [], error: error.message };
    }
}

export async function getConsultationByIdAction(consultationId: string): Promise<{ consultation?: Consultation, error?: string }> {
    try {
        const doc = await adminDb.collection('consultations').doc(consultationId).get();
        if (!doc.exists) return { error: 'Consultation not found' };

        const consultation = {
            id: doc.id,
            ...doc.data(),
            scheduledAt: doc.data()?.scheduledAt.toDate(),
            createdAt: doc.data()?.createdAt.toDate(),
            updatedAt: doc.data()?.updatedAt?.toDate(),
            startedAt: doc.data()?.startedAt?.toDate(),
            endedAt: doc.data()?.endedAt?.toDate(),
        } as Consultation;

        return { consultation };
    } catch (error: any) {
        console.error('Error fetching consultation:', error);
        return { error: error.message };
    }
}

export async function promoteToExpertAction(
    userId: string,
    profile: Partial<ConsultantProfile>
): Promise<{ success: boolean; error?: string }> {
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

export async function bookConsultationAction(data: BookingRequest & { userId: string, userName: string }): Promise<{ success: boolean, consultationId?: string, error?: string }> {
    try {
        const { userId, userName, consultantId, scheduledAt, duration, topic, description, timezone } = data;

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
        const cost = Math.ceil((rate / 60) * duration);

        // Run as transaction to ensure atomic credit deduction
        const transactionResult = await adminDb.runTransaction(async (t: Transaction) => {
            const userRef = adminDb.collection('users').doc(userId);
            const userDoc = await t.get(userRef);

            // Default to 500 credits if field doesn't exist for demo purposes
            const currentCredits = userDoc.exists ? (userDoc.data()?.credits || 0) : 0;

            if (currentCredits < cost) {
                return { success: false, error: `Insufficient credits. You need ${cost} credits but have ${currentCredits}.` };
            }

            // 1. Create Consultation Record
            const consultationRef = adminDb.collection('consultations').doc();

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
                scheduledAt: new Date(scheduledAt),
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
                cost: cost // Save the cost
            };

            // 2. Deduct Credits
            t.update(userRef, { credits: currentCredits - cost });

            // 3. Save Consultation
            t.set(consultationRef, consultation);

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
                message: `${userName} booked a session: ${topic}`,
                actorId: userId,
                actorName: userName,
                actionUrl: `/consultations/${transactionResult.consultationId}`,
            }).catch(console.error);
        }

        return transactionResult;

    } catch (error: any) {
        console.error('Error booking consultation:', error);
        return { success: false, error: error.message };
    }
}
