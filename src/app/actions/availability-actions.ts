'use server';

import { adminDb } from '@/firebase/admin';
import { ConsultantProfile, AvailabilitySlot, AvailabilityException, Booking, CONSULTATION_DURATIONS, DateOverride, VacationPeriod } from '@/types/video-consultation';
import { addMinutes, format, isSameDay, parse, startOfDay, endOfDay, isWithinInterval, parseISO } from 'date-fns';
// @ts-ignore
import { toZonedTime, fromZonedTime } from 'date-fns-tz';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/security/require-auth';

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
    idToken: string,
    availability: AvailabilitySlot[],
    timezone: string
) {
    // SECURITY: an expert can only change their own availability
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;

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
export async function addAvailabilityExceptionAction(idToken: string, exception: AvailabilityException) {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const userId = caller.uid;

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

        // Check if expert is accepting bookings
        if (profile.acceptingBookings === false) {
            console.log('[getAvailableSlots] Expert is not accepting bookings');
            return [];
        }

        const timezone = profile.timezone || 'UTC';

        // Default availability: Mon-Fri 9am-5pm if not configured
        const defaultAvailability: AvailabilitySlot[] = [
            { dayOfWeek: 1, startTime: '09:00', endTime: '17:00', isAvailable: true },
            { dayOfWeek: 2, startTime: '09:00', endTime: '17:00', isAvailable: true },
            { dayOfWeek: 3, startTime: '09:00', endTime: '17:00', isAvailable: true },
            { dayOfWeek: 4, startTime: '09:00', endTime: '17:00', isAvailable: true },
            { dayOfWeek: 5, startTime: '09:00', endTime: '17:00', isAvailable: true },
        ];

        const availability: AvailabilitySlot[] = profile.availability?.length > 0
            ? profile.availability
            : defaultAvailability;

        console.log(`[getAvailableSlots] Using ${profile.availability?.length > 0 ? 'configured' : 'default'} availability with ${availability.length} rules`);

        const exceptions: AvailabilityException[] = (profile.availabilityExceptions || []).map((e: any) => ({
            ...e,
            date: e.date.toDate()
        }));
        const dateOverrides: DateOverride[] = profile.dateOverrides || [];
        const vacationPeriods: VacationPeriod[] = profile.vacationPeriods || [];
        const bufferMinutes = profile.bufferMinutes || 15;

        // 2. Determine the "day of week" - handle serialization from client
        // When Date is passed via server action, it may be serialized as ISO string
        // We need to reconstruct the intended local date
        let dateToUse: Date;

        if (typeof inputDate === 'string') {
            // If it's a string (serialized), parse it
            dateToUse = new Date(inputDate);
        } else {
            dateToUse = inputDate;
        }

        // Extract the year, month, day from the Date object
        // Using UTC methods to avoid additional timezone shifts
        const targetYear = dateToUse.getFullYear();
        const targetMonth = dateToUse.getMonth();
        const targetDay = dateToUse.getDate();

        // Build the date string using local components
        const dayString = `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;

        console.log(`[getAvailableSlots] Target date string: ${dayString}`);

        // Get day of week from a fresh date object to avoid timezone issues
        const localDate = new Date(targetYear, targetMonth, targetDay);
        const dayOfWeek = localDate.getDay();

        console.log(`[getAvailableSlots] Date: ${dayString}, DayOfWeek: ${dayOfWeek} (0=Sun, 1=Mon...)`);

        const startOfDayInZone = fromZonedTime(`${dayString} 00:00:00`, timezone);

        console.log(`[getAvailableSlots] Date: ${dayString}, DayOfWeek (in ${timezone}): ${dayOfWeek}`);

        // Check for active vacation periods
        const isOnVacation = vacationPeriods.some(vp => {
            if (!vp.isActive) return false;
            const start = parseISO(vp.startDate);
            const end = parseISO(vp.endDate);
            const checkDate = parseISO(dayString);
            return checkDate >= start && checkDate <= end;
        });

        if (isOnVacation) {
            console.log('[getAvailableSlots] Expert is on vacation');
            return [];
        }

        // Check for date overrides (new system)
        const dateOverride = dateOverrides.find(d => d.date === dayString);
        if (dateOverride) {
            console.log(`[getAvailableSlots] Found date override: blocked=${dateOverride.isBlocked}`);
            if (dateOverride.isBlocked) return []; // Day is blocked

            // If not blocked and has custom slots, use those
            if (dateOverride.customSlots && dateOverride.customSlots.length > 0) {
                // Use custom slots for this day
                const allSlots: { time: string, isAvailable: boolean }[] = [];
                const now = new Date();

                for (const customSlot of dateOverride.customSlots) {
                    let currentSlot = fromZonedTime(`${dayString} ${customSlot.startTime}:00`, timezone);
                    const slotEnd = fromZonedTime(`${dayString} ${customSlot.endTime}:00`, timezone);

                    while (addMinutes(currentSlot, durationMinutes) <= slotEnd) {
                        const displayDate = toZonedTime(currentSlot, timezone);
                        const timeStr = format(displayDate, 'HH:mm');
                        const isPast = currentSlot < now;

                        allSlots.push({
                            time: timeStr,
                            isAvailable: !isPast
                        });

                        currentSlot = addMinutes(currentSlot, 30);
                    }
                }

                return allSlots;
            }
        }

        // Check for legacy exceptions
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
        const dayStartUTC = startOfDayInZone;
        const dayEndUTC = fromZonedTime(`${dayString} 23:59:59.999`, timezone);

        const bookingsSnapshot = await adminDb.collection('bookings')
            .where('consultantId', '==', consultantId)
            .where('scheduledAt', '>=', dayStartUTC)
            .where('scheduledAt', '<=', dayEndUTC)
            .get();

        console.log(`[getAvailableSlots] Found ${bookingsSnapshot.size} existing bookings.`);

        const bookedIntervals = bookingsSnapshot.docs
            .map(doc => {
                const booking = doc.data();
                if (['cancelled', 'no-show'].includes(booking.status)) return null;
                // Add buffer time to the booking end
                return {
                    start: booking.scheduledAt.toDate(),
                    end: addMinutes(booking.endTime.toDate(), bufferMinutes)
                };
            })
            .filter(Boolean) as { start: Date, end: Date }[];

        // 4. Generate all possible slots and filter conflicts
        const slots: { time: string, isAvailable: boolean }[] = [];

        const [startH, startM] = startStr.split(':').map(Number);
        const [endH, endM] = endStr.split(':').map(Number);

        let currentSlot = fromZonedTime(`${dayString} ${startStr}:00`, timezone);
        const workDayEnd = fromZonedTime(`${dayString} ${endStr}:00`, timezone);

        const now = new Date();

        while (addMinutes(currentSlot, durationMinutes) <= workDayEnd) {
            const slotEnd = addMinutes(currentSlot, durationMinutes);

            // Check for overlaps with bookings (including buffer)
            const hasCollision = bookedIntervals.some(booking => {
                return currentSlot < booking.end && slotEnd > booking.start;
            });

            // Also check if slot is in the past
            const isPast = currentSlot < now;

            const displayDate = toZonedTime(currentSlot, timezone);
            const timeStr = format(displayDate, 'HH:mm');

            slots.push({
                time: timeStr,
                isAvailable: !hasCollision && !isPast
            });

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
    dateOverrides: DateOverride[];
    vacationPeriods: VacationPeriod[];
    acceptingBookings: boolean;
    maxDailyConsultations?: number;
    error?: string;
}> {
    try {
        if (!expertId) {
            return {
                availability: [],
                bufferMinutes: 15,
                timezone: 'UTC',
                dateOverrides: [],
                vacationPeriods: [],
                acceptingBookings: true,
                error: 'Expert ID required'
            };
        }

        const userDoc = await adminDb.collection('users').doc(expertId).get();
        if (!userDoc.exists) {
            return {
                availability: [],
                bufferMinutes: 15,
                timezone: 'UTC',
                dateOverrides: [],
                vacationPeriods: [],
                acceptingBookings: true,
                error: 'User not found'
            };
        }

        const data = userDoc.data();
        const profile = data?.expertProfile || {};

        return {
            availability: profile.availability || [],
            bufferMinutes: profile.bufferMinutes || 15,
            timezone: profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
            dateOverrides: profile.dateOverrides || [],
            vacationPeriods: profile.vacationPeriods || [],
            acceptingBookings: profile.acceptingBookings !== false,
            maxDailyConsultations: profile.maxDailyConsultations,
        };
    } catch (error) {
        console.error('[getExpertAvailability] Error:', error);
        return {
            availability: [],
            bufferMinutes: 15,
            timezone: 'UTC',
            dateOverrides: [],
            vacationPeriods: [],
            acceptingBookings: true,
            error: 'Failed to fetch availability'
        };
    }
}

/**
 * Set expert's availability schedule
 */
export async function setExpertAvailabilityAction(
    idToken: string,
    availability: AvailabilitySlot[],
    bufferMinutes: number = 15
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const expertId = caller.uid;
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
        revalidatePath('/expert-availability');
        return { success: true };
    } catch (error) {
        console.error('[setExpertAvailability] Error:', error);
        return { success: false, error: 'Failed to save availability' };
    }
}

// ============================================
// Date Override Actions
// ============================================

/**
 * Add or update a date override for an expert
 */
export async function addDateOverrideAction(
    idToken: string,
    override: DateOverride
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const expertId = caller.uid;
    try {
        if (!expertId) {
            return { success: false, error: 'Expert ID required' };
        }

        const userRef = adminDb.collection('users').doc(expertId);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return { success: false, error: 'User not found' };
        }

        const data = userDoc.data();
        const profile = data?.expertProfile || {};
        let dateOverrides: DateOverride[] = profile.dateOverrides || [];

        // Remove existing override for this date if present
        dateOverrides = dateOverrides.filter(d => d.date !== override.date);

        // Add the new override
        dateOverrides.push({
            ...override,
            createdAt: new Date()
        });

        await userRef.update({
            'expertProfile.dateOverrides': dateOverrides,
            updatedAt: new Date()
        });

        console.log('[addDateOverride] Added override for:', override.date);
        revalidatePath('/expert-availability');
        return { success: true };
    } catch (error) {
        console.error('[addDateOverride] Error:', error);
        return { success: false, error: 'Failed to add date override' };
    }
}

/**
 * Remove a date override
 */
export async function removeDateOverrideAction(
    idToken: string,
    date: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const expertId = caller.uid;
    try {
        if (!expertId) {
            return { success: false, error: 'Expert ID required' };
        }

        const userRef = adminDb.collection('users').doc(expertId);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return { success: false, error: 'User not found' };
        }

        const data = userDoc.data();
        const profile = data?.expertProfile || {};
        let dateOverrides: DateOverride[] = profile.dateOverrides || [];

        // Remove the override for this date
        dateOverrides = dateOverrides.filter(d => d.date !== date);

        await userRef.update({
            'expertProfile.dateOverrides': dateOverrides,
            updatedAt: new Date()
        });

        console.log('[removeDateOverride] Removed override for:', date);
        revalidatePath('/expert-availability');
        return { success: true };
    } catch (error) {
        console.error('[removeDateOverride] Error:', error);
        return { success: false, error: 'Failed to remove date override' };
    }
}

// ============================================
// Vacation Mode Actions
// ============================================

/**
 * Add a vacation period
 */
export async function addVacationPeriodAction(
    idToken: string,
    vacation: Omit<VacationPeriod, 'id' | 'createdAt'>
): Promise<{ success: boolean; vacationId?: string; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const expertId = caller.uid;
    try {
        if (!expertId) {
            return { success: false, error: 'Expert ID required' };
        }

        const userRef = adminDb.collection('users').doc(expertId);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return { success: false, error: 'User not found' };
        }

        const data = userDoc.data();
        const profile = data?.expertProfile || {};
        const vacationPeriods: VacationPeriod[] = profile.vacationPeriods || [];

        const newVacation: VacationPeriod = {
            id: `vac_${Date.now()}`,
            ...vacation,
            isActive: true,
            createdAt: new Date()
        };

        vacationPeriods.push(newVacation);

        await userRef.update({
            'expertProfile.vacationPeriods': vacationPeriods,
            updatedAt: new Date()
        });

        console.log('[addVacationPeriod] Added vacation:', newVacation.id);
        revalidatePath('/expert-availability');
        return { success: true, vacationId: newVacation.id };
    } catch (error) {
        console.error('[addVacationPeriod] Error:', error);
        return { success: false, error: 'Failed to add vacation period' };
    }
}

/**
 * Update a vacation period (e.g., toggle active status)
 */
export async function updateVacationPeriodAction(
    idToken: string,
    vacationId: string,
    updates: Partial<VacationPeriod>
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const expertId = caller.uid;
    try {
        if (!expertId || !vacationId) {
            return { success: false, error: 'Expert ID and Vacation ID required' };
        }

        const userRef = adminDb.collection('users').doc(expertId);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return { success: false, error: 'User not found' };
        }

        const data = userDoc.data();
        const profile = data?.expertProfile || {};
        let vacationPeriods: VacationPeriod[] = profile.vacationPeriods || [];

        // Find and update the vacation
        vacationPeriods = vacationPeriods.map(vp =>
            vp.id === vacationId ? { ...vp, ...updates } : vp
        );

        await userRef.update({
            'expertProfile.vacationPeriods': vacationPeriods,
            updatedAt: new Date()
        });

        console.log('[updateVacationPeriod] Updated vacation:', vacationId);
        revalidatePath('/expert-availability');
        return { success: true };
    } catch (error) {
        console.error('[updateVacationPeriod] Error:', error);
        return { success: false, error: 'Failed to update vacation period' };
    }
}

/**
 * Remove a vacation period
 */
export async function removeVacationPeriodAction(
    idToken: string,
    vacationId: string
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const expertId = caller.uid;
    try {
        if (!expertId || !vacationId) {
            return { success: false, error: 'Expert ID and Vacation ID required' };
        }

        const userRef = adminDb.collection('users').doc(expertId);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return { success: false, error: 'User not found' };
        }

        const data = userDoc.data();
        const profile = data?.expertProfile || {};
        let vacationPeriods: VacationPeriod[] = profile.vacationPeriods || [];

        // Remove the vacation
        vacationPeriods = vacationPeriods.filter(vp => vp.id !== vacationId);

        await userRef.update({
            'expertProfile.vacationPeriods': vacationPeriods,
            updatedAt: new Date()
        });

        console.log('[removeVacationPeriod] Removed vacation:', vacationId);
        revalidatePath('/expert-availability');
        return { success: true };
    } catch (error) {
        console.error('[removeVacationPeriod] Error:', error);
        return { success: false, error: 'Failed to remove vacation period' };
    }
}

// ============================================
// Booking Settings Actions
// ============================================

/**
 * Toggle accepting bookings on/off
 */
export async function toggleAcceptingBookingsAction(
    idToken: string,
    accepting: boolean
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const expertId = caller.uid;
    try {
        if (!expertId) {
            return { success: false, error: 'Expert ID required' };
        }

        await adminDb.collection('users').doc(expertId).update({
            'expertProfile.acceptingBookings': accepting,
            updatedAt: new Date()
        });

        console.log('[toggleAcceptingBookings] Set to:', accepting);
        revalidatePath('/expert-availability');
        revalidatePath('/video-consultations');
        return { success: true };
    } catch (error) {
        console.error('[toggleAcceptingBookings] Error:', error);
        return { success: false, error: 'Failed to update booking status' };
    }
}

/**
 * Update buffer time between consultations
 */
export async function updateBufferTimeAction(
    idToken: string,
    bufferMinutes: number
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const expertId = caller.uid;
    try {
        if (!expertId) {
            return { success: false, error: 'Expert ID required' };
        }

        // Validate buffer time
        if (bufferMinutes < 0 || bufferMinutes > 60) {
            return { success: false, error: 'Buffer time must be between 0 and 60 minutes' };
        }

        await adminDb.collection('users').doc(expertId).update({
            'expertProfile.bufferMinutes': bufferMinutes,
            updatedAt: new Date()
        });

        console.log('[updateBufferTime] Set to:', bufferMinutes, 'minutes');
        revalidatePath('/expert-availability');
        return { success: true };
    } catch (error) {
        console.error('[updateBufferTime] Error:', error);
        return { success: false, error: 'Failed to update buffer time' };
    }
}

/**
 * Set maximum daily consultations limit
 */
export async function setMaxDailyConsultationsAction(
    idToken: string,
    maxConsultations: number | null
): Promise<{ success: boolean; error?: string }> {
    const caller = await requireUser(idToken);
    if ('error' in caller) return { success: false, error: caller.error };
    const expertId = caller.uid;
    try {
        if (!expertId) {
            return { success: false, error: 'Expert ID required' };
        }

        await adminDb.collection('users').doc(expertId).update({
            'expertProfile.maxDailyConsultations': maxConsultations,
            updatedAt: new Date()
        });

        console.log('[setMaxDailyConsultations] Set to:', maxConsultations);
        revalidatePath('/expert-availability');
        return { success: true };
    } catch (error) {
        console.error('[setMaxDailyConsultations] Error:', error);
        return { success: false, error: 'Failed to update daily limit' };
    }
}


