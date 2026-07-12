'use client';

/**
 * useRoomWhiteboard — collaborative whiteboard strokes over Realtime Database.
 *
 * Strokes live at `rooms/{roomId}/whiteboard/strokes/{strokeId}` and stream to
 * every client via a single onValue listener. Writers push whole strokes
 * (throttled while drawing, final on pointer-up), so the board is eventually
 * consistent without high-frequency per-point writes.
 */

import { useCallback, useEffect, useState } from 'react';
import { ref, onValue, off, set, remove } from 'firebase/database';
import { rtdb } from '@/firebase';
import type { WhiteboardStroke } from '@/types/rooms';

export function useRoomWhiteboard(roomId: string) {
    const [strokes, setStrokes] = useState<WhiteboardStroke[]>([]);
    const strokesPath = `rooms/${roomId}/whiteboard/strokes`;

    useEffect(() => {
        if (!roomId || !rtdb) return;
        const strokesRef = ref(rtdb, strokesPath);
        const listener = onValue(strokesRef, (snap) => {
            const val = snap.val() as Record<string, WhiteboardStroke> | null;
            if (!val) {
                setStrokes([]);
                return;
            }
            const list = Object.values(val);
            // Deterministic paint order across all clients
            list.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
            setStrokes(list);
        });
        return () => off(strokesRef, 'value', listener);
    }, [roomId, strokesPath]);

    /** Create or update a stroke (used both while drawing and on completion). */
    const putStroke = useCallback((stroke: WhiteboardStroke) => {
        if (!rtdb || !roomId) return;
        set(ref(rtdb, `${strokesPath}/${stroke.id}`), stroke).catch(() => {});
    }, [roomId, strokesPath]);

    const removeStroke = useCallback((strokeId: string) => {
        if (!rtdb || !roomId) return;
        remove(ref(rtdb, `${strokesPath}/${strokeId}`)).catch(() => {});
    }, [roomId, strokesPath]);

    /** Wipe the whole board. */
    const clear = useCallback(() => {
        if (!rtdb || !roomId) return;
        remove(ref(rtdb, strokesPath)).catch(() => {});
    }, [roomId, strokesPath]);

    return { strokes, putStroke, removeStroke, clear };
}
