# Summary: Live Rooms WebRTC Audio & Chat Fix

**Date:** 2026-04-16
**Branch:** `april15-post-button`

---

## Overview

Live Rooms had no real audio — the mute/unmute button only toggled a React boolean and never touched any microphone or peer connection. This session implemented a full WebRTC mesh audio system and fixed two bugs in the room chat.

---

## 1. WebRTC Peer-to-Peer Audio (new feature)

### Architecture

**Mesh topology:** Every speaker connects to all other participants. Listeners connect to speakers only (receive audio but don't send it). This scales well for small rooms (2–10 speakers).

**Offerer/Answerer role:** For each pair (A, B), the user with the lexicographically smaller UID creates the WebRTC offer. The other side answers. This is deterministic and prevents both sides from creating conflicting offers simultaneously.

**Signaling via Firestore:** Offers, answers, and ICE candidates are exchanged through:
```
rooms/{roomId}/webrtc_signals/{sortedPairKey}/
  offer: { type, sdp }
  answer: { type, sdp }
  offer_candidates/{id}: RTCIceCandidate
  answer_candidates/{id}: RTCIceCandidate
```

**ICE candidate buffering:** Candidates that arrive before `setRemoteDescription` completes are queued and flushed afterwards, preventing dropped candidates.

**Promotion handling:** When a listener is promoted to speaker mid-session, the hook acquires the microphone and adds the audio track to all existing peer connections.

**Mute/unmute:** Enables/disables the local `MediaStreamTrack` — the stream stays open so the connection remains; it just sends silence.

**Deafen:** Mutes all remote `HTMLAudioElement` instances without closing connections.

**Auto-retry:** If a peer connection enters `'failed'` state, it closes and re-establishes automatically.

**Cleanup:** On room leave (unmount), all peer connections are closed, the microphone is released, and all Firestore listeners are detached.

### Current limitation

Uses Google's public STUN servers only (`stun.l.google.com:19302`). Users behind a strict symmetric NAT may not connect. Adding a TURN server to `ICE_CONFIG` in `use-room-audio.ts` would resolve this.

### Files created / modified

- `src/hooks/use-room-audio.ts` — new WebRTC hook (created)
- `src/app/(dashboard)/rooms/[roomId]/page.tsx` — wired hook with `speakerIds` and `allParticipantIds` derived from room snapshot; added `useMemo` import
- `firestore.rules` — added `webrtc_signals` subcollection rules (read/write for authenticated users); deployed

---

## 2. Room Chat Fixes

### Bug 1: Silent failures from missing error handler

The `onSnapshot` for the chat subcollection had no error callback. If the query failed for any reason (index issue, permission error), it would silently return nothing and the chat panel would appear empty. Added:

```tsx
}, (error) => {
    console.error('[RoomPage] Chat snapshot error:', error);
});
```

### Bug 2: Wrong timestamp type

`sendRoomChatAction` was writing `timestamp: new Date()` (a JavaScript `Date` object). This can cause inconsistent ordering because the client clock may differ from the server. Changed to `FieldValue.serverTimestamp()` for reliable server-side timestamps.

### Bug 3: No auto-scroll

`ChatPanel` used `ScrollArea` with no scroll-to-bottom logic. Messages were appended but the scroll position stayed at the top, making the panel appear empty. Fixed by:
- Replacing `ScrollArea` with a plain `overflow-y-auto` div (more reliable for imperative scroll control)
- Adding a `bottomRef` sentinel `<div>` at the end of the message list
- Adding `useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages])` to auto-scroll on every new message
- Added an empty state message: "No messages yet. Say something!"

### Files modified

- `src/app/actions/live-actions.ts` — `timestamp: new Date()` → `FieldValue.serverTimestamp()`
- `src/app/(dashboard)/rooms/[roomId]/page.tsx` — error handler on chat snapshot, ChatPanel rewrite with auto-scroll and empty state

---

## Commits

| Hash | Description |
|------|-------------|
| `ea5cacd` | feat: implement WebRTC peer-to-peer audio for live rooms |
| (pending) | fix: room chat timestamp, error handler, and auto-scroll |

---

## Pending / Not Done

- TURN server integration for users behind strict NAT (needed for production reliability)
- Cleanup of stale `webrtc_signals` documents when a room ends (currently orphaned; a Cloud Function triggered on room status change to `'ended'` would handle this)
- End-to-end test with 3+ participants to verify mesh audio beyond 1-to-1
