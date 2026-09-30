'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { collection, query, orderBy, limit, getDocs, where } from 'firebase/firestore';
import { ref, onValue } from 'firebase/database';
import { useFirestore, rtdb } from '@/firebase';
import { MemberProfile, DirectoryFilters, FilterOptions } from '@/types/member-directory';

const DEFAULT_FILTERS: DirectoryFilters = {
    searchQuery: '',
    roles: [],
    expertise: [],
    interests: [],
    sortBy: 'name',
    sortOrder: 'asc',
};

/**
 * Custom hook for member search with debouncing and filtering
 */
export function useMemberSearch(initialFilters?: Partial<DirectoryFilters>) {
    const firestore = useFirestore();
    const [members, setMembers] = useState<MemberProfile[]>([]);
    const [allMembers, setAllMembers] = useState<MemberProfile[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filters, setFilters] = useState<DirectoryFilters>({
        ...DEFAULT_FILTERS,
        ...initialFilters,
    });
    const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());

    // Fetch all members on mount
    useEffect(() => {
        if (!firestore) return;

        const fetchMembers = async () => {
            setIsLoading(true);
            setError(null);

            try {
                const usersRef = collection(firestore, 'users');
                const q = query(usersRef, orderBy('displayName', 'asc'), limit(500));
                const snapshot = await getDocs(q);

                const membersList: MemberProfile[] = snapshot.docs.map((doc) => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        uid: doc.id,
                        displayName: data.displayName || data.name || 'Anonymous',
                        name: data.name,
                        email: data.email || '',
                        photoURL: data.photoURL || data.avatarUrl,
                        bio: data.bio,
                        role: data.role || 'Member',
                        expertise: data.expertise || [],
                        interests: data.interests || [],
                        location: data.location,
                        website: data.website,
                        socialLinks: data.socialLinks,
                        badges: data.badges || [],
                        isVerified: data.isVerified || false,
                        isAgent: data.isAgent === true,
                        lastActive: data.lastActive,
                        joinedAt: data.createdAt,
                        followersCount: data.followersCount || 0,
                        followingCount: data.followingCount || 0,
                        postsCount: data.postsCount || 0,
                        tags: data.tags || [],
                        primaryInterest: data.primaryInterest,
                    };
                });

                setAllMembers(membersList);
                setMembers(membersList);
            } catch (err) {
                console.error('Error fetching members:', err);
                setError('Failed to load members');
            } finally {
                setIsLoading(false);
            }
        };

        fetchMembers();
    }, [firestore]);

    // Subscribe to online presence
    useEffect(() => {
        if (!rtdb) return;

        const presenceRef = ref(rtdb, 'presence');
        const unsubscribe = onValue(presenceRef, (snapshot) => {
            const val = snapshot.val();
            if (val) {
                const online = new Set<string>(
                    Object.entries(val)
                        .filter(([_, data]: [string, any]) => data.state === 'online' || data.isOnline === true)
                        .map(([id]) => id)
                );
                setOnlineUsers(online);
            }
        });

        return () => unsubscribe();
    }, []);

    // Update members with online status
    useEffect(() => {
        setMembers((prev) =>
            prev.map((member) => ({
                ...member,
                isOnline: onlineUsers.has(member.uid),
            }))
        );
        setAllMembers((prev) =>
            prev.map((member) => ({
                ...member,
                isOnline: onlineUsers.has(member.uid),
            }))
        );
    }, [onlineUsers]);

    // Filter and sort members
    const filteredMembers = useMemo(() => {
        let result = [...allMembers];

        // Text search
        if (filters.searchQuery.trim()) {
            const query = filters.searchQuery.toLowerCase();
            result = result.filter(
                (member) =>
                    member.displayName?.toLowerCase().includes(query) ||
                    member.name?.toLowerCase().includes(query) ||
                    member.email?.toLowerCase().includes(query) ||
                    member.bio?.toLowerCase().includes(query) ||
                    member.expertise?.some((e) => e.toLowerCase().includes(query)) ||
                    member.location?.toLowerCase().includes(query)
            );
        }

        // Role filter
        if (filters.roles.length > 0) {
            result = result.filter((member) =>
                filters.roles.some((role) => member.role?.toLowerCase() === role.toLowerCase())
            );
        }

        // Expertise filter
        if (filters.expertise.length > 0) {
            result = result.filter((member) =>
                filters.expertise.some((exp) =>
                    member.expertise?.some((e) => e.toLowerCase() === exp.toLowerCase())
                )
            );
        }

        // Interests filter
        if (filters.interests.length > 0) {
            result = result.filter((member) =>
                filters.interests.some((int) =>
                    member.interests?.some((i) => i.toLowerCase() === int.toLowerCase())
                )
            );
        }

        // Online filter
        if (filters.isOnline) {
            result = result.filter((member) => member.isOnline);
        }

        // Verified filter
        if (filters.isVerified) {
            result = result.filter((member) => member.isVerified);
        }

        // Sort
        result.sort((a, b) => {
            let comparison = 0;
            switch (filters.sortBy) {
                case 'name':
                    comparison = (a.displayName || '').localeCompare(b.displayName || '');
                    break;
                case 'recent':
                    const aTime = a.joinedAt?.seconds || 0;
                    const bTime = b.joinedAt?.seconds || 0;
                    comparison = bTime - aTime;
                    break;
                case 'active':
                    const aActive = a.lastActive?.seconds || 0;
                    const bActive = b.lastActive?.seconds || 0;
                    comparison = bActive - aActive;
                    break;
                case 'followers':
                    comparison = (b.followersCount || 0) - (a.followersCount || 0);
                    break;
            }
            return filters.sortOrder === 'desc' ? -comparison : comparison;
        });

        return result;
    }, [allMembers, filters]);

    // Extract available filter options from data
    const filterOptions: FilterOptions = useMemo(() => {
        const roles = new Set<string>();
        const expertise = new Set<string>();
        const interests = new Set<string>();
        const locations = new Set<string>();

        allMembers.forEach((member) => {
            if (member.role) roles.add(member.role);
            member.expertise?.forEach((e) => expertise.add(e));
            member.interests?.forEach((i) => interests.add(i));
            if (member.location) locations.add(member.location);
        });

        return {
            availableRoles: Array.from(roles).sort(),
            availableExpertise: Array.from(expertise).sort(),
            availableInterests: Array.from(interests).sort(),
            availableLocations: Array.from(locations).sort(),
        };
    }, [allMembers]);

    // Update filters
    const updateFilters = useCallback((updates: Partial<DirectoryFilters>) => {
        setFilters((prev) => ({ ...prev, ...updates }));
    }, []);

    // Reset filters
    const resetFilters = useCallback(() => {
        setFilters(DEFAULT_FILTERS);
    }, []);

    // Set search query with debounce handled by the component
    const setSearchQuery = useCallback((query: string) => {
        setFilters((prev) => ({ ...prev, searchQuery: query }));
    }, []);

    return {
        members: filteredMembers,
        allMembers,
        isLoading,
        error,
        filters,
        filterOptions,
        updateFilters,
        resetFilters,
        setSearchQuery,
        totalCount: allMembers.length,
        filteredCount: filteredMembers.length,
    };
}
