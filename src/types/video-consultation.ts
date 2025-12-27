'use client';

// ============================================
// Live Video Consultation Types
// ============================================

/**
 * Consultation status lifecycle
 */
export type ConsultationStatus =
    | 'scheduled'      // Booked but not started
    | 'waiting'        // Consultant is in waiting room
    | 'in-progress'    // Active call
    | 'completed'      // Ended normally
    | 'cancelled'      // Cancelled by either party
    | 'no-show';       // Client didn't join

/**
 * Consultation type/category
 */
export type ConsultationType =
    | 'one-on-one'     // Private consultation
    | 'group'          // Multiple participants
    | 'quick-call'     // Instant 15-min call
    | 'follow-up';     // Follow-up to previous

/**
 * Participant in a consultation
 */
export interface ConsultationParticipant {
    userId: string;
    displayName: string;
    photoURL?: string;
    role: 'host' | 'client' | 'observer';
    isConnected: boolean;
    isMuted: boolean;
    isVideoOn: boolean;
    isScreenSharing: boolean;
    joinedAt?: Date;
    connectionQuality: 'excellent' | 'good' | 'poor' | 'disconnected';
}

/**
 * Consultant/Expert profile
 */
export interface ConsultantProfile {
    userId: string;
    displayName: string;
    photoURL?: string;
    title: string;
    specialty: string[];
    bio: string;
    rating: number;
    totalConsultations: number;
    hourlyRate?: number;
    availability: AvailabilitySlot[];
    availabilityExceptions?: AvailabilityException[];
    timezone: string;
    badges: string[];
    responseTime: string; // e.g., "Usually responds within 2 hours"

    // Enhanced scheduling fields
    dateOverrides?: DateOverride[];      // Specific date blocks/overrides
    vacationPeriods?: VacationPeriod[];  // Extended time off periods
    bufferMinutes?: number;               // Minutes between consultations (default: 15)
    maxDailyConsultations?: number;       // Optional daily booking limit
    acceptingBookings?: boolean;          // Quick toggle to pause new bookings
}

/**
 * Exception to regular availability (e.g., day off, extra hours)
 */
export interface AvailabilityException {
    date: Date; // Specific date
    isAvailable: boolean; // true = extra slots, false = day off
    startTime?: string; // If available, override start
    endTime?: string;   // If available, override end
    reason?: string;
}

/**
 * Date-specific override for expert availability
 * More flexible than AvailabilityException - uses string dates for Firestore
 */
export interface DateOverride {
    date: string; // YYYY-MM-DD format for easy querying
    isBlocked: boolean; // true = day off/unavailable, false = custom hours
    customSlots?: { startTime: string; endTime: string }[]; // Override slots if not blocked
    reason?: string; // e.g., "Holiday", "Personal day", "Conference"
    createdAt?: Date;
}

/**
 * Vacation period for experts to block extended time off
 */
export interface VacationPeriod {
    id?: string;
    startDate: string; // YYYY-MM-DD
    endDate: string;   // YYYY-MM-DD
    reason?: string;   // e.g., "Summer vacation", "Medical leave"
    isActive: boolean; // Can be disabled without deleting
    createdAt?: Date;
}

/**
 * Availability time slot
 */
export interface AvailabilitySlot {
    dayOfWeek: number; // 0-6
    startTime: string; // "09:00"
    endTime: string;   // "17:00"
    isAvailable: boolean;
}

/**
 * Scheduled consultation
 */
export interface Consultation {
    id: string;
    type: ConsultationType;
    status: ConsultationStatus;

    // Participants
    consultantId: string;
    consultantName: string;
    consultantPhotoURL?: string;
    clientId: string;
    clientName: string;
    clientPhotoURL?: string;
    participants: ConsultationParticipant[];

    // Scheduling
    scheduledAt: Date;
    duration: number; // Minutes booked (alias: durationMinutes)
    durationMinutes?: number; // Alias for duration
    timezone: string;

    // Topic & Notes
    topic: string;
    description?: string;
    clientNotes?: string; // Pre-call notes from client
    consultantNotes?: string; // Private notes

    // Call details
    roomId?: string;
    startedAt?: Date;
    endedAt?: Date;
    actualDuration?: number;

    // Session tracking (NEW)
    actualStartTime?: Date;
    actualEndTime?: Date;
    actualDurationSeconds?: number;

    // Billing (NEW)
    packageType?: '15min' | '30min' | '45min' | '60min' | '120min';
    creditsCost?: number;
    paymentMethod?: 'credits' | 'card';
    paymentStatus?: 'pending' | 'paid' | 'refunded';

    // Recording & Summary
    isRecordingEnabled: boolean;
    recordingUrl?: string;
    aiSummary?: string;
    actionItems?: string[];

    // Feedback (Enhanced)
    rating?: number;
    feedback?: string;
    clientRating?: number;
    clientFeedback?: string;
    clientRatedAt?: Date;
    hostRating?: number;
    hostFeedback?: string;
    hostRatedAt?: Date;

    // Tracking (optional)
    peakParticipants?: number;
    handsRaisedCount?: number;
    reactionsCount?: number;
    cost?: number; // Credits spent
    connectionQualityAvg?: number;

