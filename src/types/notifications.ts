'use client';

// ============================================
// Notification Types
// ============================================

export type NotificationType =
    | 'stream_live'      // Someone you follow went live
    | 'stream_reminder'  // Stream you registered for is starting soon
    | 'consultation_booked'    // New booking
    | 'consultation_reminder'  // Session starting soon
    | 'consultation_cancelled' // Session cancelled
    | 'consultation_rescheduled' // Session rescheduled
    | 'credit_earned'     // Earned credits
    | 'credit_low'        // Low credit balance warning
    | 'credit_expiring'   // Credits expiring soon
    | 'credit_refund'     // Credit refund processed
    | 'achievement'       // Unlocked achievement
    | 'follow'           // New follower
    | 'like'             // Content liked
    | 'comment'          // New comment
    | 'mention'          // Mentioned in post
    | 'message'          // Direct message
    | 'system'           // System announcement
    | 'course_update'    // Course you're enrolled in updated
    | 'course_complete'  // Course completed
    | 'badge_earned'    // New badge earned
    | 'room_invite';    // Invited to a live room

export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Notification {
    id: string;
    type: NotificationType;
    priority: NotificationPriority;
    title: string;
    message: string;
    timestamp: Date;
    isRead: boolean;
    isArchived: boolean;

    // Optional data
    actorId?: string;
    actorName?: string;
    actorPhotoURL?: string;
    targetId?: string;
    targetType?: string;
    actionUrl?: string;
    imageUrl?: string;

    // Grouping
    groupKey?: string;
    groupCount?: number;
}

export interface NotificationPreferences {
    email: {
        enabled: boolean;
        digest: 'instant' | 'daily' | 'weekly' | 'never';
        types: NotificationType[];
    };
    push: {
        enabled: boolean;
        types: NotificationType[];
    };
    inApp: {
        enabled: boolean;
        sound: boolean;
        types: NotificationType[];
    };
}

export interface NotificationGroup {
    key: string;
    type: NotificationType;
    notifications: Notification[];
    latestTimestamp: Date;
    isRead: boolean;
}

// ============================================
// Notification Config
// ============================================

export const NOTIFICATION_CONFIG: Record<NotificationType, {
    icon: string;
    color: string;
    defaultTitle: string;
}> = {
    stream_live: { icon: '🔴', color: '#EF4444', defaultTitle: 'Going Live!' },
    stream_reminder: { icon: '⏰', color: '#F59E0B', defaultTitle: 'Stream Starting Soon' },
    consultation_booked: { icon: '📅', color: '#8B5CF6', defaultTitle: 'New Booking' },
    consultation_reminder: { icon: '🎥', color: '#3B82F6', defaultTitle: 'Session Starting' },
    consultation_cancelled: { icon: '❌', color: '#EF4444', defaultTitle: 'Session Cancelled' },
    consultation_rescheduled: { icon: '📆', color: '#F59E0B', defaultTitle: 'Session Rescheduled' },
    credit_earned: { icon: '💰', color: '#10B981', defaultTitle: 'Credits Earned!' },
    credit_low: { icon: '⚠️', color: '#F59E0B', defaultTitle: 'Low Balance' },
    credit_expiring: { icon: '⏳', color: '#F97316', defaultTitle: 'Credits Expiring' },
    credit_refund: { icon: '💸', color: '#10B981', defaultTitle: 'Credit Refund' },
    achievement: { icon: '🏆', color: '#FBBF24', defaultTitle: 'Achievement Unlocked!' },
    follow: { icon: '👤', color: '#8B5CF6', defaultTitle: 'New Follower' },
    like: { icon: '❤️', color: '#EC4899', defaultTitle: 'Liked' },
    comment: { icon: '💬', color: '#3B82F6', defaultTitle: 'New Comment' },
    mention: { icon: '@', color: '#6366F1', defaultTitle: 'You were mentioned' },
    message: { icon: '✉️', color: '#14B8A6', defaultTitle: 'New Message' },
    system: { icon: '📢', color: '#6B7280', defaultTitle: 'Announcement' },
    course_update: { icon: '📚', color: '#8B5CF6', defaultTitle: 'Course Updated' },
    course_complete: { icon: '🎓', color: '#10B981', defaultTitle: 'Course Complete!' },
    badge_earned: { icon: '🎖️', color: '#F59E0B', defaultTitle: 'Badge Earned!' },
    room_invite: { icon: '🎙️', color: '#10B981', defaultTitle: 'Room Invite' },
};

// ============================================
// Helper Functions
// ============================================

export function getNotificationConfig(type: NotificationType) {
    return NOTIFICATION_CONFIG[type];
}

export function formatNotificationTime(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
}

export function groupNotifications(notifications: Notification[]): NotificationGroup[] {
    const groups = new Map<string, Notification[]>();

    notifications.forEach(n => {
        const key = n.groupKey || n.id;
        if (!groups.has(key)) {
            groups.set(key, []);
        }
        groups.get(key)!.push(n);
    });

    return Array.from(groups.entries()).map(([key, notifs]) => ({
        key,
        type: notifs[0].type,
        notifications: notifs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()),
        latestTimestamp: notifs.reduce((max, n) => n.timestamp > max ? n.timestamp : max, notifs[0].timestamp),
        isRead: notifs.every(n => n.isRead),
    })).sort((a, b) => b.latestTimestamp.getTime() - a.latestTimestamp.getTime());
}

export function getUnreadCount(notifications: Notification[]): number {
    return notifications.filter(n => !n.isRead && !n.isArchived).length;
}
