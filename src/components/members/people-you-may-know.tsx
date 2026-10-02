'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { MemberProfile } from '@/types/member-directory';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Sparkles,
    UserPlus,
    ChevronLeft,
    ChevronRight,
    Zap,
    X,
    Heart,
    MessageCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import Link from 'next/link';
import { encodeUserId } from '@/lib/user-id-encoder';

interface PeopleYouMayKnowProps {
    members: MemberProfile[];
    currentUserId?: string;
    onFollow?: (memberId: string) => void;
    onMessage?: (memberId: string) => void;
}

// Algorithm to find "compatible" members based on shared interests/expertise
function findSuggestedMembers(
    allMembers: MemberProfile[],
    currentUserId?: string,
    limit = 5
): MemberProfile[] {
    if (!currentUserId) {
        // Return random members for logged-out users
        return allMembers.slice(0, limit);
    }

    // In a real app, this would use ML or more sophisticated matching
    // For now, we'll prioritize: online users, verified, similar expertise
    return allMembers
        .filter(m => m.uid !== currentUserId)
        .sort((a, b) => {
            let scoreA = 0;
            let scoreB = 0;

            // Boost online users
            if (a.isOnline) scoreA += 3;
            if (b.isOnline) scoreB += 3;

            // Boost verified users
            if (a.isVerified) scoreA += 2;
            if (b.isVerified) scoreB += 2;

            // Boost users with complete profiles
            if (a.bio) scoreA += 1;
            if (b.bio) scoreB += 1;
            if (a.photoURL) scoreA += 1;
            if (b.photoURL) scoreB += 1;

            // Random factor for variety
            scoreA += Math.random();
            scoreB += Math.random();

            return scoreB - scoreA;
        })
        .slice(0, limit);
}

// Animated connection sparkles
function ConnectionSparkles() {
    return (
        <motion.div
            className="absolute inset-0 pointer-events-none overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
        >
            {[...Array(12)].map((_, i) => (
                <motion.div
                    key={i}
                    className="absolute h-2 w-2 rounded-full bg-gradient-to-r from-yellow-400 to-pink-500"
                    initial={{
                        x: '50%',
                        y: '50%',
                        scale: 0,
                        opacity: 1,
                    }}
                    animate={{
                        x: `${50 + (Math.random() - 0.5) * 100}%`,
                        y: `${50 + (Math.random() - 0.5) * 100}%`,
                        scale: [0, 1.5, 0],
                        opacity: [1, 1, 0],
                    }}
                    transition={{
                        duration: 0.8,
                        delay: i * 0.05,
                        ease: 'easeOut',
                    }}
                />
            ))}
        </motion.div>
    );
}