    createdAt: Date;
    updatedAt: Date;
}

/**
 * Video call controls state
 */
export interface VideoCallControls {
    isMuted: boolean;
    isVideoOn: boolean;
    isScreenSharing: boolean;
    isRecording: boolean;
    isFullscreen: boolean;
    isPictureInPicture: boolean;
    showChat: boolean;
    showParticipants: boolean;
    virtualBackground: VirtualBackground | null;
}

/**
 * Virtual background options
 */
export interface VirtualBackground {
    type: 'blur' | 'image' | 'none';
    imageUrl?: string;
    blurIntensity?: number;
}

/**
 * Booking request
 */
export interface BookingRequest {
    consultantId: string;
    scheduledAt: Date;
    duration: number;
    type: ConsultationType;
    topic: string;
    description?: string;
    clientNotes?: string; // Preparation notes from client
    timezone: string;
    paymentMethod?: 'credits' | 'card';
    paymentDetails?: {
        paymentMethodId?: string;
    };
}

/**
 * Booking record in Firestore
 */
export interface Booking {
    id: string;
    consultantId: string;
    clientId: string;
    scheduledAt: Date;
    duration: number; // Minutes
    endTime: Date;    // Calculated end time for query efficiency
    status: ConsultationStatus;
    type: ConsultationType;
    createdAt: Date;
}

/**
 * Call quality metrics
 */
export interface CallQualityMetrics {
    latency: number;
    packetLoss: number;
    bitrate: number;
    frameRate: number;
    resolution: string;
}

// ============================================
// Virtual Background Presets
// ============================================

export const VIRTUAL_BACKGROUNDS: VirtualBackground[] = [
    { type: 'none' },
    { type: 'blur', blurIntensity: 10 },
    { type: 'blur', blurIntensity: 20 },
    { type: 'image', imageUrl: '/backgrounds/office.jpg' },
    { type: 'image', imageUrl: '/backgrounds/nature.jpg' },
    { type: 'image', imageUrl: '/backgrounds/abstract.jpg' },
];

// ============================================
// Duration Options
// ============================================

export const CONSULTATION_DURATIONS = [
    { value: 15, label: '15 min', description: 'Quick call' },
    { value: 30, label: '30 min', description: 'Standard' },
    { value: 45, label: '45 min', description: 'Extended' },
    { value: 60, label: '1 hour', description: 'Deep dive' },
];

// ============================================
// Status Colors & Labels
// ============================================

export const STATUS_CONFIG: Record<ConsultationStatus, { label: string; color: string; bgColor: string }> = {
    scheduled: { label: 'Scheduled', color: '#3B82F6', bgColor: 'rgba(59, 130, 246, 0.1)' },
    waiting: { label: 'Waiting', color: '#F59E0B', bgColor: 'rgba(245, 158, 11, 0.1)' },
    'in-progress': { label: 'In Progress', color: '#10B981', bgColor: 'rgba(16, 185, 129, 0.1)' },
    completed: { label: 'Completed', color: '#6B7280', bgColor: 'rgba(107, 114, 128, 0.1)' },
    cancelled: { label: 'Cancelled', color: '#EF4444', bgColor: 'rgba(239, 68, 68, 0.1)' },
    'no-show': { label: 'No Show', color: '#EF4444', bgColor: 'rgba(239, 68, 68, 0.1)' },
};

// ============================================
// Helper Functions
// ============================================

export function getTimeUntilConsultation(scheduledAt: Date): string {
    const now = new Date();
    const diff = scheduledAt.getTime() - now.getTime();

    if (diff < 0) return 'Started';

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `in ${days} day${days > 1 ? 's' : ''}`;
    if (hours > 0) return `in ${hours} hour${hours > 1 ? 's' : ''}`;
    if (minutes > 0) return `in ${minutes} min`;
    return 'Starting now';
}

export function formatConsultationTime(date: Date): string {
    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });
}

export function formatConsultationDate(date: Date): string {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';

    return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    });
}

export function canJoinConsultation(consultation: Consultation): boolean {
    const now = new Date();
    const scheduledTime = new Date(consultation.scheduledAt);
    const joinWindowStart = new Date(scheduledTime.getTime() - 5 * 60000); // 5 min before
    const joinWindowEnd = new Date(scheduledTime.getTime() + consultation.duration * 60000);

    return now >= joinWindowStart && now <= joinWindowEnd;
}

// ============================================
// Component Props
// ============================================

export interface VideoCallInterfaceProps {
    localParticipant: ConsultationParticipant;
    remoteParticipants: ConsultationParticipant[];
    controls: VideoCallControls;
    onToggleMute: () => void;
    onToggleVideo: () => void;
    onToggleScreenShare: () => void;
    onToggleRecording: () => void;
    onToggleFullscreen: () => void;
    onTogglePiP: () => void;
    onToggleChat: () => void;
    onEndCall: () => void;
    onChangeBackground: (bg: VirtualBackground) => void;
    duration: number; // Seconds
    quality?: CallQualityMetrics;
    isConnecting?: boolean;
}
