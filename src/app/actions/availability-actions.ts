'use server';

import { adminDb } from '@/firebase/admin';
import { ConsultantProfile, AvailabilitySlot, AvailabilityException, Booking, CONSULTATION_DURATIONS } from '@/types/video-consultation';
import { addMinutes, format, isSameDay, parse, startOfDay, endOfDay } from 'date-fns';
// @ts-ignore
import { toZonedTime, fromZonedTime } from 'date-fns-tz';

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
export async function getAvailableSlotsAction(consultantId: string, inputDate: Date, durationMinutes: number = 30) {
    try {
        console.log(`[getAvailableSlots] Fetching for ${consultantId} on ${inputDate}`);
        // 1. Fetch consultant's schedule and settings
        const consultantRef = adminDb.collection('users').doc(consultantId);
        const consultantDoc = await consultantRef.get();

        if (!consultantDoc.exists) return [];

        const data = consultantDoc.data();
        const profile = data?.expertProfile || {};
        console.log(`[getAvailableSlots] Profile found. Timezone: ${profile.timezone}, Availability rules: ${profile.availability?.length || 0}`);

        const timezone = profile.timezone || 'UTC';
        const availability: AvailabilitySlot[] = profile.availability || [];
        const exceptions: AvailabilityException[] = (profile.availabilityExceptions || []).map((e: any) => ({
            ...e,
            date: e.date.toDate()
        }));

        // 2. Determine the "day of week" in the CONSULTANT'S timezone
        // We assume inputDate implies "I want slots on this calendar day".
        // Convert inputDate (which might be UTC or random loc) to the Target Timezone to get the correct day string
        // Actually, easiest is to take the year-month-day from inputDate and construct it in target Timezone.

        // This is a bit tricky: inputDate from client is usually "00:00:00 local client time" 
        // We'll trust the day/month/year components of inputDate.
        const targetYear = inputDate.getFullYear();
        const targetMonth = inputDate.getMonth();
        const targetDay = inputDate.getDate();

        // Construct a "start of day" in the target timezone
        // We use string parsing to avoid unwanted shifts
        // Create a date that corresponds to "YYYY-MM-DD 00:00:00" in target timezone
        // date-fns-tz fromZonedTime takes a string or date and a timezone, returns a UTC Date.
        const dayString = format(inputDate, 'yyyy-MM-dd');
        const startOfDayInZone = fromZonedTime(`${dayString} 00:00:00`, timezone);

        // To find the day of week in that zone, we can switch back
        const zonedDate = toZonedTime(startOfDayInZone, timezone);
        const dayOfWeek = zonedDate.getDay();

        console.log(`[getAvailableSlots] Date: ${dayString}, DayOfWeek (in ${timezone}): ${dayOfWeek}`);

        // Check for exceptions first
        // We compare just the YYYY-MM-DD part
        const exception = exceptions.find(e => {
            const exDateStr = format(toZonedTime(e.date, timezone), 'yyyy-MM-dd');
            return exDateStr === dayString;
        });

        let startStr = '';
        let endStr = '';

        if (exception) {
            console.log(`[getAvailableSlots] Found exception: available=${exception.isAvailable}`);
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
            if (!regularSlot || !regularSlot.isAvailable) {
                console.log(`[getAvailableSlots] No regular slot available for day ${dayOfWeek}`);
                return [];
            }
            startStr = regularSlot.startTime;
            endStr = regularSlot.endTime;
        }

        console.log(`[getAvailableSlots] Working hours: ${startStr} - ${endStr}`);

        // 3. Fetch existing bookings for this date (in UTC range)
        // We look for any booking that overlaps with the 24h period of that day in that timezone.
        const dayStartUTC = startOfDayInZone;
        const dayEndUTC = fromZonedTime(`${dayString} 23:59:59.999`, timezone);

        const bookingsSnapshot = await adminDb.collection('bookings')
            .where('consultantId', '==', consultantId)
            // Query a bit wider to be safe, filter precisely in memory
            .where('scheduledAt', '>=', dayStartUTC)
            .where('scheduledAt', '<=', dayEndUTC)
            .get();

        console.log(`[getAvailableSlots] Found ${bookingsSnapshot.size} existing bookings.`);

        const bookedIntervals = bookingsSnapshot.docs
            .map(doc => {
                const booking = doc.data();
                if (['cancelled', 'no-show'].includes(booking.status)) return null;
                return {
                    start: booking.scheduledAt.toDate(),
                    end: booking.endTime.toDate()
                };
            })
            .filter(Boolean) as { start: Date, end: Date }[];

        // 4. Generate all possible slots and filter conflicts
        const slots: { time: string, isAvailable: boolean }[] = [];

        // Parse start/end times in the timezone
        const [startH, startM] = startStr.split(':').map(Number);
        const [endH, endM] = endStr.split(':').map(Number);

        // Calculate absolute start/end times for the work shift
        // "YYYY-MM-DD HH:mm:00" in timezone -> converted to UTC
        let currentSlot = fromZonedTime(`${dayString} ${startStr}:00`, timezone);
        const workDayEnd = fromZonedTime(`${dayString} ${endStr}:00`, timezone);

        // Log the UTC range
        // console.log(`[getAvailableSlots] Generating slots from ${currentSlot.toISOString()} to ${workDayEnd.toISOString()}`);

        const now = new Date();

        while (addMinutes(currentSlot, durationMinutes) <= workDayEnd) {
            const slotEnd = addMinutes(currentSlot, durationMinutes);

            // Check for overlaps with bookings
            const listCollision = bookedIntervals.some(booking => {
                // Overlap logic: (StartA < EndB) and (EndA > StartB)
                return currentSlot < booking.end && slotEnd > booking.start;
            });

            // Also check if slot is in the past
            const isPast = currentSlot < now;

            // We return "HH:mm" in the CONSULTANT'S timezone (for display)
            // or maybe just the start time string provided?
            // Actually, we should probably just re-format currentSlot using timezone
            // But if we step by 30 mins, we might drift if not careful? No, addMinutes on UTC date is fine.

            // To get the display time "09:00", "09:30" back from currentSlot (which is UTC):
            const displayDate = toZonedTime(currentSlot, timezone);
            const timeStr = format(displayDate, 'HH:mm');

            slots.push({
                time: timeStr,
                isAvailable: !listCollision && !isPast
            });

            // Increment by 30 mins (standard slot interval)
            currentSlot = addMinutes(currentSlot, 30);
        }

        console.log(`[getAvailableSlots] Generated ${slots.length} slots (${slots.filter(s => s.isAvailable).length} available)`);
        return slots;

    } catch (error) {
        console.error('[getAvailableSlots] Error:', error);
        return [];
    }
}

