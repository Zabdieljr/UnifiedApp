'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { usePresence, PresenceStatus } from '@/hooks/use-presence';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Circle, CircleDot, Moon } from 'lucide-react';

interface AvatarWithStatusProps {
    src?: string | null;
    fallback: string;
    alt?: string;
    className?: string;
    size?: 'sm' | 'md' | 'lg';
    showToggle?: boolean;
}

const statusColors: Record<PresenceStatus, string> = {
    online: 'bg-green-500',
    offline: 'bg-gray-400',
    away: 'bg-yellow-500',
};

const statusLabels: Record<PresenceStatus, string> = {
    online: 'Online',
    offline: 'Appear Offline',
    away: 'Away',
};

const sizeClasses = {
    sm: 'h-6 w-6',
    md: 'h-8 w-8',
    lg: 'h-10 w-10',
};

const dotSizes = {
    sm: 'w-2 h-2 -bottom-0.5 -right-0.5',
    md: 'w-2.5 h-2.5 -bottom-0.5 -right-0.5',
    lg: 'w-3 h-3 -bottom-0.5 -right-0.5',
};

export function AvatarWithStatus({
    src,
    fallback,
    alt,
    className,
    size = 'md',
    showToggle = true,
}: AvatarWithStatusProps) {
    const { status, isOnline, setStatus, isLoading } = usePresence();
    const [open, setOpen] = useState(false);

    const handleStatusChange = (newStatus: PresenceStatus) => {
        setStatus(newStatus);
        setOpen(false);
    };

    const avatarContent = (
        <div className="relative">
            <Avatar className={cn(sizeClasses[size], className)}>
                <AvatarImage src={src || undefined} alt={alt || fallback} />
                <AvatarFallback>{fallback}</AvatarFallback>
            </Avatar>
            {!isLoading && (
                <span
                    className={cn(
                        'absolute block rounded-full border-2 border-background',
                        dotSizes[size],
                        statusColors[status]
                    )}
                />
            )}
        </div>
    );

    if (!showToggle) {
        return avatarContent;
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button className="cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-full">
                    {avatarContent}
                </button>
            </PopoverTrigger>
            <PopoverContent className="w-48 p-2" align="end">
                <div className="space-y-1">
                    <p className="text-xs text-muted-foreground px-2 pb-1">Set your status</p>
                    <Button
                        variant={status === 'online' ? 'secondary' : 'ghost'}
                        size="sm"
                        className="w-full justify-start gap-2"
                        onClick={() => handleStatusChange('online')}
                    >
                        <Circle className="h-3 w-3 fill-green-500 text-green-500" />
                        Online
                    </Button>
                    <Button
                        variant={status === 'away' ? 'secondary' : 'ghost'}
                        size="sm"
                        className="w-full justify-start gap-2"
                        onClick={() => handleStatusChange('away')}
                    >
                        <Moon className="h-3 w-3 text-yellow-500" />
                        Away
                    </Button>
                    <Button
                        variant={status === 'offline' ? 'secondary' : 'ghost'}
                        size="sm"
                        className="w-full justify-start gap-2"
                        onClick={() => handleStatusChange('offline')}
                    >
                        <Circle className="h-3 w-3 text-gray-400" />
                        Appear Offline
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
