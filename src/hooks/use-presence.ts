'use client';

import { useState, useEffect, useCallback } from 'react';
import { ref, set, onValue, onDisconnect, serverTimestamp } from 'firebase/database';
import { rtdb, useUser } from '@/firebase';

export type PresenceStatus = 'online' | 'offline' | 'away';

export interface PresenceState {
    isOnline: boolean;
    status: PresenceStatus;
    lastSeen: number | null;
    isLoading: boolean;
}

/**
 * Hook to manage user presence with toggle capability
 * Writes to Realtime Database at /presence/{userId}
 */
export function usePresence(): PresenceState & {
    setStatus: (status: PresenceStatus) => void;
    goOnline: () => void;
    goOffline: () => void;
} {
    const { user } = useUser();
    const [status, setStatusState] = useState<PresenceStatus>('offline');
    const [lastSeen, setLastSeen] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Listen to own presence
    useEffect(() => {
        if (!user?.uid || !rtdb) {
            setIsLoading(false);
            return;
        }

        const presenceRef = ref(rtdb, `presence/${user.uid}`);

        const unsubscribe = onValue(presenceRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                setStatusState(data.state || 'offline');
                setLastSeen(data.lastSeen || null);
            }
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user?.uid]);

    // Set up presence on mount
    useEffect(() => {
        if (!user?.uid || !rtdb) return;

        const presenceRef = ref(rtdb, `presence/${user.uid}`);

        // Set initial online status
        const goOnlineData = {
            state: 'online' as PresenceStatus,
            lastSeen: serverTimestamp(),
        };

        set(presenceRef, goOnlineData);

        // Set up onDisconnect to mark as offline
        const disconnectRef = onDisconnect(presenceRef);
        disconnectRef.set({
            state: 'offline',
            lastSeen: serverTimestamp(),
        });

        // Cleanup on unmount
        return () => {
            disconnectRef.cancel();
        };
    }, [user?.uid]);

    const setStatus = useCallback((newStatus: PresenceStatus) => {
        if (!user?.uid || !rtdb) return;

        const presenceRef = ref(rtdb, `presence/${user.uid}`);
        set(presenceRef, {
            state: newStatus,
            lastSeen: serverTimestamp(),
        });
        setStatusState(newStatus);
    }, [user?.uid]);

    const goOnline = useCallback(() => setStatus('online'), [setStatus]);
    const goOffline = useCallback(() => setStatus('offline'), [setStatus]);

    return {
        isOnline: status === 'online',
        status,
        lastSeen,
        isLoading,
        setStatus,
        goOnline,
        goOffline,
    };
}
