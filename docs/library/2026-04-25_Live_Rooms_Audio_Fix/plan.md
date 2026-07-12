# Live Rooms Studio — Master Plan

> **Scope note (2026-07-12):** This effort began as a narrow "WebRTC audio fix" and has
> been expanded into a full **Live Rooms Studio** initiative: reliable audio, presenter
> **screen sharing**, **PDF sharing**, an **Excalidraw-style whiteboard**, **live polls**,
> and **podcast-style video** for promoted collaborators. The original audio root-cause
> analysis is preserved at the bottom of this document for history.

## Vision

Turn Live Rooms from an audio-only Clubhouse clone into a lightweight **live studio**:

- A **host/presenter** runs the room with reliable two-way audio.
- The presenter can **share their screen**, **present a PDF**, or open a **collaborative
  whiteboard** onto a shared "stage" every participant sees.
- The presenter can run **live polls** and see results update in real time.
- When the presenter promotes a listener to **collaborator**, that person gets a mic AND
  can **turn on their camera** — turning the room into a **podcast / panel** with video tiles.

## Architecture decisions

### Media transport: keep the WebRTC mesh (for now), harden it
The current implementation is a **peer-to-peer mesh** (`use-room-audio.ts`): every speaker
opens an `RTCPeerConnection` to every other participant, signaled through the Firestore
subcollection `rooms/{roomId}/webrtc_signals/{pairKey}`.

- **Pro:** zero server media cost, already built, fine for small "podcast" rooms (≤ ~6 active
  media senders).
- **Con:** mesh is `O(n²)` connections. Adding video/screen tracks multiplies bandwidth. It
  will **not** scale to 20 simultaneous video senders.
- **Decision:** Keep the mesh but (a) add a **TURN server** (mesh silently fails across
  strict/symmetric NATs without one — the most likely reason "audio isn't working" in the
  wild), and (b) generalize the hook to carry **audio + optional video/screen** tracks using
  a single pre-negotiated transceiver set + **perfect negotiation** for dynamic track changes.
- **Escalation path (documented, not built):** if rooms need many simultaneous video
  senders, migrate the media layer to an **SFU** (LiveKit / Mediasoup / Agora). The
  `use-room-media` hook is the seam where that swap happens — UI and Firestore state stay put.

### Shared state: Firestore is the source of truth
Room membership, roles, polls, and "what's on the stage" all live in Firestore and stream to
clients via `onSnapshot`. This matches the existing pattern (server actions in
`src/app/actions/`, no client-side writes). The **whiteboard** is the one exception where
per-stroke latency matters — it will use **Realtime Database (RTDB)** for low-latency stroke
streaming, with a Firestore snapshot for persistence.

## Naming conventions (follow these for every new file)

| Concern | Location / pattern |
| --- | --- |
| Server actions | `src/app/actions/room-<area>-actions.ts` (e.g. `room-polls-actions.ts`, `room-stage-actions.ts`) |
| React hooks | `src/hooks/use-room-<area>.ts` (e.g. `use-room-media.ts`, `use-room-whiteboard.ts`) |
| Room UI components | `src/components/rooms/room-<area>-panel.tsx`, dialogs as `<area>-dialog.tsx` |
| Types | extend `src/types/rooms.ts` (one `// ==== <Area> ====` section per feature) |
| Docs | `docs/library/YYYY-MM-DD_<Feature_Name>/` with `plan.md` + `task.md` (+ `walkthrough.md` on completion) |

## Phased delivery

### Phase 0 — Documentation & roadmap ✅ (this session)
Rewrite `plan.md` / `task.md` into the full Studio roadmap with conventions.

### Phase 1 — Audio reliability (this session)
1. **TURN support.** Read `NEXT_PUBLIC_TURN_URL` / `NEXT_PUBLIC_TURN_USERNAME` /
   `NEXT_PUBLIC_TURN_CREDENTIAL` and append to `ICE_CONFIG`. Without TURN, ~15-30% of
   real-world pairs never connect. This is the single highest-leverage audio fix.
2. **Real speaking detection.** Replace the `Math.random()` "speaking" simulation in
   `rooms/[roomId]/page.tsx` with a real Web Audio `AnalyserNode` in the media hook. The hook
   already holds every local + remote `MediaStream`, so it can report *who is actually making
   sound*. This makes ripples truthful and doubles as an audio-flow debugger.

### Phase 2 — Live Polls (this session)
Firestore `rooms/{roomId}/polls/{pollId}`; actions in `room-polls-actions.ts`; UI in
`room-polls-panel.tsx` + `create-poll-dialog.tsx`; a Polls button in `RoomControls`. Any
participant votes once; host/moderators create and close polls; results stream live.

### Phase 3 — Shared Stage: screen share + PDF (next)
- Add a **stage** concept to the room doc: `stage: { kind: 'none'|'screen'|'pdf'|'whiteboard',
  ownerId, pdfUrl?, pdfPage? }`, controlled by `room-stage-actions.ts`.
- Generalize `use-room-audio.ts` → **`use-room-media.ts`** carrying an optional video track
  (camera OR `getDisplayMedia` screen). Add `onnegotiationneeded` **perfect negotiation** so
  adding/removing a video track mid-call renegotiates cleanly (also fixes promoted-speaker
  audio robustly).
- **PDF:** upload to Firebase Storage, render with the already-installed `react-pdf`; sync
  current page through the stage doc so everyone sees the same page.
- **Screen share:** presenter's `getDisplayMedia()` track flows over the media hook; a
  `RoomStage` component renders the remote video full-width.

### Phase 4 — Whiteboard (next)
Excalidraw-style canvas. Prefer installing `@excalidraw/excalidraw`; if the dependency is
undesirable, build a lightweight `<canvas>` tool (pen/rect/arrow/text/eraser). Stream strokes
over **RTDB** `rooms/{roomId}/whiteboard/strokes`; persist a snapshot to Firestore on close.
Collaborators (promoted users) can draw; listeners view.

### Phase 5 — Podcast video (next)
With `use-room-media` already carrying video, add a **camera toggle** for speakers/collaborators
in `RoomControls`, render video tiles in `ParticipantGrid` (fall back to avatar when camera
off), and a layout switch (stage view vs. grid/"podcast" view).

### Phase 6 — Hardening & docs (final)
Two-device NAT test, recording (optional), and a `walkthrough.md` per feature.

## Verification plan
- Every phase must pass `npm run typecheck` (currently clean).
- Audio/video/screen require a **two-device test across different networks** (cannot be
  verified from a single browser session); TURN must be configured for that test to be valid.
- Polls, PDF page-sync, and whiteboard persistence are verifiable in a single browser via two
  tabs.

---

## Appendix — original WebRTC audio root-cause analysis (April 2026, now implemented)

The following three fixes were identified and have since been **committed** in
`use-room-audio.ts` (commit `10132d7`). Kept for history.

1. **Detached HTMLAudioElements (Safari/iOS blocker).** Remote audio was attached to an
   in-memory `new Audio()` never added to the DOM → GC'd / autoplay-suspended. Fixed by
   `document.body.appendChild(el)` + `el.play().catch(...)`.
2. **Missing SDP renegotiation for invited speakers.** Promoting a listener called
   `pc.addTrack` without renegotiating, so the mic never transmitted. Mitigated by
   pre-negotiating `pc.addTransceiver('audio', { direction: 'sendrecv' })` and using
   `sender.replaceTrack(track)` on promotion. (Phase 3 adds full perfect-negotiation for
   robustness across browsers.)
3. **Track cleanup on demotion.** Demotion now calls `sender.replaceTrack(null)`.
