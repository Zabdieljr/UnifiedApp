'use server';

import { adminDb } from '@/firebase/admin';
import { ConsultantProfile, AvailabilitySlot, AvailabilityException, Booking, CONSULTATION_DURATIONS } from '@/types/video-consultation';
import { addMinutes, format, isSameDay, parse, setHours, setMinutes, startOfDay, endOfDay } from 'date-fns';

/**
 * Get consultant's availability schedule
 */
export async function getConsultantAvailabilityAction(userId: string) {
    if (!userId) return null;

    try {
        const userDoc = await adminDb.collection('users').doc(userId).get();
        if (!userDoc.exists) return null;

        const data = userDoc.data();
        const profile = data?.expertProfile || {};

        // Return default structure if fields are missing
        return {
            availability: profile.availability || [],
            availabilityExceptions: (profile.availabilityExceptions || []).map((ex: any) => ({
                ...ex,
                date: ex.date.toDate(), // Convert Firestore Timestamp to Date
            })),
            timezone: profile.timezone || 'UTC',
        };
    } catch (error) {
        console.error('[getConsultantAvailability] Error:', error);
        throw new Error('Failed to fetch availability');
    }
}

/**
 * Update consultant's availability schedule
 */
export async function updateConsultantAvailabilityAction(
    userId: string,
    availability: AvailabilitySlot[],
    timezone: string
) {
    if (!userId) return { success: false, error: 'Unauthorized' };

    try {
        await adminDb.collection('users').doc(userId).update({
            'expertProfile.availability': availability,
            'expertProfile.timezone': timezone,
            updatedAt: new Date(),
        });
        return { success: true };
    } catch (error) {
        console.error('[updateConsultantAvailability] Error:', error);
        return { success: false, error: 'Failed to update availability' };
    }
}

/**
 * Add an availability exception (e.g. day off)
 */
export async function addAvailabilityExceptionAction(userId: string, exception: AvailabilityException) {
    if (!userId) return { success: false, error: 'Unauthorized' };

    try {
        // Using read-modify-write pattern for safety
        const userRef = adminDb.collection('users').doc(userId);
        const userDoc = await userRef.get();
        const data = userDoc.data();
        const profile = data?.expertProfile || {};
        const currentExceptions = profile.availabilityExceptions || [];

        const newExceptions = [...currentExceptions, exception];

        await userRef.update({
            'expertProfile.availabilityExceptions': newExceptions
        });

        return { success: true };
    } catch (error) {
        console.error('[addException] Error:', error);
        return { success: false, error: 'Failed to add exception' };
    }
}

/**
 * Fetch available time slots for a specific date
 */
export async function getAvailableSlotsAction(consultantId: string, date: Date, durationMinutes: number = 30) {
    try {
        console.log(`[getAvailableSlots] Fetching for ${consultantId} on ${date}`);
        // 1. Fetch consultant's schedule and settings
        const consultantRef = adminDb.collection('users').doc(consultantId);
        const consultantDoc = await consultantRef.get();

        if (!consultantDoc.exists) return [];

        const data = consultantDoc.data();
        const profile = data?.expertProfile || {};

        const timezone = profile.timezone || 'UTC';
        const availability: AvailabilitySlot[] = profile.availability || [];
        const exceptions: AvailabilityException[] = (profile.availabilityExceptions || []).map((e: any) => ({
            ...e,
            date: e.date.toDate()
        }));

        // 2. Determine working hours for this specific date
        const dayOfWeek = date.getDay();

        // Check for exceptions first
        const exception = exceptions.find(e => isSameDay(e.date, date));

        let startStr = '';
        let endStr = '';

        if (exception) {
            if (!exception.isAvailable) return []; // Day off
            if (exception.startTime && exception.endTime) {
                startStr = exception.startTime;
                endStr = exception.endTime;
            } else {
                // Available but using default hours (fallback to regular schedule)
                const regularSlot = availability.find(s => s.dayOfWeek === dayOfWeek);
                if (regularSlot && regularSlot.isAvailable) {
                    startStr = regularSlot.startTime;
                    endStr = regularSlot.endTime;
                } else {
                    return []; // Exception says available but no hours defined? Assume unavailable.
                }
            }
        } else {
            // Regular schedule
            const regularSlot = availability.find(s => s.dayOfWeek === dayOfWeek);
            if (!regularSlot || !regularSlot.isAvailable) return []; // Not a working day
            startStr = regularSlot.startTime;
            endStr = regularSlot.endTime;
        }

        // 3. Fetch existing bookings for this date
        // Query bookings where startTime or endTime overlaps with the day
        // Simplified query: get all bookings for this consultant on this day
        const dayStart = startOfDay(date);
        const dayEnd = endOfDay(date);

        const bookingsSnapshot = await adminDb.collection('bookings')
            .where('consultantId', '==', consultantId)
            .where('scheduledAt', '>=', dayStart)
            .where('scheduledAt', '<=', dayEnd)
            .where('status', 'in', ['scheduled', 'waiting', 'in-progress']) // Exclude cancelled/completed/no-show if they shouldn't block? (completed should block, cancelled shouldn't)
            // Ideally 'completed' blocks too. Actually, filtering by status is tricky. 
            // Better to fetch all active/completed bookings.
            // Let's filter out 'cancelled' and 'no-show'.
            .get();

        const bookedIntervals = bookingsSnapshot.docs
            .map(doc => {
                const booking = doc.data();
                // Filter out cancelled status if not filtered in query (Firestore 'in' supports max 10 values)
                if (['cancelled', 'no-show'].includes(booking.status)) return null;
                return {
                    start: booking.scheduledAt.toDate(),
                    end: booking.endTime.toDate()
                };
            })
            .filter(Boolean) as { start: Date, end: Date }[];

        // 4. Generate all possible slots and filter conflicts
        const slots: { time: string, isAvailable: boolean }[] = [];

        const [startHour, startMinute] = startStr.split(':').map(Number);
        const [endHour, endMinute] = endStr.split(':').map(Number);

        let currentSlot = setMinutes(setHours(date, startHour), startMinute);
        const workDayEnd = setMinutes(setHours(date, endHour), endMinute);

        while (addMinutes(currentSlot, durationMinutes) <= workDayEnd) {
            const slotEnd = addMinutes(currentSlot, durationMinutes);

            // Check for overlaps with bookings
            const listCollision = bookedIntervals.some(booking => {
                // Overlap logic: (StartA < EndB) and (EndA > StartB)
                return currentSlot < booking.end && slotEnd > booking.start;
            });

            // Also check if slot is in the past
            const isPast = currentSlot < new Date();

            slots.push({
                time: format(currentSlot, 'HH:mm'),
                isAvailable: !listCollision && !isPast
            });

            // Increment by 30 mins (standard slot interval) or duration?
            // Usually fixed intervals (e.g. every 30 mins) regardless of booking duration
            currentSlot = addMinutes(currentSlot, 30);
        }

        return slots;

    } catch (error) {
        console.error('[getAvailableSlots] Error:', error);
        return [];
    }
}
