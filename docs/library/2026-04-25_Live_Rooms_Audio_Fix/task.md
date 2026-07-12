# Task List: Live Rooms Studio

Legend: `[x]` done · `[~]` in progress · `[ ]` todo

## Phase 0 — Documentation & roadmap
- [x] Investigate Live Rooms audio issues (architecture deep-dive + log review).
- [x] Identify root cause of total audio failure (detached HTMLAudioElement & mobile autoplay).
- [x] Identify root cause of missing audio for invited speakers (track injection w/o renegotiation).
- [x] Draft original architectural strategy in `plan.md`.
- [x] Enforce DOM attachment for remote audio (`document.body.appendChild`).  *(committed 10132d7)*
- [x] Explicit `.play().catch(...)` for autoplay interventions.  *(committed 10132d7)*
- [x] Pre-negotiate audio via `pc.addTransceiver('audio', { direction: 'sendrecv' })`.  *(committed 10132d7)*
- [x] Promotion uses `sender.replaceTrack(track)`; demotion uses `replaceTrack(null)`.  *(committed 10132d7)*
- [x] Expand plan/task docs into the full **Live Rooms Studio** roadmap + naming conventions.

## Phase 1 — Audio reliability
- [x] Add **TURN server** support to `ICE_CONFIG` via `NEXT_PUBLIC_TURN_*` env vars.
- [x] Replace the `Math.random()` fake "speaking" simulation with **real Web Audio level
      detection** in the media hook; expose which participants are actually making sound.
- [ ] (Pending) Two-device NAT test with TURN configured.

## Phase 2 — Live Polls
- [x] Add poll types to `src/types/rooms.ts`.
- [x] `src/app/actions/room-polls-actions.ts`: create / vote / close / (list handled by client snapshot).
- [x] `src/components/rooms/create-poll-dialog.tsx` (host/moderator).
- [x] `src/components/rooms/room-polls-panel.tsx` (live results + voting).
- [x] Wire a **Polls** button into `RoomControls` + a Sheet panel in the room page.
- [x] Real-time `onSnapshot` subscription to `rooms/{roomId}/polls`.
- [ ] (Pending) Two-tab vote test; Firestore security rules for the polls subcollection.

## Phase 3 — Shared Stage: screen share + PDF  *(next)*
- [ ] Add `stage` field to room doc + `room-stage-actions.ts` (setStage / clearStage / setPdfPage).
- [ ] Generalize `use-room-audio.ts` → `use-room-media.ts` (optional video/screen track).
- [ ] Add `onnegotiationneeded` **perfect negotiation** (polite/impolite peers, rollback).
- [ ] PDF upload → Firebase Storage; render with `react-pdf`; sync page via stage doc.
- [ ] `getDisplayMedia()` screen capture over the media hook.
- [ ] `RoomStage` component that renders screen/PDF full-width above the speaker stage.

## Phase 4 — Whiteboard  *(next)*
- [ ] Decide: `@excalidraw/excalidraw` dependency vs. lightweight `<canvas>` tool.
- [ ] `use-room-whiteboard.ts` streaming strokes over RTDB `rooms/{roomId}/whiteboard`.
- [ ] Persist snapshot to Firestore on close; collaborators draw, listeners view.

## Phase 5 — Podcast video  *(next)*
- [ ] Camera toggle for speakers/collaborators in `RoomControls`.
- [ ] Video tiles in `ParticipantGrid` (avatar fallback when camera off).
- [ ] Stage-view vs. podcast-grid layout switch.

## Phase 6 — Hardening & docs  *(final)*
- [ ] Optional recording.
- [ ] `walkthrough.md` per shipped feature.
- [ ] Firestore/RTDB security rules review for all new paths.
