'use client';

import { useState, useEffect } from 'react';
import {
    Notification,
    NotificationType,
    getNotificationConfig,
    formatNotificationTime,
    groupNotifications,
    getUnreadCount,
} from '@/types/notifications';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Bell,
    Check,
    CheckCheck,
    Settings,
    Trash2,
    ExternalLink,
    Archive,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import Link from 'next/link';

import { useUser } from '@/firebase';
import {
    getNotificationsAction,
    markNotificationReadAction,
    markAllNotificationsReadAction,
    archiveNotificationAction
} from '@/app/actions/notification-actions';
import { useToast } from '@/hooks/use-toast';

// Single notification item
interface NotificationItemProps {
    notification: Notification;
    onMarkRead: (id: string) => void;
    onArchive: (id: string) => void;
    onClose?: () => void;
}

function NotificationItem({ notification, onMarkRead, onArchive, onClose }: NotificationItemProps) {
    const config = getNotificationConfig(notification.type);

    const content = (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className={cn(
                "flex gap-3 p-3 rounded-xl transition-all cursor-pointer group",
                notification.isRead
                    ? "hover:bg-muted/50"
                    : "bg-primary/5 hover:bg-primary/10"
            )}
            onClick={() => {
                if (!notification.isRead) onMarkRead(notification.id);
                if (onClose) onClose();
            }}
        >
            {/* Icon/Avatar */}
            <div className="shrink-0">
                {notification.actorName ? (
                    <Avatar className="h-10 w-10">
                        <AvatarImage src={notification.actorPhotoURL} />
                        <AvatarFallback className="text-xs" style={{ backgroundColor: `${config.color}20`, color: config.color }}>
                            {notification.actorName.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                    </Avatar>
                ) : (
                    <div
                        className="h-10 w-10 rounded-full flex items-center justify-center text-lg"
                        style={{ backgroundColor: `${config.color}20` }}
                    >
                        {config.icon}
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                    <p className={cn(
                        "text-sm font-medium line-clamp-1",
                        !notification.isRead && "text-foreground"
                    )}>
                        {notification.title}
                    </p>
                    <span className="text-xs text-muted-foreground shrink-0">
                        {formatNotificationTime(notification.timestamp)}
                    </span>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
                    {notification.message}
                </p>

                {/* Action buttons */}
                <div className="flex items-center gap-2 mt-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                    {!notification.isRead && (
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 text-xs"
                            onClick={(e) => {
                                e.stopPropagation();
                                onMarkRead(notification.id);
                            }}
                        >
                            <Check className="h-3 w-3 mr-1" />
                            Read
                        </Button>
                    )}
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-xs"
                        onClick={(e) => {
                            e.stopPropagation();
                            onArchive(notification.id);
                        }}
                    >
                        <Archive className="h-3 w-3 mr-1" />
                        Archive
                    </Button>
                </div>
            </div>

            {/* Unread dot */}
            {!notification.isRead && (
                <div className="h-2 w-2 rounded-full bg-primary shrink-0 mt-2" />
            )}
        </motion.div>
    );

    if (notification.actionUrl) {
        return (
            <Link href={notification.actionUrl}>
                {content}
            </Link>
        );
    }

    return content;
}

// Notification center popover
export function NotificationCenter() {
    const { user } = useUser();
    const { toast } = useToast();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('all');
    const [isLoading, setIsLoading] = useState(true);

    const fetchNotifications = async () => {
        if (!user) return;
        setIsLoading(true);
        const result = await getNotificationsAction(user.uid);
        if (result.notifications) {
            // Map the server docs to the Notification interface if needed
            // The types match closely, so we just cast or use as is
            setNotifications(result.notifications as unknown as Notification[]);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        if (isOpen && user) {
            fetchNotifications();
        }
    }, [isOpen, user]);

    // Initial fetch
    useEffect(() => {
        if (user) {
            fetchNotifications();
        }
    }, [user]);

    const unreadCount = getUnreadCount(notifications);

    const handleMarkRead = async (id: string) => {
        if (!user) return;

        // Optimistic update
        setNotifications(prev => prev.map(n =>
            n.id === id ? { ...n, isRead: true } : n
        ));

        const result = await markNotificationReadAction(user.uid, id);
        if (result.error) {
            toast({
                title: 'Error',
                description: 'Failed to mark notification as read',
                variant: 'destructive',
            });
            // Revert on error would go here
        }
    };

    const handleMarkAllRead = async () => {
        if (!user) return;

        // Optimistic update
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));

        const result = await markAllNotificationsReadAction(user.uid);
        if (result.error) {
            toast({
                title: 'Error',
                description: 'Failed to mark all as read',
                variant: 'destructive',
            });
        }
    };

    const handleArchive = async (id: string) => {
        if (!user) return;

        // Optimistic update
        setNotifications(prev => prev.map(n =>
            n.id === id ? { ...n, isArchived: true } : n
        ));

        const result = await archiveNotificationAction(user.uid, id);
        if (result.error) {
            toast({
                title: 'Error',
                description: 'Failed to archive notification',
                variant: 'destructive',
            });
        }
    };

    const filteredNotifications = notifications.filter(n => {
        if (n.isArchived) return false;
        if (activeTab === 'unread') return !n.isRead;
        return true;
    });

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-medium"
                        >
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </motion.span>
                    )}
                </Button>
            </PopoverTrigger>

            <PopoverContent className="w-96 p-0" align="end">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b">
                    <h3 className="font-semibold flex items-center gap-2">
                        <Bell className="h-4 w-4" />
                        Notifications
                        {unreadCount > 0 && (
                            <Badge variant="secondary" className="ml-1">
                                {unreadCount} new
                            </Badge>
                        )}
                    </h3>
                    <div className="flex items-center gap-1">
                        {unreadCount > 0 && (
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={handleMarkAllRead}
                                className="h-8 text-xs"
                            >
                                <CheckCheck className="h-3 w-3 mr-1" />
                                Read all
                            </Button>
                        )}
                        <Button size="icon" variant="ghost" className="h-8 w-8" asChild>
                            <Link href="/settings/notifications">
                                <Settings className="h-4 w-4" />
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Tabs */}
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="w-full justify-start rounded-none border-b bg-transparent p-0 h-auto">
                        <TabsTrigger
                            value="all"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2"
                        >
                            All
                        </TabsTrigger>
                        <TabsTrigger
                            value="unread"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2"
                        >
                            Unread
                            {unreadCount > 0 && (
                                <Badge variant="secondary" className="ml-2 h-5 px-1.5">
                                    {unreadCount}
                                </Badge>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    <ScrollArea className="h-[400px]">
                        <TabsContent value="all" className="m-0 p-2">
                            <AnimatePresence>
                                {filteredNotifications.length > 0 ? (
                                    filteredNotifications.map(notification => (
                                        <NotificationItem
                                            key={notification.id}
                                            notification={notification}
                                            onMarkRead={handleMarkRead}
                                            onArchive={handleArchive}
                                            onClose={() => setIsOpen(false)}
                                        />
                                    ))
                                ) : (
                                    <div className="py-12 text-center text-muted-foreground">
                                        <Bell className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                        <p>No notifications</p>
                                    </div>
                                )}
                            </AnimatePresence>
                        </TabsContent>

                        <TabsContent value="unread" className="m-0 p-2">
                            <AnimatePresence>
                                {filteredNotifications.length > 0 ? (
                                    filteredNotifications.map(notification => (
                                        <NotificationItem
                                            key={notification.id}
                                            notification={notification}
                                            onMarkRead={handleMarkRead}
                                            onArchive={handleArchive}
                                            onClose={() => setIsOpen(false)}
                                        />
                                    ))
                                ) : (
                                    <div className="py-12 text-center text-muted-foreground">
                                        <CheckCheck className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                        <p>All caught up!</p>
                                    </div>
                                )}
                            </AnimatePresence>
                        </TabsContent>
                    </ScrollArea>
                </Tabs>

                {/* Footer */}
                <div className="p-3 border-t">
                    <Button variant="ghost" className="w-full text-sm" asChild>
                        <Link href="/notifications">
                            View all notifications
                            <ExternalLink className="h-3 w-3 ml-2" />
                        </Link>
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