// Individual suggestion card with swipe gestures
function SuggestionCard({
    member,
    onFollow,
    onMessage,
    onDismiss,
}: {
    member: MemberProfile;
    onFollow?: () => void;
    onMessage?: () => void;
    onDismiss?: () => void;
}) {
    const t = useTranslations('members.card');
    const [showSparkles, setShowSparkles] = useState(false);
    const [isFollowed, setIsFollowed] = useState(false);

    const handleFollow = () => {
        setShowSparkles(true);
        setIsFollowed(true);
        setTimeout(() => {
            setShowSparkles(false);
            onFollow?.();
        }, 800);
    };

    const handleDragEnd = (event: any, info: PanInfo) => {
        if (info.offset.x > 100) {
            // Swiped right - follow
            handleFollow();
        } else if (info.offset.x < -100) {
            // Swiped left - dismiss
            onDismiss?.();
        }
    };

    const getInitials = (name?: string) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    // Find shared interests (placeholder - would compare with current user)
    const sharedTags = member.expertise?.slice(0, 2) || [];

    return (
        <motion.div
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={handleDragEnd}
            whileDrag={{ scale: 1.02, cursor: 'grabbing' }}
            className="relative"
        >
            <Card className={cn(
                "relative overflow-hidden transition-all duration-300",
                "bg-gradient-to-br from-card via-card to-primary/5",
                "hover:shadow-xl hover:shadow-primary/10",
                "border-2 hover:border-primary/30",
                "cursor-grab active:cursor-grabbing"
            )}>
                {/* Swipe hints */}
                <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-destructive/20 to-transparent opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                    <X className="h-5 w-5 text-destructive" />
                </div>
                <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-green-500/20 to-transparent opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Heart className="h-5 w-5 text-green-500" />
                </div>

                <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                        {/* Avatar with online indicator */}
                        <div className="relative shrink-0">
                            <Avatar className="h-14 w-14 ring-2 ring-primary/20">
                                <AvatarImage src={member.photoURL} />
                                <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white">
                                    {getInitials(member.displayName)}
                                </AvatarFallback>
                            </Avatar>
                            {member.isOnline && (
                                <motion.span
                                    className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-green-500 border-2 border-background"
                                    animate={{ scale: [1, 1.2, 1] }}
                                    transition={{ duration: 2, repeat: Infinity }}
                                />
                            )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                            <Link
                                href={`/profile/${encodeUserId(member.uid)}`}
                                className="font-semibold hover:text-primary transition-colors line-clamp-1"
                            >
                                {member.displayName}
                            </Link>
                            <p className="text-sm text-muted-foreground line-clamp-1">
                                {member.role}
                            </p>

                            {/* Shared interests as "conversation starters" */}
                            {sharedTags.length > 0 && (
                                <div className="flex items-center gap-1 mt-2">
                                    <Zap className="h-3 w-3 text-amber-500" />
                                    <span className="text-xs text-muted-foreground">
                                        {t('bothLike')}
                                    </span>
                                    {sharedTags.map((tag, i) => (
                                        <Badge key={tag} variant="secondary" className="text-xs h-5 px-1.5">
                                            {tag}
                                        </Badge>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Quick actions */}
                        <div className="flex gap-1 shrink-0">
                            <Button
                                variant={isFollowed ? "default" : "outline"}
                                size="icon"
                                className="h-9 w-9 rounded-full"
                                onClick={handleFollow}
                                disabled={isFollowed}
                            >
                                {isFollowed ? (
                                    <Heart className="h-4 w-4 fill-current" />
                                ) : (
                                    <UserPlus className="h-4 w-4" />
                                )}
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 rounded-full"
                                onClick={onMessage}
                            >
                                <MessageCircle className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </CardContent>

                {/* Connection sparkles animation */}
                <AnimatePresence>
                    {showSparkles && <ConnectionSparkles />}
                </AnimatePresence>
            </Card>
        </motion.div>
    );
}

export function PeopleYouMayKnow({
    members,
    currentUserId,
    onFollow,
    onMessage,
}: PeopleYouMayKnowProps) {
    const t = useTranslations('members.card');
    const [suggestions, setSuggestions] = useState<MemberProfile[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [dismissed, setDismissed] = useState<Set<string>>(new Set());

    useEffect(() => {
        const suggested = findSuggestedMembers(members, currentUserId, 10);
        setSuggestions(suggested.filter(m => !dismissed.has(m.uid)));
    }, [members, currentUserId, dismissed]);

    const visibleSuggestions = suggestions.slice(currentIndex, currentIndex + 3);

    const handleDismiss = (memberId: string) => {
        setDismissed(prev => new Set([...prev, memberId]));
    };

    const canGoBack = currentIndex > 0;
    const canGoForward = currentIndex + 3 < suggestions.length;

    if (suggestions.length === 0) return null;

    return (
        <Card className="overflow-hidden border-2 border-dashed border-primary/20 bg-gradient-to-br from-primary/5 via-transparent to-accent/5">
            <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
                            <Sparkles className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <h3 className="font-semibold">{t('pymk')}</h3>
                            <p className="text-xs text-muted-foreground">
                                {t('pymkHint')}
                            </p>
                        </div>
                    </div>

                    {/* Navigation */}
                    <div className="flex gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            disabled={!canGoBack}
                            onClick={() => setCurrentIndex(prev => Math.max(0, prev - 3))}
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            disabled={!canGoForward}
                            onClick={() => setCurrentIndex(prev => prev + 3)}
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                <AnimatePresence mode="popLayout">
                    <div className="grid gap-3">
                        {visibleSuggestions.map((member, index) => (
                            <motion.div
                                key={member.uid}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <SuggestionCard
                                    member={member}
                                    onFollow={() => onFollow?.(member.uid)}
                                    onMessage={() => onMessage?.(member.uid)}
                                    onDismiss={() => handleDismiss(member.uid)}
                                />
                            </motion.div>
                        ))}
                    </div>
                </AnimatePresence>
            </CardContent>
        </Card>
    );
}
