'use client';

// ============================================
// Live Rooms Types - Audio Rooms (Clubhouse-style)
// ============================================

/**
 * Room status
 */
export type RoomStatus = 'scheduled' | 'live' | 'ended' | 'cancelled';

/**
 * Participant role in room
 */
export type ParticipantRole = 'host' | 'speaker' | 'listener';

/**
 * Room visibility
 */
export type RoomVisibility = 'public' | 'invite_only';

/**
 * Room category/topic
 */
export interface RoomCategory {
    id: string;
    name: string;
    emoji: string;
    color: string;
}

/**
 * Room participant
 */
export interface RoomParticipant {
    userId: string;
    displayName: string;
    photoURL?: string;
    role: ParticipantRole;
    isMuted: boolean;
    isSpeaking: boolean;
    speakingIntensity: number; // 0-1 for audio visualization
    hasRaisedHand: boolean;
    handRaisedAt?: Date;
    joinedAt: Date;
    isHost: boolean;
    badges?: string[];
    /** True when this speaker has their camera on (podcast/panel video tile) */
    isCameraOn?: boolean;
}

/**
 * Live room
 */
export interface LiveRoom {
    id: string;
    title: string;
    description?: string;
    category?: RoomCategory;
    status: RoomStatus;
    visibility: RoomVisibility;
    hostId: string;
    hostName: string;
    hostPhotoURL?: string;
    coHosts: string[];
    speakers: RoomParticipant[];
    listeners: RoomParticipant[];
    totalParticipants: number;
    maxParticipants: number; // Max 20
    scheduledFor?: Date;
    startedAt?: Date;
    endedAt?: Date;
    createdAt: Date;
    isRecording: boolean;
    tags: string[];
    // Access control
    invitedUsers: string[];  // User IDs allowed to join invite-only rooms
    bannedUsers: string[];   // User IDs banned from rejoining
    joinRequests?: JoinRequest[]; // Pending join requests for private rooms
    // Engagement metrics
    peakParticipants: number;
    handsRaisedCount: number;
    reactionsCount: number;
    // Shared "stage" content everyone sees (PDF / screen share)
    stage?: RoomStage;
    // Studio branding (accent color, logo) set by the host/moderators
    branding?: RoomBranding;
    /** 'stream' = a Live Stream: the host broadcasts camera/screen to viewers. Absent = a regular room. */
    format?: 'room' | 'stream';
    /** Live Stream category id (see STREAM_CATEGORIES in types/live) */
    streamCategory?: string;
    /** Live Stream picture shape: 'auto' follows the host's camera, or vertical / horizontal */
    streamLayout?: 'auto' | 'vertical' | 'horizontal';
    /** Everyone who joined (unique), for the stream recap */
    viewerIds?: string[];
    /** Most viewers watching at the same time */
    peakViewers?: number;
    /** Why it ended, e.g. 'host_left' when the host disconnected */
    endedReason?: string;
    /** Last heartbeat from the stream host's page */
    hostLastSeenAt?: Date;
}

// ============================================
// Room Branding (studio)
// ============================================

export interface RoomBranding {
    /** Hex accent color, e.g. "#10B981" — themes avatar rings, the board, badges */
    accentColor?: string;
    /** Logo image shown in the room + board header */
    logoUrl?: string;
}

/** Curated accent swatches for the branding studio */
export const BRANDING_ACCENT_PRESETS = [
    '#10B981', '#6366F1', '#EC4899', '#F59E0B',
    '#0EA5E9', '#8B5CF6', '#EF4444', '#14B8A6',
];

/** Validate a "#RRGGBB" hex string */
export function isHexColor(v: string): boolean {
    return /^#[0-9a-fA-F]{6}$/.test(v);
}

// ============================================
// Shared Stage (PDF sharing / screen sharing)
// ============================================

/**
 * What is currently on the shared stage.
 * - `none`   → nothing shared (default)
 * - `pdf`    → a PDF everyone views, page-synced by the presenter
 * - `screen` → the presenter's screen (video flows over WebRTC; announced here)
 */
export type RoomStageKind = 'none' | 'pdf' | 'screen' | 'whiteboard';

export interface RoomStage {
    kind: RoomStageKind;
    /** UID of the participant presenting */
    ownerId: string;
    ownerName: string;
    /** PDF fields (kind === 'pdf') */
    pdfUrl?: string;
    pdfName?: string;
    pdfPage?: number;
    updatedAt?: Date;
}

/** Max PDF upload size for the shared stage, in MB */
export const STAGE_PDF_MAX_SIZE_MB = 25;

/** A file shared to the room (currently PDFs). Logged at rooms/{id}/files. */
export interface RoomFile {
    id: string;
    name: string;
    url: string;
    uploadedBy: string;
    uploadedByName: string;
    uploadedAt: Date;
}

// ============================================
// Whiteboard (collaborative canvas)
// ============================================

export type WhiteboardTool = 'pen' | 'eraser';

