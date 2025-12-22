
'use client';

import { useState, useOptimistic, startTransition } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { doc, setDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Bookmark, BookmarkCheck, Loader2, Crown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useSubscription } from '@/context/subscription-context';
import Link from 'next/link';

interface BookmarkButtonProps {
    postId: string;
    initialBookmarked?: boolean;
    variant?: 'default' | 'minimal';
    className?: string;
}

export function BookmarkButton({
    postId,
    initialBookmarked = false,
    variant = 'default',
    className
}: BookmarkButtonProps) {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const { canUseFeature } = useSubscription();
    const [isLoading, setIsLoading] = useState(false);
    const [bookmarked, setBookmarked] = useState(initialBookmarked);

    // Check if user can use bookmarks feature
    const canBookmark = canUseFeature('bookmarks');

    // Optimistic UI
    const [optimisticBookmarked, toggleOptimistic] = useOptimistic(
        bookmarked,
        (state) => !state
    );

    const handleToggleBookmark = async () => {
        if (!user) {
            toast({
                variant: 'destructive',
                title: 'Sign in required',
                description: 'Please sign in to bookmark posts.',
            });
            return;
        }

        // Check subscription access
        if (!canBookmark) {
            toast({
                title: '⭐ Upgrade Required',
                description: 'Upgrade your plan to save posts.',
                action: (
                    <Link href="/pricing">
                        <Button size="sm" variant="outline" className="gap-1">
                            <Crown className="h-3 w-3" /> Upgrade
                        </Button>
                    </Link>
                ),
            });
            return;
        }

        if (!firestore) return;

        // Optimistic update
        startTransition(() => {
            toggleOptimistic(null);
        });

        setIsLoading(true);

        try {
            const bookmarkRef = doc(firestore, `users/${user.uid}/bookmarks/${postId}`);

            if (optimisticBookmarked) {
                // Already bookmarked, remove it
                await deleteDoc(bookmarkRef);
                setBookmarked(false);
                toast({
                    title: '📚 Removed from bookmarks',
                    description: 'Post removed from your saved items.',
                    duration: 2000,
                });
            } else {
                // Add bookmark
                await setDoc(bookmarkRef, {
                    postId,
                    createdAt: new Date(),
                });
                setBookmarked(true);
                toast({
                    title: '🔖 Saved!',
                    description: 'Post added to your bookmarks.',
                    duration: 2000,
                });
            }
        } catch (error) {
            // Revert optimistic update
            startTransition(() => {
                toggleOptimistic(null);
            });
            console.error('Bookmark error:', error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to update bookmark. Please try again.',
            });
        } finally {
            setIsLoading(false);
        }
    };

    const Icon = optimisticBookmarked ? BookmarkCheck : Bookmark;

    if (variant === 'minimal') {
        return (
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <button
                            onClick={handleToggleBookmark}
                            disabled={isLoading}
                            className={cn(
                                "p-2 rounded-full transition-all duration-300",
                                "hover:bg-muted/80 active:scale-90",
                                optimisticBookmarked && "text-primary",
                                className
                            )}
                        >
                            {isLoading ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                                <Icon className={cn(
                                    "h-5 w-5 transition-all duration-300",
                                    optimisticBookmarked && "fill-current"
                                )} />
                            )}
                        </button>
                    </TooltipTrigger>
                    <TooltipContent>
                        {optimisticBookmarked ? 'Remove from bookmarks' : 'Save for later'}
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        );
    }

    return (
        <Button
            variant={optimisticBookmarked ? 'default' : 'outline'}
            size="sm"
            onClick={handleToggleBookmark}
            disabled={isLoading}
            className={cn(
                "gap-2 transition-all duration-300",
                optimisticBookmarked && "bg-primary/10 text-primary hover:bg-primary/20",
                className
            )}
        >
            {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
                <Icon className={cn(
                    "h-4 w-4 transition-transform",
                    optimisticBookmarked && "fill-current animate-scale-in"
                )} />
            )}
            {optimisticBookmarked ? 'Saved' : 'Save'}
        </Button>
    );
}
