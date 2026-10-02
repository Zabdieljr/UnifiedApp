'use client';

import { useState, useEffect, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Bell, Check, X, UserPlus, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { JoinRequest } from '@/types/rooms';
import {
    getJoinRequestsAction,
    respondToJoinRequestAction
} from '@/app/actions/live-actions';
import { getIdTokenOrThrow } from '@/firebase/id-token';

interface JoinRequestsPopoverProps {
    roomId: string;
    hostId: string;
    currentUserId?: string;
    isHost: boolean;
    isModerator?: boolean;
}

export function JoinRequestsPopover({
    roomId,
    hostId,
    currentUserId,
    isHost,
    isModerator = false,
}: JoinRequestsPopoverProps) {
    const t = useTranslations('room.tools');
    const [requests, setRequests] = useState<JoinRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [respondingTo, setRespondingTo] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const canManage = isHost || isModerator;

    // Fetch join requests on mount and poll (hosts and moderators only)
    useEffect(() => {
        if (!canManage) return;

        const fetchRequests = async () => {
            try {
                const data = await getJoinRequestsAction(await getIdTokenOrThrow(), roomId);
                setRequests(data);
            } catch (error) {
                console.error('Error fetching join requests:', error);
            }
            setIsLoading(false);
        };

        // Fetch immediately
        fetchRequests();

        // Poll for new requests every 5 seconds
        const interval = setInterval(fetchRequests, 5000);

        return () => clearInterval(interval);
    }, [roomId, canManage]);

    const handleRespond = useCallback(async (userId: string, approve: boolean) => {
        if (!currentUserId) return;

        setRespondingTo(userId);
        try {
            const result = await respondToJoinRequestAction(roomId, await getIdTokenOrThrow(), userId, approve);
            if (result.success) {
                // Remove from local state
                setRequests(prev => prev.filter(r => r.userId !== userId));
            }
        } catch (error) {
            console.error('Error responding to request:', error);
        }
        setRespondingTo(null);
    }, [roomId, currentUserId]);

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const pendingCount = requests.length;

    // Only show for hosts and moderators. This must come after all hooks: a listener promoted
    // mid-room would otherwise change the hook order and crash the component.
    if (!canManage) {
        return null;
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <motion.div
                    animate={pendingCount > 0 ? { scale: [1, 1.02, 1] } : {}}
                    transition={{ duration: 1.5, repeat: Infinity }}
                >
                    <Button
                        variant={pendingCount > 0 ? "default" : "secondary"}
                        className={cn(
                            "relative gap-2 h-12 px-4 rounded-xl shadow-lg",
                            pendingCount > 0 && "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white"
                        )}
                    >
                        <Bell className={cn("h-5 w-5", pendingCount > 0 && "animate-bounce")} />
                        {pendingCount > 0 ? (
                            <span className="font-semibold">{pendingCount} Request{pendingCount > 1 ? 's' : ''}</span>
                        ) : (
                            <span className="text-sm">{t('joinRequests')}</span>
                        )}
                        {pendingCount > 0 && (
                            <motion.span
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white text-xs flex items-center justify-center font-bold ring-2 ring-background"
                            >
                                {pendingCount}
                            </motion.span>
                        )}
                    </Button>
                </motion.div>
            </PopoverTrigger>
            <PopoverContent
                className="w-80 p-0"
                align="end"
                sideOffset={8}
            >
                <div className="p-4 border-b">
                    <h3 className="font-semibold flex items-center gap-2">
                        <UserPlus className="h-4 w-4" />
                        {t('joinRequests')}
                        {pendingCount > 0 && (
                            <Badge variant="secondary" className="bg-amber-500/20 text-amber-600">
                                {pendingCount} pending
                            </Badge>
                        )}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">
                        {t('joinBody')}
                    </p>
                </div>

                <ScrollArea className="max-h-[300px]">
                    {isLoading ? (
                        <div className="p-4 space-y-3">
                            {[1, 2].map(i => (
                                <div key={i} className="flex items-center gap-3">
                                    <Skeleton className="h-10 w-10 rounded-full" />
                                    <div className="flex-1 space-y-1">
                                        <Skeleton className="h-4 w-24" />
                                        <Skeleton className="h-3 w-16" />
                                    </div>
                                    <Skeleton className="h-8 w-16" />
                                </div>
                            ))}
                        </div>
                    ) : requests.length === 0 ? (
                        <div className="p-8 text-center">
                            <Users className="h-10 w-10 text-muted-foreground/50 mx-auto mb-2" />
                            <p className="text-sm text-muted-foreground">
                                {t('noRequests')}
                            </p>
                        </div>
                    ) : (
                        <div className="p-2">
                            <AnimatePresence mode="popLayout">
                                {requests.map((request) => (
                                    <motion.div
                                        key={request.userId}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 20 }}
                                        className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
                                    >
                                        <Avatar className="h-10 w-10">
                                            <AvatarImage src={request.photoURL} />
                                            <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-sm">
                                                {getInitials(request.displayName)}
                                            </AvatarFallback>
                                        </Avatar>

                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium truncate">{request.displayName}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {t('wantsToJoin')}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-1">
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                className="h-8 w-8 text-green-600 hover:bg-green-100 hover:text-green-700"
                                                onClick={() => handleRespond(request.userId, true)}
                                                disabled={respondingTo === request.userId}
                                            >
                                                <Check className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                className="h-8 w-8 text-red-600 hover:bg-red-100 hover:text-red-700"
                                                onClick={() => handleRespond(request.userId, false)}
                                                disabled={respondingTo === request.userId}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    )}
                </ScrollArea>
            </PopoverContent>
        </Popover>
    );
}