/** A point in normalized 0..1 canvas coordinates (resolution-independent). */
export interface WhiteboardPoint {
    x: number;
    y: number;
}

/**
 * One drawn stroke. Streamed live over RTDB at
 * `rooms/{roomId}/whiteboard/strokes/{strokeId}`.
 */
export interface WhiteboardStroke {
    id: string;
    authorId: string;
    tool: WhiteboardTool;
    color: string;
    /** Line width in CSS pixels at render time */
    width: number;
    points: WhiteboardPoint[];
    /** ms epoch — used to order strokes deterministically across clients */
    createdAt: number;
}

/** Palette offered in the whiteboard toolbar */
export const WHITEBOARD_COLORS = ['#111827', '#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6'];
export const WHITEBOARD_WIDTHS = [2, 4, 8];

/**
 * Room reaction type
 */
export interface RoomReaction {
    id: string;
    userId: string;
    emoji: string;
    timestamp: Date;
}

/**
 * Hand raise request
 */
export interface HandRaise {
    userId: string;
    displayName: string;
    photoURL?: string;
    raisedAt: Date;
    topic?: string; // What they want to speak about
}

/**
 * Join request for private rooms
 */
export interface JoinRequest {
    userId: string;
    displayName: string;
    photoURL?: string;
    requestedAt: Date;
    status: 'pending' | 'approved' | 'denied';
}

/**
 * Room creation form data
 */
export interface CreateRoomData {
    title: string;
    description?: string;
    categoryId?: string;
    visibility: RoomVisibility;
    invitedUsers?: string[];  // Initial invites for invite-only rooms
    scheduledFor?: Date;
    maxParticipants?: number; // Default: 20, max: 20
    tags: string[];
    allowRecording: boolean;
    /** 'stream' creates a Live Stream (see LiveRoom.format) */
    format?: 'room' | 'stream';
    streamCategory?: string;
    streamLayout?: 'auto' | 'vertical' | 'horizontal';
}

// ============================================
// Moderation Types
// ============================================

/**
 * Moderation action types
 */
export type ModerationAction = 'muted' | 'demoted' | 'kicked' | 'banned' | 'assigned_moderator' | 'removed_moderator';

/**
 * Moderation reason presets
 */
export type ModerationReason =
    | 'disruptive_behavior'
    | 'inappropriate_content'
    | 'spam'
    | 'harassment'
    | 'off_topic'
    | 'other';

/**
 * Moderation log entry for audit trail
 */
export interface ModerationLogEntry {
    id: string;
    roomId: string;
    moderatorId: string;
    moderatorName: string;
    targetUserId: string;
    targetUserName: string;
    action: ModerationAction;
    reason: ModerationReason;
    customNote?: string;
    timestamp: Date;
}

/**
 * Moderation reason options for UI
 */
export const MODERATION_REASONS: { value: ModerationReason; label: string }[] = [
    { value: 'disruptive_behavior', label: 'Disruptive Behavior' },
    { value: 'inappropriate_content', label: 'Inappropriate Content' },
    { value: 'spam', label: 'Spam' },
    { value: 'harassment', label: 'Harassment' },
    { value: 'off_topic', label: 'Off-Topic' },
    { value: 'other', label: 'Other' },
];

// ============================================
// Room Invites
// ============================================

/**
 * Room invite status
 */
export type InviteStatus = 'pending' | 'accepted' | 'declined' | 'expired';

/**
 * Room invite record
 */
export interface RoomInvite {
    id: string;
    roomId: string;
    roomTitle: string;
    inviterId: string;
    inviterName: string;
    inviteeId: string;
    inviteeName: string;
    status: InviteStatus;
    createdAt: Date;
    expiresAt: Date;
}

/**
 * Room controls state
 */
export interface RoomControlsState {
    isMuted: boolean;
    isDeafened: boolean;
    isHandRaised: boolean;
    isRecording: boolean;
    showReactions: boolean;
    showParticipants: boolean;
    showChat: boolean;
    showPolls: boolean;
    showRecommendations: boolean;
}

// ============================================
// Live Polls
// ============================================

/**
 * A single selectable option within a poll.
 */
export interface RoomPollOption {
    id: string;
    text: string;
    votes: number;
}

/**
 * Poll lifecycle status
 */
export type RoomPollStatus = 'open' | 'closed';

/**
 * A live poll shown to everyone in the room.
 * Stored at `rooms/{roomId}/polls/{pollId}`.
 */
export interface RoomPoll {
    id: string;
    question: string;
    options: RoomPollOption[];
    createdBy: string;
    createdByName: string;
    createdAt: Date;
    status: RoomPollStatus;
    totalVotes: number;
    /** Map of userId -> chosen optionId (prevents double-voting, powers "your pick" UI) */
    voters: Record<string, string>;
}

/** Min / max options a poll may have */
export const POLL_MIN_OPTIONS = 2;
export const POLL_MAX_OPTIONS = 5;
export const POLL_MAX_QUESTION_LENGTH = 140;
export const POLL_MAX_OPTION_LENGTH = 80;

