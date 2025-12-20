'use client';

// ============================================
// Live Streaming Types
// ============================================

/**
 * Stream status
 */
export type StreamStatus =
    | 'scheduled'    // Upcoming stream
    | 'live'         // Currently broadcasting
    | 'ended'        // Stream finished
    | 'cancelled';   // Stream cancelled

/**
 * Stream category
 */
export type StreamCategory =
    | 'workshop'     // Educational workshop
    | 'demo'         // Product demo
    | 'ama'          // Ask Me Anything
    | 'tutorial'     // Step-by-step tutorial
    | 'announcement' // Important announcement
    | 'casual'       // Casual chat
    | 'interview'    // Guest interview
    | 'panel';       // Panel discussion

/**
 * Viewer reaction
 */
export type StreamReaction = '❤️' | '🔥' | '👏' | '🚀' | '💡' | '🎉';

/**
 * Stream viewer
 */
export interface StreamViewer {
    id: string;
    displayName: string;
    photoURL?: string;
    role: 'viewer' | 'moderator' | 'vip';
    joinedAt: Date;
    isMuted?: boolean;
    isBanned?: boolean;
}

/**
 * Stream host/broadcaster
 */
export interface StreamHost {
    userId: string;
    displayName: string;
    photoURL?: string;
    title?: string;
    followers: number;
    isVerified: boolean;
}

/**
 * Chat message
 */
export interface StreamChatMessage {
    id: string;
    userId: string;
    displayName: string;
    photoURL?: string;
    content: string;
    timestamp: Date;
    type: 'message' | 'system' | 'tip' | 'question';
    isPinned?: boolean;
    isHighlighted?: boolean;
    reaction?: StreamReaction;
}

/**
 * Scheduled stream
 */
export interface ScheduledStream {
    id: string;
    title: string;
    description: string;
    thumbnail?: string;
    category: StreamCategory;
    host: StreamHost;
    scheduledAt: Date;
    estimatedDuration: number; // Minutes
    isRecordingEnabled: boolean;
    requiresPassword?: boolean;
    maxViewers?: number;
    tags: string[];
    createdAt: Date;
}

/**
 * Live stream
 */
export interface LiveStream {
    id: string;
    title: string;
    description: string;
    thumbnail?: string;
    category: StreamCategory;
    status: StreamStatus;
    host: StreamHost;
    coHosts: StreamHost[];

    // Timing
    scheduledAt?: Date;
    startedAt?: Date;
    endedAt?: Date;

    // Stats
    viewerCount: number;
    peakViewers: number;
    totalViews: number;
    likes: number;

    // Settings
    isRecordingEnabled: boolean;
    recordingUrl?: string;
    isPublic: boolean;
    chatEnabled: boolean;
    reactionsEnabled: boolean;

    // Streaming
    rtmpUrl?: string;
    hlsUrl?: string;
    quality: 'auto' | '1080p' | '720p' | '480p';

    tags: string[];
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Stream controls for broadcaster
 */
export interface BroadcastControls {
    isMuted: boolean;
    isCameraOn: boolean;
    isScreenSharing: boolean;
    isRecording: boolean;
    isChatVisible: boolean;
    isViewerListVisible: boolean;
    quality: LiveStream['quality'];
}

/**
 * Stream analytics
 */
export interface StreamAnalytics {
    streamId: string;
    duration: number; // Seconds
    uniqueViewers: number;
    peakConcurrentViewers: number;
    averageWatchTime: number; // Seconds
    totalChatMessages: number;
    totalReactions: number;
    viewerRetention: number[]; // Percentage at each interval
    topMoments: { timestamp: number; viewerCount: number }[];
}

// ============================================
// Stream Categories Config
// ============================================

export const STREAM_CATEGORIES: {
    id: StreamCategory;
    label: string;
    icon: string;
    color: string;
}[] = [
        { id: 'workshop', label: 'Workshop', icon: '🎓', color: '#8B5CF6' },
        { id: 'demo', label: 'Demo', icon: '🎬', color: '#3B82F6' },
        { id: 'ama', label: 'AMA', icon: '❓', color: '#EC4899' },
        { id: 'tutorial', label: 'Tutorial', icon: '📚', color: '#10B981' },
        { id: 'announcement', label: 'Announcement', icon: '📢', color: '#F59E0B' },
        { id: 'casual', label: 'Casual', icon: '💬', color: '#6366F1' },
        { id: 'interview', label: 'Interview', icon: '🎙️', color: '#EF4444' },
        { id: 'panel', label: 'Panel', icon: '👥', color: '#14B8A6' },
    ];

// ============================================
// Reactions
// ============================================

export const STREAM_REACTIONS: StreamReaction[] = ['❤️', '🔥', '👏', '🚀', '💡', '🎉'];

// ============================================
// Helper Functions
// ============================================

export function formatViewerCount(count: number): string {
    if (count >= 1000000) {
        return `${(count / 1000000).toFixed(1)}M`;
    }
    if (count >= 1000) {
        return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
}

export function formatStreamDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

export function getCategoryConfig(category: StreamCategory) {
    return STREAM_CATEGORIES.find(c => c.id === category) || STREAM_CATEGORIES[0];
}

export function getRelativeTime(date: Date): string {
    const now = new Date();
    const diff = date.getTime() - now.getTime();
    const absDiff = Math.abs(diff);

    if (absDiff < 60000) return 'Just now';
    if (absDiff < 3600000) return `${Math.floor(absDiff / 60000)}m ${diff > 0 ? 'left' : 'ago'}`;
    if (absDiff < 86400000) return `${Math.floor(absDiff / 3600000)}h ${diff > 0 ? 'left' : 'ago'}`;
    return `${Math.floor(absDiff / 86400000)}d ${diff > 0 ? 'left' : 'ago'}`;
}
