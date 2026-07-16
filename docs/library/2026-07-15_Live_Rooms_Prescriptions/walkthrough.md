# Walkthrough — Live Rooms Studio: Board, Recommendations, Files & Branding

How the in-room studio surfaces work and where the code lives. Companion to `plan.md` / `task.md`.

## The Room Board (left bulletin rail)
`src/components/rooms/room-board.tsx`, rendered as a `lg:` left rail in
`src/app/(dashboard)/rooms/[roomId]/page.tsx`. A calm, glanceable overview; each module opens its
full panel. Modules: **On stage**, **Recommendations** (+ inline add), **Polls**, **Files**, **Chat**.
One accent color per module, a live pulse header, subtle entrance motion. Desktop-only; on phones the
bottom control-bar buttons cover everything.

## Recommendations ("prescriptions") — full CRUD
- **Where:** the clipboard button in the control bar, or the Recommendations module on the board.
- **Add** (host/moderators): `AddRecommendationDialog` — two tabs: *From shop* (catalog search,
  auto-fills thumbnail/title/price) or *Custom link* (URL + title + thumbnail + note).
- **Edit** (host/moderators): inline on each card — fix the title, link, or note (the "moderator
  pastes/fixes the link" flow).
- **Remove** (host/moderators): trash on each card.
- **Open** (everyone): product → in-app `/shop/products/{id}`; external link → new tab with a confirm.
- **Data:** `rooms/{id}/recommendations`; actions in `room-recommendations-actions.ts`. Persists into
  the recap + the presenter roll-up (Past tab → "Recommendations you've shared").

## Files — shared PDFs + present/delete
- Every PDF shared to the stage is logged to `rooms/{id}/files` (`startPdfShareAction`).
- The board **Files** module lists them. Host/moderators get two buttons per file:
  - **Present** (`presentFileAction`) — puts that PDF back on the stage for the whole room (no
    duplicate history entry; keeps your camera tile on).
  - **Delete** (`deleteFileAction`) — removes it from the history.
- Listeners can tap a file to open it, but don't see the manage buttons.

## Podcast recap (ended rooms)
`RoomRecap` (rendered when `status === 'ended'`) is a per-room summary showing that room's
**recommendations**, **files shared** (PDFs), **poll results**, and **conversation history** (chat,
in a capped scroll area), plus host/duration/peak. Reached from the lobby **Past** tab.

## Speaker tiles
On-stage speaker avatar/video is ~30% larger (80px → 104px) — `sizeClasses.lg` in
`participant-grid.tsx`. Applies to both video feeds and the avatar/icon fallback. The current user's
name gets extra top spacing so the "You" badge doesn't overlap it.

## Gotcha: server actions can't call client functions
`src/types/rooms.ts` is a `'use client'` module, so its *functions* (e.g. `isHexColor`) can't be
called from a server action — only constants/types can be imported. `room-branding-actions.ts` inlines
its own hex check for this reason.

## Branding studio
- **Where:** the paintbrush button in the Room Board header (host/moderators only) →
  `BrandingStudioDialog`.
- **Set:** an **accent color** (preset swatches + custom color picker) and a **logo** (upload to
  `rooms/{id}/branding/...`). "Reset branding" clears it.
- **Applies to:** board header (logo + accent pulse), room header logo, and **idle speaker avatar
  rings** — so the studio and its avatars take the brand. Streams live via the room doc.
- **Data/actions:** `branding?: RoomBranding` on the room doc; `room-branding-actions.ts`
  (`setRoomBrandingAction` / `clearRoomBrandingAction`), host/moderator gated.
- **Studio identity (saved brand):** the studio dialog has a **"Save as my studio identity"** toggle.
  When checked, `setStudioIdentityAction` stores the brand at `studio_identities/{uid}`, and
  `createRoomAction` **auto-applies it to every new room** that host starts. Per-room edits still
  override just that room without changing the saved identity.

## Auth model (consistent across all of the above)
All writes go through **server actions (Admin SDK)**; clients are read-only via Firestore rules
(`rooms/{id}/{recommendations,files}` read=auth, write denied; branding is a room-doc field written by
actions). Management (add/edit/delete/present/brand) is gated to **host + moderators**; listeners view
and click through only.

## Ops
- The **PDF upload fix** required a `rooms/**` Storage write rule — already deployed to `beza-nexus`.
- The presenter roll-up needs the `recommendations` collection-group index — already deployed.
- Verified via `npm run typecheck` + `npm run build`. WebRTC audio/video/screen still need a
  two-device cross-network test with a production TURN relay.