/**
 * Get expert's availability schedule (for the availability management page)
 */
export async function getExpertAvailabilityAction(expertId: string): Promise<{
    availability: AvailabilitySlot[];
    bufferMinutes: number;
    timezone: string;
    error?: string;
}> {
    try {
        if (!expertId) {
            return { availability: [], bufferMinutes: 15, timezone: 'UTC', error: 'Expert ID required' };
        }

        const userDoc = await adminDb.collection('users').doc(expertId).get();
        if (!userDoc.exists) {
            return { availability: [], bufferMinutes: 15, timezone: 'UTC', error: 'User not found' };
        }

        const data = userDoc.data();
        const profile = data?.expertProfile || {};

        return {
            availability: profile.availability || [],
            bufferMinutes: profile.bufferMinutes || 15,
            timezone: profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        };
    } catch (error) {
        console.error('[getExpertAvailability] Error:', error);
        return { availability: [], bufferMinutes: 15, timezone: 'UTC', error: 'Failed to fetch availability' };
    }
}

/**
 * Set expert's availability schedule
 */
export async function setExpertAvailabilityAction(
    expertId: string,
    availability: AvailabilitySlot[],
    bufferMinutes: number = 15
): Promise<{ success: boolean; error?: string }> {
    try {
        if (!expertId) {
            return { success: false, error: 'Expert ID required' };
        }

        await adminDb.collection('users').doc(expertId).update({
            'expertProfile.availability': availability,
            'expertProfile.bufferMinutes': bufferMinutes,
            'expertProfile.timezone': Intl.DateTimeFormat().resolvedOptions().timeZone,
            updatedAt: new Date(),
        });

        console.log('[setExpertAvailability] Updated for:', expertId, 'Slots:', availability.length);
        return { success: true };
    } catch (error) {
        console.error('[setExpertAvailability] Error:', error);
        return { success: false, error: 'Failed to save availability' };
    }
}

