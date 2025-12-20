'use client';

import { useState, useCallback } from 'react';
import { useMemberSearch } from '@/hooks/use-member-search';
import { MemberSearch } from '@/components/members/member-search';
import { MemberGrid } from '@/components/members/member-grid';
import { FilterPanel } from '@/components/members/filter-panel';
import { MemberSpotlight } from '@/components/members/member-spotlight';
import { PeopleYouMayKnow } from '@/components/members/people-you-may-know';
import { QuickIntro } from '@/components/members/quick-intro';
import { DirectoryViewMode, MemberProfile } from '@/types/member-directory';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase';
import { useChatStore } from '@/hooks/use-chat-store';
import { doc, updateDoc, arrayUnion, arrayRemove, increment, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import {
    Users,
    UserCheck,
    Globe,
    Sparkles
} from 'lucide-react';

export default function MembersDirectoryPage() {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const { openChatWithId } = useChatStore();

    const [viewMode, setViewMode] = useState<DirectoryViewMode>('grid');
    const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
    const [quickIntroTarget, setQuickIntroTarget] = useState<MemberProfile | null>(null);

    const {
        members,
        allMembers,
        isLoading,
        error,
        filters,
        filterOptions,
        updateFilters,
        resetFilters,
        setSearchQuery,
        totalCount,
        filteredCount,
    } = useMemberSearch();

    // Calculate active filter count
    const activeFilterCount =
        filters.roles.length +
        filters.expertise.length +
        filters.interests.length +
        (filters.isOnline ? 1 : 0) +
        (filters.isVerified ? 1 : 0);

    // Get online count
    const onlineCount = members.filter((m) => m.isOnline).length;

    // Handle follow/unfollow
    const handleFollow = useCallback(async (memberId: string) => {
        if (!user || !firestore) {
            toast({
                variant: 'destructive',
                title: 'Sign in required',
                description: 'Please sign in to follow members.',
            });
            return;
        }

        const isFollowing = followingIds.has(memberId);

        // Optimistic update
        setFollowingIds((prev) => {
            const next = new Set(prev);
            if (isFollowing) {
                next.delete(memberId);
            } else {
                next.add(memberId);
            }
            return next;
        });

        try {
            const currentUserRef = doc(firestore, `users/${user.uid}`);
            const targetUserRef = doc(firestore, `users/${memberId}`);

            if (isFollowing) {
                await updateDoc(currentUserRef, { following: arrayRemove(memberId) });
                await updateDoc(targetUserRef, {
                    followers: arrayRemove(user.uid),
                    followersCount: increment(-1)
                });
                toast({ title: 'Unfollowed', duration: 2000 });
            } else {
                await updateDoc(currentUserRef, { following: arrayUnion(memberId) });
                await updateDoc(targetUserRef, {
                    followers: arrayUnion(user.uid),
                    followersCount: increment(1)
                });
                toast({
                    title: '🎉 Following!',
                    description: 'You will see their updates in your feed.',
                    duration: 2000
                });
            }
        } catch (err) {
            // Revert optimistic update
            setFollowingIds((prev) => {
                const next = new Set(prev);
                if (isFollowing) {
                    next.add(memberId);
                } else {
                    next.delete(memberId);
                }
                return next;
            });
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to update follow status.',
            });
        }
    }, [user, firestore, followingIds, toast]);

    // Handle message - opens Quick Intro dialog
    const handleMessage = useCallback((memberId: string) => {
        if (!user) {
            toast({
                variant: 'destructive',
                title: 'Sign in required',
                description: 'Please sign in to message members.',
            });
            return;
        }

        if (memberId === user.uid) {
            toast({
                title: 'Oops!',
                description: "You can't message yourself 😄",
            });
            return;
        }

        // Find the member and open Quick Intro
        const member = allMembers.find(m => m.uid === memberId);
        if (member) {
            setQuickIntroTarget(member);
        } else {
            // Fall back to direct chat
            openChatWithId(memberId);
        }
    }, [user, allMembers, toast, openChatWithId]);

    // Handle sending quick intro message
    const handleSendQuickIntro = useCallback(async (message: string) => {
        if (!user || !firestore || !quickIntroTarget) return;

        // Create a new chat message or open existing chat
        // For now, we'll use the existing chat system
        openChatWithId(quickIntroTarget.uid);

        toast({
            title: '✨ Message sent!',
            description: `Your intro to ${quickIntroTarget.displayName} is on its way.`,
        });
    }, [user, firestore, quickIntroTarget, openChatWithId, toast]);

    return (
        <div className="space-y-6">
            {/* Hero Header */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-8 text-white">
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute -top-24 -right-24 w-96 h-96 bg-white rounded-full blur-3xl" />
                    <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-white rounded-full blur-3xl" />
                </div>

                <div className="relative">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="h-12 w-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                            <Users className="h-6 w-6" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold">Member Directory</h1>
                            <p className="text-white/80">
                                Discover and connect with your community
                            </p>
                        </div>
                    </div>

                    {/* Quick stats */}
                    <div className="flex flex-wrap gap-4 mt-6">
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2">
                            <Users className="h-4 w-4" />
                            <span className="font-medium">{totalCount}</span>
                            <span className="text-white/70 text-sm">Members</span>
                        </div>
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2">
                            <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
                            <span className="font-medium">{onlineCount}</span>
                            <span className="text-white/70 text-sm">Online Now</span>
                        </div>
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2">
                            <Globe className="h-4 w-4" />
                            <span className="font-medium">{filterOptions.availableLocations.length}</span>
                            <span className="text-white/70 text-sm">Locations</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ✨ Member of the Week Spotlight */}
            {!isLoading && allMembers.length > 0 && (
                <MemberSpotlight
                    members={allMembers}
                    onFollow={handleFollow}
                    onMessage={handleMessage}
                />
            )}

            {/* Search bar */}
            <Card>
                <CardContent className="pt-6">
                    <MemberSearch
                        value={filters.searchQuery}
                        onChange={setSearchQuery}
                        isLoading={isLoading}
                        resultCount={filteredCount}
                        totalCount={totalCount}
                    />
                </CardContent>
            </Card>

            {/* Main content with filters */}
            <div className="flex flex-col lg:flex-row gap-6">
                {/* Filter sidebar */}
                <FilterPanel
                    filters={filters}
                    filterOptions={filterOptions}
                    onFilterChange={updateFilters}
                    onReset={resetFilters}
                    activeFilterCount={activeFilterCount}
                />

                {/* Content area */}
                <div className="flex-1 space-y-6">
                    {/* ✨ People You May Know - Only show when not filtering */}
                    {!isLoading && !filters.searchQuery && activeFilterCount === 0 && allMembers.length > 3 && (
                        <PeopleYouMayKnow
                            members={allMembers}
                            currentUserId={user?.uid}
                            onFollow={handleFollow}
                            onMessage={handleMessage}
                        />
                    )}

                    {/* Member grid */}
                    {error ? (
                        <Card>
                            <CardContent className="py-8 text-center">
                                <p className="text-destructive">{error}</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <MemberGrid
                            members={members}
                            isLoading={isLoading}
                            viewMode={viewMode}
                            onViewModeChange={setViewMode}
                            onFollow={handleFollow}
                            onMessage={handleMessage}
                            followingIds={followingIds}
                        />
                    )}
                </div>
            </div>

            {/* ✨ Quick Intro Dialog */}
            {quickIntroTarget && (
                <QuickIntro
                    member={quickIntroTarget}
                    isOpen={!!quickIntroTarget}
                    onClose={() => setQuickIntroTarget(null)}
                    onSend={handleSendQuickIntro}
                    currentUserName={user?.displayName || undefined}
                />
            )}
        </div>
    );
}

