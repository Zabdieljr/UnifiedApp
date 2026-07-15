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
- [x] Document TURN in `.env.example`; add a free public test relay default in `.env.local`
      (gitignored) so cross-network audio has a working relay out of the box.
- [ ] (Pending) Provision a **production** TURN relay (own account) + two-device NAT test.

## Phase 2 — Live Polls
- [x] Add poll types to `src/types/rooms.ts`.
- [x] `src/app/actions/room-polls-actions.ts`: create / vote / close / (list handled by client snapshot).
- [x] `src/components/rooms/create-poll-dialog.tsx` (host/moderator).
- [x] `src/components/rooms/room-polls-panel.tsx` (live results + voting).
- [x] Wire a **Polls** button into `RoomControls` + a Sheet panel in the room page.
- [x] Real-time `onSnapshot` subscription to `rooms/{roomId}/polls`.
- [x] Extract vote tallying to pure `src/lib/rooms/poll-utils.ts` and unit-test it via Node
      (11 cases: first vote, re-vote no-op, vote change, closed/invalid rejection, no negatives).
- [ ] (Pending) Manual two-tab UI test; Firestore security rules for the polls subcollection.

## Phase 3 — Shared Stage: screen share + PDF  *(done)*
- [x] Add `stage` field to room doc + `room-stage-actions.ts` (startPdfShare / setStagePdfPage /
      startScreenShare / clearStage). Stage lives on the room doc → streams via room onSnapshot.
- [x] PDF upload → Firebase Storage (`rooms/{id}/stage/...`); render with `react-pdf` through the
      existing `/api/library/pdf-proxy`; presenter page controls sync to all via the stage doc.
- [x] `RoomStage` component renders the shared PDF above the speaker stage; `PresentControl`
      (speakers only) uploads + starts/stops the share.
- [x] Generalized `use-room-audio.ts` → `use-room-media.ts`: pre-negotiates an audio AND a video
      transceiver per peer + tracks senders explicitly, so a camera/screen track attaches/detaches via
      `replaceTrack` with NO renegotiation (chose this over full perfect-negotiation — simpler, safer).
- [x] `getDisplayMedia()` screen share wired end-to-end: `RoomStage` renders the presenter's live
      screen `<video>`; native "Stop sharing" tears the stage down cleanly.
- [ ] (Pending) Two-device NAT test to confirm video actually flows across networks.

## Phase 4 — Whiteboard  *(done)*
- [x] Chose a lightweight `<canvas>` tool (no heavy `@excalidraw` dependency).
- [x] `use-room-whiteboard.ts` streams strokes over RTDB `rooms/{roomId}/whiteboard/strokes`
      (throttled writes while drawing, final flush on pointer-up; normalized coords).
- [x] `room-whiteboard.tsx`: pen/eraser, 6 colors, 3 widths, undo (own last stroke), clear (owner);
      speakers draw, listeners view; opened via the Present menu (`stage.kind: 'whiteboard'`).
- [ ] (Follow-up) Persist a snapshot / wipe RTDB strokes when the board is closed or the room ends;
      RTDB security rules for `rooms/{id}/whiteboard`.

## Phase 5 — Podcast video  *(done)*
- [x] Camera toggle for speakers in `RoomControls`; `RoomParticipant.isCameraOn` +
      `setCameraStateAction`. Camera and screen share are mutually exclusive (one video slot).
- [x] Video tiles in `ParticipantGrid`: a speaker's camera renders inside their (circular) avatar,
      self-view mirrored; avatar shows when camera off. Streams routed via `speakerVideoStreams`.
- [x] Demotion drops outbound video; switching to screen/PDF/whiteboard frees the camera slot.
- [ ] (Follow-up) Optional dedicated grid/"podcast" layout switch (tiles currently reuse the
      circular speaker stage).

## Phase 6 — Hardening & docs  *(in progress)*
- [x] Firestore rules for new room subcollections: `rooms/{id}/polls` (read auth, write denied →
      server actions), `rooms/{id}/moderationLogs` (admin read, write denied).
- [x] RTDB rules for `rooms/{id}/whiteboard/strokes`: validated structure + `authorId === auth.uid`
      (anti-spoofing) on every stroke write.
- [ ] **RTDB full lockdown (follow-up, needs emulator):** the top-level `.write: "auth != null"` is
      load-bearing for chat/presence (incl. cross-user `unreadCounts` writes) and cascades, so it can't
      be tightened blind. Replace with default-deny + per-path scoping, tested against the emulator.
- [ ] Whiteboard snapshot/cleanup on close; optional dedicated podcast grid layout.
- [ ] Optional recording.
- [ ] `walkthrough.md` per shipped feature.
- [ ] **Two-device cross-network test** of audio/video/screen with a real TURN relay.
