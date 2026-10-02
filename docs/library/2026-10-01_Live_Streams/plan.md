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

## Round 2 (owner feedback after first live test, 2026-10-01)
Owner: no End button for the host; leaving didn't end the stream; on the phone the red Leave
button was hidden under the chat button; wants a simple recap, TikTok-style tap hearts, and a
vertical picture that fits phones/tablets. Owner pre-approved the merge.

| Fix | Where |
|---|---|
| **End stream** button on the stage + the controls bar ("End stream"), with a confirm dialog → `endRoomAction` → recap | `stream-stage.tsx`, room page |
| **Auto-end:** host page heartbeat every 20 s (`streamHeartbeatAction`); viewers check every 30 s (`endStreamIfHostGoneAction`), and the server ends it after 90 s without a heartbeat (`endedReason: 'host_left'`). The Live Streams list hides such streams | `live-actions.ts`, room page |
| **Controls bar off-screen:** it was centered with `-translate-x-1/2`, which framer-motion's inline transform overrides, so it started at mid-screen and ran off the right edge on phones. Now centered with flex and wraps to two rows | `room-controls.tsx` |
| Tab bar and support button hidden inside rooms (`isImmersiveRoute`) | `lib/immersive-route.ts`, `mobile-tab-bar.tsx`, `floating-support-menu.tsx` |
| **Recap** for streams: watched (unique `viewerIds`), peak (`peakViewers`), reactions, chat | `room-recap.tsx`, `joinRoomAction` |
| **Tap hearts:** taps batched into one `sendReactionAction(…, count)` per second; every screen floats hearts when the shared `reactionsCount` rises | `stream-stage.tsx` |
| **Screen shape:** Studio picker Auto / Vertical / Horizontal (`streamLayout`). The camera is requested in that shape (Chrome crops a webcam); the stage takes the shape and fits any screen (tall streams fill a phone's height) | studio, `stream-stage.tsx`, room page |

Not covered by E2E: the 90-second auto-end (would need a 2-minute wait); the logic is a
server-side time comparison.

## Round 3: "it zooms in" (owner phone test, 2026-10-01)
On the owner's Android phone the stream looked extremely zoomed. Cause: the phone camera sent a
wide picture even when held upright, and the vertical frame (`object-cover` at 9:16, plus Chrome
`crop-and-scale`) kept only about a third of it.
Fix: **never crop.** The stage and the Studio preview always take the camera picture's real shape
(`layoutRatio` uses the video's own ratio once known). The layout only picks what to ask the camera
for, in its native shapes for the widest view (`streamCameraConstraints`: upright 720×960, wide
1280×720, no `aspectRatio`/`crop-and-scale`). If a camera only sends wide pictures, the stream is
wide rather than zoomed. Changing the shape in the Studio restarts the camera, and stale requests
are released. E2E checks that the frame's shape matches the camera picture (host and phone viewer).
Also: Join Requests sits top-right on phones (it covered the controls), and the stream recap header
no longer shows the room's "N peak".

## Round 4: Vertical and Horizontal swapped on Android (2026-10-02)
Owner's phone: choosing Vertical gave a wide picture and Horizontal a tall one. Android Chrome
applies width/height to the camera sensor's own (sideways) orientation before rotating the
picture. Fix (`src/lib/media/stream-camera.ts`, `openStreamCamera`): ask for the wanted shape,
**measure** the picture as viewers will see it, and if it's the wrong shape ask again with
width/height flipped. Remember the flip per device (`localStorage['stream-camera-flip']`) so the
next time is right first try. Still never crops. Used by the Studio and the stream page.
Tests: unit (`stream-camera.test.ts`, 7) and an E2E that simulates a sideways-reading browser.
