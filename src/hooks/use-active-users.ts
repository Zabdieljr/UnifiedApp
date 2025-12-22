'use client';

import { useState, useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import { doc, getDoc } from 'firebase/firestore';
import { rtdb, useFirestore, useUser } from '@/firebase';

export interface ActiveUser {
    id: string;
    name: string;
    avatar?: string;
    online: boolean;
}

/**
 * Hook to fetch and subscribe to active (online) users that the current user follows
 * from Realtime Database presence
 */
export function useActiveUsers(maxUsers: number = 10) {
    const firestore = useFirestore();
    const { user } = useUser();
    const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [followingList, setFollowingList] = useState<string[]>([]);

    // Fetch the current user's following list
    useEffect(() => {
        if (!user?.uid || !firestore) return;

        const fetchFollowing = async () => {
            try {
                const userDoc = await getDoc(doc(firestore, 'users', user.uid));
                if (userDoc.exists()) {
                    const data = userDoc.data();
                    setFollowingList(data.following || []);
                }
            } catch (error) {
                console.error('[useActiveUsers] Error fetching following list:', error);
            }
        };

        fetchFollowing();
    }, [user?.uid, firestore]);

    // Subscribe to presence and filter by following list
    useEffect(() => {
        if (!rtdb || !firestore) {
            setIsLoading(false);
            return;
        }

        const presenceRef = ref(rtdb, 'presence');

        const unsubscribe = onValue(presenceRef, async (snapshot) => {
            const val = snapshot.val();
            if (!val) {
                setActiveUsers([]);
                setIsLoading(false);
                return;
            }

            // Get online user IDs (check both data formats for backwards compatibility)
            const onlineUserIds = Object.entries(val)
                .filter(([id, data]: [string, any]) => {
                    // Support both formats: { state: 'online' } and { isOnline: true }
                    const isOnline = data.state === 'online' || data.isOnline === true;
                    const isNotSelf = id !== user?.uid;
                    return isOnline && isNotSelf;
                })
                .map(([id]) => id)
                .slice(0, maxUsers);

            if (onlineUserIds.length === 0) {
                setActiveUsers([]);
                setIsLoading(false);
                return;
            }

            // Fetch user details from Firestore
            try {
                const userPromises = onlineUserIds.map(async (uid) => {
                    const userDoc = await getDoc(doc(firestore, 'users', uid));
                    if (userDoc.exists()) {
                        const data = userDoc.data();
                        return {
                            id: uid,
                            name: data.displayName || data.name || 'User',
                            avatar: data.photoURL || data.avatarUrl || '',
                            online: true,
                        };
                    }
                    return null;
                });

                const users = (await Promise.all(userPromises)).filter(Boolean) as ActiveUser[];
                setActiveUsers(users);
            } catch (error) {
                console.error('[useActiveUsers] Error fetching user details:', error);
            }

            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [firestore, maxUsers, followingList, user?.uid]);

    return { activeUsers, isLoading };
}
