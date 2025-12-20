'use client';

import { useState, useEffect } from 'react';
import {
    Notification,
    NotificationType,
    getNotificationConfig,
    formatNotificationTime,
    getUnreadCount,
    NOTIFICATION_CONFIG,
} from '@/types/notifications';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
    Bell,
    Check,
    CheckCheck,
    Settings,
    Trash2,
    Archive,
    Filter,
    Search,
    BellOff,
    Mail,
    Smartphone,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import Link from 'next/link';

// Generate mock notifications
function generateMockNotifications(): Notification[] {
    const now = new Date();
    const types: NotificationType[] = [
        'stream_live', 'consultation_booked', 'credit_earned', 'achievement',
        'follow', 'comment', 'like', 'course_complete', 'message', 'system', 'badge_earned',
    ];

    return Array.from({ length: 20 }, (_, i) => {
        const type = types[i % types.length];
        const config = NOTIFICATION_CONFIG[type];
        const daysAgo = Math.floor(i / 3);
        const hoursAgo = (i % 3) * 4;

        return {
            id: `notif-${i}`,
            type,
            priority: i < 3 ? 'high' : i < 8 ? 'medium' : 'low',
            title: config.defaultTitle,
            message: `This is a ${type.replace(/_/g, ' ')} notification message #${i + 1}`,
            timestamp: new Date(now.getTime() - (daysAgo * 24 + hoursAgo) * 60 * 60 * 1000),
            isRead: i > 4,
            isArchived: false,
            actorName: i % 2 === 0 ? `User ${i}` : undefined,
            actionUrl: i % 3 === 0 ? '/dashboard' : undefined,
        };
    });
}

// Group notifications by date
function groupByDate(notifications: Notification[]): Record<string, Notification[]> {
    const groups: Record<string, Notification[]> = {};
    const now = new Date();

    notifications.forEach(n => {
        const diff = now.getTime() - n.timestamp.getTime();
        const days = Math.floor(diff / (24 * 60 * 60 * 1000));

        let key: string;
        if (days === 0) key = 'Today';
        else if (days === 1) key = 'Yesterday';
        else if (days < 7) key = 'This Week';
        else if (days < 30) key = 'This Month';
        else key = 'Older';

        if (!groups[key]) groups[key] = [];
        groups[key].push(n);
    });

    return groups;
}

