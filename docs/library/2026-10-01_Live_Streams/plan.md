# Live Streams: real camera & mic (small audiences) — Plan (2026-10-01)

> **Owner report:** "camera and mic not working on live stream". Finding: Live Streams was a
> prototype. The Studio never opened the camera or mic, the device checks were hard-coded
> "Ready", the viewer count was random, and the watch page showed a mock stream.
> **Owner decision:** make it real for small audiences, on the same free tech as Live Rooms.

## Approach
A Live Stream is a **Live Room with `format: 'stream'`**. That reuses the working, tested pieces:
the WebRTC engine (`use-room-media`), Firestore signaling and rules, join/leave, chat, reactions,
moderation, end/recap. No new collection and no rules change.

| Piece | Change |
|---|---|
| `src/types/rooms.ts` | `format?: 'room' \| 'stream'`, `streamCategory?` on rooms and create data |
| `createRoomAction` | stores `format`/`streamCategory`; title trimmed and required (max 120) |
| `getLiveStreamsAction` | lists live/scheduled rooms with `format: 'stream'` (was the empty `live_streams` collection) |
| `/live/studio` | real camera + mic preview, live mic level meter, real device checks; **Go Live** creates the stream and opens it |
| `/rooms/[id]` | stream layout: the host's camera (or shared screen) is the big picture; host's camera and mic start automatically |
| `/live/[id]` | redirects to `/rooms/[id]` (old mock watch page removed) |
| `/rooms` list | hides streams (they're listed under Live Streams) |
| `use-room-media` | caps outgoing video at 600 kbps so a host can serve ~15–20 viewers on a home connection |

## Limits (be honest with the owner)
- Peer-to-peer: the host uploads one copy per viewer. Comfortable up to about 15–20 viewers
  (`maxParticipants` is already 20). Bigger audiences need a paid streaming service later.
- No recording yet.
- About 15–30% of networks (strict corporate/mobile NATs) need a TURN relay to connect; the
  engine supports `NEXT_PUBLIC_TURN_*`, which isn't configured yet (env change = hard gate).

## Found while building: video engine bug (also affected Live Rooms)
In each pair of participants one side offers and the other answers (smaller UID offers). The
answerer created its audio/video transceivers **before** applying the remote offer. Browsers never
match those to the offer's m-lines, so they create new ones; the answerer's mic/camera stayed on
unused transceivers and **never reached the other person**. In Live Rooms this meant a speaker
could be silent/invisible to some listeners, depending on account IDs.
Fix (`src/hooks/use-room-media.ts`): only the offerer pre-creates transceivers; the answerer
attaches its mic/camera to the transceivers the offer created (set to `sendrecv`) before answering.
Verified both orders (host offers / host answers) with a debug run, then the permanent E2E.

Two more bugs fixed on the way: Go Live failed because `createRoomAction` sent `undefined`
(empty description, no room category) to Firestore. Description is now stored as text and
undefined fields are dropped.
