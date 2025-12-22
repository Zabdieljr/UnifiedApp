'use client';

import { usePresence, PresenceStatus } from '@/hooks/use-presence';
import { DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Circle, Moon, CircleDot } from 'lucide-react';
import { cn } from '@/lib/utils';

const statusConfig: Record<PresenceStatus, { label: string; color: string; icon: React.ReactNode }> = {
    online: { label: 'Online', color: 'text-green-500', icon: <Circle className="h-3 w-3 fill-green-500 text-green-500" /> },
    away: { label: 'Away', color: 'text-yellow-500', icon: <Moon className="h-3 w-3 text-yellow-500" /> },
    offline: { label: 'Appear Offline', color: 'text-gray-400', icon: <Circle className="h-3 w-3 text-gray-400" /> },
};

export function StatusToggleMenu() {
    const { status, setStatus, isLoading } = usePresence();

    if (isLoading) return null;

    const currentStatus = statusConfig[status];

    return (
        <DropdownMenuSub>
            <DropdownMenuSubTrigger className="flex items-center gap-2">
                {currentStatus.icon}
                <span>Status: {currentStatus.label}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-40">
                <DropdownMenuItem onClick={() => setStatus('online')} className="flex items-center gap-2">
                    <Circle className="h-3 w-3 fill-green-500 text-green-500" />
                    <span>Online</span>
                    {status === 'online' && <span className="ml-auto">✓</span>}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatus('away')} className="flex items-center gap-2">
                    <Moon className="h-3 w-3 text-yellow-500" />
                    <span>Away</span>
                    {status === 'away' && <span className="ml-auto">✓</span>}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatus('offline')} className="flex items-center gap-2">
                    <Circle className="h-3 w-3 text-gray-400" />
                    <span>Appear Offline</span>
                    {status === 'offline' && <span className="ml-auto">✓</span>}
                </DropdownMenuItem>
            </DropdownMenuSubContent>
        </DropdownMenuSub>
    );
}