export default function NotificationsPage() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [selectedType, setSelectedType] = useState<NotificationType | 'all'>('all');
    const [showUnreadOnly, setShowUnreadOnly] = useState(false);

    useEffect(() => {
        setNotifications(generateMockNotifications());
    }, []);

    const unreadCount = getUnreadCount(notifications);

    const handleMarkRead = (id: string) => {
        setNotifications(prev => prev.map(n =>
            n.id === id ? { ...n, isRead: true } : n
        ));
    };

    const handleMarkAllRead = () => {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    };

    const handleArchive = (id: string) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    const handleClearAll = () => {
        setNotifications([]);
    };

    // Filter notifications
    const filteredNotifications = notifications.filter(n => {
        if (n.isArchived) return false;
        if (showUnreadOnly && n.isRead) return false;
        if (selectedType !== 'all' && n.type !== selectedType) return false;
        return true;
    });

    const groupedNotifications = groupByDate(filteredNotifications);

    // Get unique notification types for filter
    const uniqueTypes = [...new Set(notifications.map(n => n.type))];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                            <Bell className="h-5 w-5 text-white" />
                        </div>
                        Notifications
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        {unreadCount > 0 ? `${unreadCount} unread notifications` : 'All caught up!'}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                        <Button variant="outline" onClick={handleMarkAllRead} className="gap-2">
                            <CheckCheck className="h-4 w-4" />
                            Mark all as read
                        </Button>
                    )}
                    <Button variant="outline" onClick={handleClearAll} className="gap-2">
                        <Trash2 className="h-4 w-4" />
                        Clear all
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href="/settings/notifications" className="gap-2">
                            <Settings className="h-4 w-4" />
                            Settings
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="grid lg:grid-cols-4 gap-6">
                {/* Filters sidebar */}
                <Card className="lg:col-span-1">
                    <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                            <Filter className="h-4 w-4" />
                            Filters
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="unread-only" className="text-sm">Unread only</Label>
                            <Switch
                                id="unread-only"
                                checked={showUnreadOnly}
                                onCheckedChange={setShowUnreadOnly}
                            />
                        </div>

                        <Separator />

                        <div className="space-y-2">
                            <Label className="text-sm text-muted-foreground">Type</Label>
                            <div className="space-y-1">
                                <Button
                                    variant={selectedType === 'all' ? 'secondary' : 'ghost'}
                                    className="w-full justify-start text-sm"
                                    onClick={() => setSelectedType('all')}
                                >
                                    All notifications
                                </Button>
                                {uniqueTypes.slice(0, 8).map(type => {
                                    const config = NOTIFICATION_CONFIG[type];
                                    return (
                                        <Button
                                            key={type}
                                            variant={selectedType === type ? 'secondary' : 'ghost'}
                                            className="w-full justify-start text-sm gap-2"
                                            onClick={() => setSelectedType(type)}
                                        >
                                            <span>{config.icon}</span>
                                            {config.defaultTitle}
                                        </Button>
                                    );
                                })}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Notifications list */}
                <div className="lg:col-span-3 space-y-6">
                    {Object.keys(groupedNotifications).length > 0 ? (
                        Object.entries(groupedNotifications).map(([dateGroup, notifs]) => (
                            <div key={dateGroup}>
                                <h3 className="text-sm font-medium text-muted-foreground mb-3">{dateGroup}</h3>
                                <Card>
                                    <CardContent className="p-0 divide-y">
                                        <AnimatePresence>
                                            {notifs.map((notification, i) => {
                                                const config = getNotificationConfig(notification.type);
                                                return (
                                                    <motion.div
                                                        key={notification.id}
                                                        initial={{ opacity: 0, y: 10 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        exit={{ opacity: 0, height: 0 }}
                                                        transition={{ delay: i * 0.02 }}
                                                        className={cn(
                                                            "flex gap-4 p-4 transition-colors group",
                                                            !notification.isRead && "bg-primary/5"
                                                        )}
                                                    >
                                                        {/* Icon/Avatar */}
                                                        {notification.actorName ? (
                                                            <Avatar className="h-10 w-10 shrink-0">
                                                                <AvatarImage src={notification.actorPhotoURL} />
                                                                <AvatarFallback style={{ backgroundColor: `${config.color}20`, color: config.color }}>
                                                                    {notification.actorName.split(' ').map(n => n[0]).join('')}
                                                                </AvatarFallback>
                                                            </Avatar>
                                                        ) : (
                                                            <div
                                                                className="h-10 w-10 rounded-full flex items-center justify-center text-lg shrink-0"
                                                                style={{ backgroundColor: `${config.color}20` }}
                                                            >
                                                                {config.icon}
                                                            </div>
                                                        )}

                                                        {/* Content */}
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-start justify-between gap-2">
                                                                <div>
                                                                    <p className={cn(
                                                                        "font-medium",
                                                                        !notification.isRead && "text-foreground"
                                                                    )}>
                                                                        {notification.title}
                                                                    </p>
                                                                    <p className="text-sm text-muted-foreground mt-0.5">
                                                                        {notification.message}
                                                                    </p>
                                                                </div>
                                                                <span className="text-xs text-muted-foreground shrink-0">
                                                                    {formatNotificationTime(notification.timestamp)}
                                                                </span>
                                                            </div>

                                                            {/* Actions */}
                                                            <div className="flex items-center gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                {!notification.isRead && (
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        className="h-7 text-xs"
                                                                        onClick={() => handleMarkRead(notification.id)}
                                                                    >
                                                                        <Check className="h-3 w-3 mr-1" />
                                                                        Mark as read
                                                                    </Button>
                                                                )}
                                                                {notification.actionUrl && (
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        className="h-7 text-xs"
                                                                        asChild
                                                                    >
                                                                        <Link href={notification.actionUrl}>View</Link>
                                                                    </Button>
                                                                )}
                                                                <Button
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    className="h-7 text-xs ml-auto"
                                                                    onClick={() => handleArchive(notification.id)}
                                                                >
                                                                    <Trash2 className="h-3 w-3" />
                                                                </Button>
                                                            </div>
                                                        </div>

                                                        {/* Unread indicator */}
                                                        {!notification.isRead && (
                                                            <div className="h-2 w-2 rounded-full bg-primary shrink-0 mt-2" />
                                                        )}
                                                    </motion.div>
                                                );
                                            })}
                                        </AnimatePresence>
                                    </CardContent>
                                </Card>
                            </div>
                        ))
                    ) : (
                        <Card className="py-16 text-center">
                            <BellOff className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
                            <h3 className="text-lg font-medium mb-2">No notifications</h3>
                            <p className="text-muted-foreground">
                                {showUnreadOnly ? "No unread notifications" : "You're all caught up!"}
                            </p>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
