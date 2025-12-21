'use client';

import { cn } from '@/lib/utils';

interface ChatWallpaperProps {
    className?: string;
    variant?: 'default' | 'subtle' | 'minimal';
}

export function ChatWallpaper({ className, variant = 'default' }: ChatWallpaperProps) {
    return (
        <div
            className={cn(
                'absolute inset-0 pointer-events-none',
                className
            )}
            aria-hidden="true"
        >
            {/* Background gradient */}
            <div className="absolute inset-0 bg-gradient-to-b from-muted/30 via-muted/20 to-muted/40" />

            {/* WhatsApp-style doodle pattern - very subtle */}
            <div
                className={cn(
                    'absolute inset-0',
                    variant === 'default' && 'opacity-[0.03] dark:opacity-[0.02]',
                    variant === 'subtle' && 'opacity-[0.02] dark:opacity-[0.015]',
                    variant === 'minimal' && 'opacity-[0.01] dark:opacity-[0.008]'
                )}
                style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                    backgroundSize: '60px 60px',
                }}
            />

            {/* Subtle radial gradient for depth */}
            <div className="absolute inset-0 bg-gradient-radial from-transparent via-transparent to-background/30" />
        </div>
    );
}