// ============================================
// Recommendations Board (internal codename: "prescriptions")
// ============================================

export type RecommendationKind = 'product' | 'link';

/** Payload for pinning a new item (shared by the action and the add dialog). */
export type PinRecommendationPayload =
    | { kind: 'product'; productId: string; note?: string }
    | { kind: 'link'; url: string; title: string; thumbnailUrl?: string; note?: string };

/**
 * A recommended item pinned to a room's board by the host or a moderator.
 * Stored at `rooms/{roomId}/recommendations/{recId}` and streamed live; persists
 * into the room recap after the room ends.
 */
export interface RoomRecommendation {
    id: string;
    roomId: string;
    roomTitle: string;          // denormalized for the presenter roll-up
    kind: RecommendationKind;

    // Display fields (denormalized so a card renders with no extra fetches)
    title: string;
    thumbnailUrl?: string;
    note?: string;              // the presenter's short pitch

    // kind === 'product'
    productId?: string;
    price?: number;

    // where "Open" goes: external URL, or /shop/products/{id} for products
    url: string;

    // provenance
    pinnedBy: string;
    pinnedByName: string;
    pinnedByRole: 'host' | 'moderator';
    pinnedAt: Date;

    clickCount: number;
}

/**
 * One podcast's worth of a presenter's recommendations, for the cross-room roll-up
 * ("everything this person recommended across all their podcasts").
 */
export interface PresenterPodcastRecommendations {
    roomId: string;
    roomTitle: string;
    latestAt: Date;
    items: RoomRecommendation[];
}

/**
 * Public-facing label. Internal codename is "prescriptions", but a medical-sounding
 * label carries compliance risk for a wellness brand — change the wording HERE only.
 */
export const RECOMMENDATIONS_LABEL = 'Recommendations';
export const RECOMMENDATIONS_DISCLAIMER = 'Shared by the host. Not professional advice.';
export const ROOM_MAX_RECOMMENDATIONS = 30;
export const RECOMMENDATION_MAX_TITLE_LENGTH = 100;
export const RECOMMENDATION_MAX_NOTE_LENGTH = 200;

// ============================================
// Room Categories/Topics
// ============================================

export const ROOM_CATEGORIES: RoomCategory[] = [
    { id: 'general', name: 'General', emoji: '💬', color: '#6366F1' },
    { id: 'ama', name: 'AMA', emoji: '❓', color: '#8B5CF6' },
    { id: 'workshop', name: 'Workshop', emoji: '🎓', color: '#06B6D4' },
    { id: 'networking', name: 'Networking', emoji: '🤝', color: '#10B981' },
    { id: 'discussion', name: 'Discussion', emoji: '🗣️', color: '#F59E0B' },
    { id: 'celebration', name: 'Celebration', emoji: '🎉', color: '#EC4899' },
    { id: 'support', name: 'Support', emoji: '💪', color: '#EF4444' },
    { id: 'learning', name: 'Learning', emoji: '📚', color: '#3B82F6' },
];

// ============================================
// Reaction Emojis
// ============================================

export const ROOM_REACTIONS = [
    { emoji: '👏', label: 'Clap' },
    { emoji: '🔥', label: 'Fire' },
    { emoji: '❤️', label: 'Love' },
    { emoji: '💯', label: '100' },
    { emoji: '🎉', label: 'Party' },
    { emoji: '🤔', label: 'Think' },
    { emoji: '👍', label: 'Thumbs Up' },
    { emoji: '✨', label: 'Sparkle' },
];

// ============================================
// Default Room Settings
// ============================================

export const ROOM_MAX_PARTICIPANTS = 20;

export const DEFAULT_ROOM_SETTINGS: Partial<CreateRoomData> = {
    visibility: 'public',
    maxParticipants: ROOM_MAX_PARTICIPANTS,
    tags: [],
    allowRecording: false,
};

// ============================================
// Helper Functions
// ============================================

export function getRoomStatusLabel(status: RoomStatus): string {
    switch (status) {
        case 'scheduled': return 'Scheduled';
        case 'live': return 'Live Now';
        case 'ended': return 'Ended';
        case 'cancelled': return 'Cancelled';
        default: return status;
    }
}

export function getRoomStatusColor(status: RoomStatus): string {
    switch (status) {
        case 'scheduled': return '#F59E0B';
        case 'live': return '#10B981';
        case 'ended': return '#6B7280';
        case 'cancelled': return '#EF4444';
        default: return '#6B7280';
    }
}

export function formatDuration(startedAt: Date): string {
    const now = new Date();
    const diff = Math.floor((now.getTime() - startedAt.getTime()) / 1000);

    if (diff < 60) return `${diff}s`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    const hours = Math.floor(diff / 3600);
    const mins = Math.floor((diff % 3600) / 60);
    return `${hours}h ${mins}m`;
}
