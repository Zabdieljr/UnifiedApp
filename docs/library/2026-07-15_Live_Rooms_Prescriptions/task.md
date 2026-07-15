# Task List: Live Rooms — Prescriptions Board (Recommendations)

Legend: `[x]` done · `[~]` in progress · `[ ]` todo

## Phase 0 — Design  *(complete)*
- [x] Clarify pinned items (products + links), history scope (recap + presenter roll-up),
      listener action (click-through). *(user-confirmed 2026-07-15)*
- [x] Write `plan.md` (data model, actions, UI, rules, phasing).
- [x] Label DECIDED: public "Recommendations", internal codename "prescription", + non-medical disclaimer.
- [x] Decisions locked: standalone surface; host+moderator add/edit; roll-up on profile **and**
      "My Podcasts"; recaps visible to participants; external links open in a new tab with a safety confirm.
- [ ] Slot in the user's cut-off "…and also that…" requirement once provided.

## Phase 1 — Live board (core)  *(done)*
- [x] Add `RoomRecommendation` + `RecommendationKind` + `PinRecommendationPayload` to
      `src/types/rooms.ts`; `RECOMMENDATIONS_LABEL` / disclaimer / cap constants.
- [x] `src/app/actions/room-recommendations-actions.ts`: `pinRecommendationAction` (product → fetch
      `products/{id}`; link → validate), `editRecommendationAction` (moderator fixes/pastes the link),
      `unpinRecommendationAction`, `trackRecommendationClickAction`. Host/moderator gated; cap enforced.
- [x] Board is a **dedicated surface** — its own control-bar toggle (`ClipboardList`) + Sheet panel;
      never rendered inside chat / whiteboard / stage.
- [x] `add-recommendation-dialog.tsx`: two tabs (From shop: catalog search; Custom link: url + title +
      thumbnail upload/paste + note).
- [x] `room-recommendations-panel.tsx`: live cards + Open (product → in-app, link → new tab w/ confirm),
      inline edit + remove for host/moderator, non-medical disclaimer.
- [x] Pinboard button (count badge) in `room-controls.tsx` + Sheet in the room page; real-time
      `onSnapshot('rooms/{id}/recommendations')`.
- [x] Firestore rule for `rooms/{id}/recommendations` (get/list auth; write denied) — pulled forward
      from Phase 5 so the live board isn't denied in production.
- [ ] (Nice-to-have) compact **stage rail** of thumbnails for the "postboard" feel.

## Phase 2 — Persistence & recap  *(done)*
- [x] Branch `rooms/[roomId]/page.tsx` on `status === 'ended'/'cancelled'` → read-only `<RoomRecap>`;
      the WebRTC media mesh is forced inert for ended rooms (no join, no mic, no peers).
- [x] `room-recap.tsx`: title, host, duration, peak participants, read-only recommendations grid,
      poll results, non-medical disclaimer.
- [x] `joinRoomAction` now rejects ended/cancelled rooms (defensive, so recap views never re-join).
- [x] **"Past"** tab + ended-rooms `onSnapshot` in `rooms/page.tsx` (recap cards → recap view, newest
      first; single `where` + client sort avoids a composite index).

## Phase 3 — Presenter roll-up  *(done)*
- [x] `getPresenterRecommendationsAction(userId)` — collection-group query (`pinnedBy == user`,
      `pinnedAt desc`), grouped by room, newest first. Runs via Admin SDK (no client CG read rule).
- [x] `firestore.indexes.json`: COLLECTION_GROUP index `recommendations (pinnedBy asc, pinnedAt desc)`.
      **Must be deployed** (`firebase deploy --only firestore:indexes`) for the roll-up to populate;
      until then the action fails gracefully and returns empty.
- [x] `presenter-recommendations.tsx` (reusable): grouped-by-podcast cards linking to each recap,
      click-through open (product → in-app, link → new tab w/ confirm).
- [x] Surfaced as **"Recommendations you've shared"** in the rooms lobby **Past** tab ("My Podcasts").
- [ ] (Easy add) Drop `<PresenterRecommendations userId={profileId} />` onto the public profile
      (`/users/{id}`) for the presenter-profile surface.

## Room Board (bulletin) + fixes  *(done)*
- [x] **Fix PDF/thumbnail uploads:** `storage.rules` had no `rooms/**` write rule (default-deny) →
      "Upload failed". Added `match /rooms/{roomId}/{allPaths=**} { allow write: if auth }`.
      **Deploy required:** `firebase deploy --only storage`.
- [x] **Whiteboard = its own control-bar button** (`Palette`), pulled out of the Present menu; opening
      it keeps your camera tile on (only a screen share shares the single video slot).
- [x] **Shared-files history:** `startPdfShareAction` logs to `rooms/{id}/files`; Firestore read rule
      added; streamed to the client.
- [x] **`room-board.tsx` — left bulletin board** (desktop `lg:` rail): glanceable modules for On-stage,
      Recommendations (+ inline add), Polls, Files, and latest Chat; each opens its full panel. One
      accent per module, live pulse, subtle motion.
- [x] **File CRUD on the board:** host/moderators get **Present** (`presentFileAction`, re-stages a PDF
      without a duplicate history entry) + **Delete** (`deleteFileAction`) per file; listeners view only.
- [x] **Bigger speaker tiles:** on-stage avatar/video ~30% larger (80px → 104px).
- [x] **Branding studio:** `room-branding-actions.ts` (set/clear) + `branding-studio-dialog.tsx`
      (accent swatches/custom + logo upload), opened from a paintbrush in the board header. Applies to
      board header (logo + accent pulse), room header logo, and idle speaker avatar rings. Per-room for
      now (saved per-host studio identity = follow-up).
- [x] **Docs:** `walkthrough.md` written for the board / recommendations / files / branding.

## Phase 4 — Engagement
- [ ] `trackRecommendationClickAction` (increment `clickCount`); call on card Open.
- [ ] Small "top recommendations" summary (per room and/or per presenter).

## Phase 5 — Hardening & docs
- [ ] Firestore rule for `rooms/{id}/recommendations` (get/list auth; write denied).
- [ ] `firestore.indexes.json`: collection-group `recommendations` index (`pinnedBy`, `pinnedAt desc`).
- [ ] Apply `RECOMMENDATIONS_LABEL` + non-medical disclaimer copy.
- [ ] `walkthrough.md`; two-tab verification; `typecheck` + `build` clean.
