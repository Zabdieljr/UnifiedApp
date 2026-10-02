'use client';

import { MemberProfile, DirectoryViewMode } from '@/types/member-directory';
import { useTranslations } from 'next-intl';
import { MemberCard } from './member-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LayoutGrid, List, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface MemberGridProps {
    members: MemberProfile[];
    isLoading?: boolean;
    viewMode?: DirectoryViewMode;
    onViewModeChange?: (mode: DirectoryViewMode) => void;
    onFollow?: (memberId: string) => void;
    onMessage?: (memberId: string) => void;
    followingIds?: Set<string>;
    emptyMessage?: string;
}

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.05,
        },
    },
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
};

function LoadingSkeleton({ viewMode }: { viewMode: DirectoryViewMode }) {
    const count = viewMode === 'grid' ? 8 : 6;

    if (viewMode === 'list') {
        return (
            <div className="space-y-2">
                {Array.from({ length: count }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 p-3">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div className="space-y-2 flex-1">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-3 w-24" />
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="space-y-4">
                    <Skeleton className="h-16 w-full rounded-t-lg" />
                    <div className="flex justify-center -mt-8">
                        <Skeleton className="h-16 w-16 rounded-full" />
                    </div>
                    <div className="space-y-2 px-4 pb-4">
                        <Skeleton className="h-5 w-32 mx-auto" />
                        <Skeleton className="h-4 w-20 mx-auto" />
                        <Skeleton className="h-12 w-full" />
                        <div className="flex gap-2 pt-2">
                            <Skeleton className="h-8 flex-1" />
                            <Skeleton className="h-8 w-8" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

function EmptyState({ message }: { message: string }) {
    const t = useTranslations('members');
    return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Users className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">{t('noneFound')}</h3>
            <p className="text-muted-foreground max-w-sm">{message}</p>
        </div>
    );
}

export function MemberGrid({
    members,
    isLoading = false,
    viewMode = 'grid',
    onViewModeChange,
    onFollow,
    onMessage,
    followingIds = new Set(),
    emptyMessage,
}: MemberGridProps) {
    const t = useTranslations('members');
    emptyMessage = emptyMessage ?? t('emptyHint');
    if (isLoading) {
        return <LoadingSkeleton viewMode={viewMode} />;
    }

    if (members.length === 0) {
        return <EmptyState message={emptyMessage} />;
    }

    return (
        <div className="space-y-4">
            {/* View mode toggle */}
            {onViewModeChange && (
                <div className="flex justify-end">
                    <div className="inline-flex items-center rounded-lg border p-1">
                        <Button
                            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                            size="sm"
                            className="h-8 px-3"
                            onClick={() => onViewModeChange('grid')}
                        >
                            <LayoutGrid className="h-4 w-4" />
                        </Button>
                        <Button
                            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                            size="sm"
                            className="h-8 px-3"
                            onClick={() => onViewModeChange('list')}
                        >
                            <List className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}

            {/* Member grid/list */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={viewMode}
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className={cn(
                        viewMode === 'grid' &&
                        'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6',
                        viewMode === 'list' && 'space-y-2 divide-y'
                    )}
                >
                    {members.map((member) => (
                        <motion.div key={member.uid} variants={itemVariants}>
                            <MemberCard
                                member={member}
                                variant={viewMode === 'list' ? 'compact' : 'default'}
                                onFollow={onFollow}
                                onMessage={onMessage}
                                isFollowing={followingIds.has(member.uid)}
                            />
                        </motion.div>
                    ))}
                </motion.div>
            </AnimatePresence>
        </div>
    );
}
