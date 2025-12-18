'use client';

import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StudioSectionProps {
    children: ReactNode;
    sectionId: string;
    activeSection: string;
    onSelect: (sectionId: string) => void;
    label?: string;
}

export function StudioSection({
    children,
    sectionId,
    activeSection,
    onSelect,
    label,
}: StudioSectionProps) {
    const isActive = activeSection === sectionId;

    return (
        <div
            className={cn(
                'relative group cursor-pointer transition-all duration-200',
                isActive && 'ring-2 ring-violet-500 ring-offset-2 ring-offset-background'
            )}
            onClick={(e) => {
                e.stopPropagation();
                onSelect(sectionId);
            }}
        >
            {/* Hover Overlay */}
            <div
                className={cn(
                    'absolute inset-0 z-30 border-2 border-dashed border-transparent transition-all',
                    'group-hover:border-violet-400/50',
                    isActive && 'border-violet-500'
                )}
            />

            {/* Section Label Badge */}
            <div
                className={cn(
                    'absolute top-2 left-2 z-40 px-2 py-1 text-xs font-medium rounded-md',
                    'bg-violet-500 text-white opacity-0 transition-opacity',
                    'group-hover:opacity-100',
                    isActive && 'opacity-100'
                )}
            >
                {label || sectionId}
            </div>

            {/* Children (actual content) */}
            <div className="pointer-events-none">{children}</div>
        </div>
    );
}

