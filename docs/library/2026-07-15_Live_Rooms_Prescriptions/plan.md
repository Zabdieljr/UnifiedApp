# Live Rooms — Prescriptions Board (Recommendations)

> **What this is:** During a live room / podcast, the **presenter and moderators** can pin
> recommended items — the user's "prescriptions" — to a shared **board** that every participant
> sees live. Each item is either a **shop product** (auto thumbnail/title/price, deep-links to the
> store) or a **custom link** (any URL with a thumbnail + short note). Listeners tap a card to
> **open/buy**. After the room ends, the board persists: every past podcast has a **recap** showing
> what was recommended, and each presenter has a **roll-up** of everything they've recommended
> across all their podcasts.

## Decisions locked with the user (2026-07-15)
1. **Pinned items:** shop products **and** custom links (hybrid).
2. **History:** per-room recap **plus** a presenter roll-up across all their podcasts.
3. **Listener action:** view + **click through to buy/open** (no "save for later" in v1).

## Naming / compliance — DECIDED
Public-facing label = **"Recommendations"** (`RECOMMENDATIONS_LABEL` constant, single source of truth,
trivial to change). "Prescription" stays an **internal codename only** — this is a natural-products /
wellness brand and a medical-sounding label carries regulatory + liability risk. Internal type/collection
names use the neutral term `recommendation`. A short **non-medical disclaimer** shows on the board
("Recommendations — not medical advice").

## How it fits the existing architecture
Mirrors the patterns already shipped for **polls** and the **shared stage**:
- Firestore subcollection under the room, streamed to clients via `onSnapshot`.
- All writes go through **server actions** (Admin SDK); clients get read-only rules.
- In-room UI is a control-bar toggle + a Sheet panel; management gated to host/moderators.
- Reuses the existing **Shop** catalog (`products/{id}`, `Product = { id, name, price, image, ... }`,
  product page at `/shop/products/{id}`) and Storage upload pattern for custom thumbnails.

## Data model

### Type (add to `src/types/rooms.ts`)
```ts
export type RecommendationKind = 'product' | 'link';

export interface RoomRecommendation {
  id: string;
  roomId: string;
  roomTitle: string;          // denormalized so the presenter roll-up can group without extra reads
  kind: RecommendationKind;

  // Display fields (denormalized so a card renders with zero extra fetches)
  title: string;
  thumbnailUrl?: string;
  note?: string;              // the presenter's short pitch, e.g. "great for tomato blight"

  // kind === 'product'
  productId?: string;
  price?: number;

  // kind === 'link'  (also used for product deep-links)
  url: string;               // external URL, or `/shop/products/{productId}` for products

  // provenance
  pinnedBy: string;
  pinnedByName: string;
  pinnedByRole: 'host' | 'moderator';
  pinnedAt: Date;

  // lightweight engagement
  clickCount: number;
}
```

### Storage
- **Live + recap:** `rooms/{roomId}/recommendations/{recId}` — one doc per pinned item. Streams live
  during the room; persists untouched after the room ends (Firestore subcollections aren't deleted),
  so the **recap reads the exact same subcollection**.
- **Presenter roll-up:** a **collection-group query** on `recommendations` filtered by
  `pinnedBy == presenterUid` (ordered by `pinnedAt desc`), run **inside a server action (Admin SDK)**
  so no client collection-group read rule is needed. Group results by `roomId`/`roomTitle` for display.
- **Custom thumbnails:** uploaded to Storage at `rooms/{roomId}/recommendations/{ts}_{name}` (same
  pattern as the PDF stage upload), or a pasted image URL.
- **Cap:** enforce a max (e.g. 30) recommendations per room in the pin action.

## Server actions — `src/app/actions/room-recommendations-actions.ts`
- `pinRecommendationAction(roomId, userId, payload)` — host/moderator only.
  - `payload = { kind:'product', productId, note? }` → server reads `products/{productId}`,
    denormalizes `title=name`, `thumbnailUrl=image`, `price`, `url='/shop/products/{id}'`.
  - `payload = { kind:'link', url, title, thumbnailUrl?, note? }` → validates URL, stores as-is.
  - Denormalizes `roomTitle`, `pinnedByName`, `pinnedByRole`; enforces the per-room cap.
- `editRecommendationAction(roomId, recId, userId, patch)` — host/moderator **fixes/pastes** an
  existing item's `url`, `title`, `thumbnailUrl`, or `note` after it's pinned (the "moderator fixes the
  link" flow). Product↔link kind stays fixed; edits are field-level.
- `unpinRecommendationAction(roomId, recId, userId)` — host/moderator removes an item.
- `trackRecommendationClickAction(roomId, recId)` — fire-and-forget `clickCount` increment (any
  participant). Best-effort analytics; not on the critical path.
- `getPresenterRecommendationsAction(presenterUserId)` — collection-group query for the roll-up,
  returns items grouped by room `{ roomId, roomTitle, endedAt, items[] }`.
- (Recap reads the room's subcollection directly via client `onSnapshot`/`get` — allowed by rules.)

## Client UI

### Design principle: a dedicated, standalone surface
The board is **its own separate space** — explicitly NOT mixed into the chat, the whiteboard, or the
stage. It has its own control-bar toggle and its own panel; pinned items never appear as chat messages
or stage content. Rationale (per the user): recommendations should be a distinct, always-findable
"postboard," not lost in the conversation. The presenter is present in the room (the host), and the
**moderator can paste, fix, and edit** links on their behalf while the presenter keeps talking.

### In-room (live board)
- **Control bar:** add a **pinboard icon** (e.g. `ClipboardList` / `Sparkles`) with a count badge,
  toggling a **Recommendations Sheet** (same pattern as Polls).
- **Board panel (everyone):** cards showing thumbnail, title, price (products) or domain (links),
  the presenter's note, and an **"Open"** button → routes to `/shop/products/{id}` or the external
  URL (calls `trackRecommendationClickAction`). External links open in a new tab with `rel="noopener"`.
- **Add flow (host/moderator):** an **"Add recommendation"** button → dialog with two tabs:
  - **From shop** — search the `products` catalog (public read), pick one; preview auto-fills.
  - **Custom link** — URL + title + thumbnail (upload or paste) + optional note.
- **Stage rail (nice-to-have, podcast feel):** a compact horizontal thumbnail strip pinned near the
  stage so the board is visible without opening the Sheet — this is the literal "postboard."
- Real-time via `onSnapshot('rooms/{roomId}/recommendations')`, sorted `pinnedAt desc`.

### Post-room history (the "dashboard where you create podcasts")
- **"Past" tab in the Rooms lobby** (`rooms/page.tsx`): today the lobby only queries
  `status in ['live','scheduled']`. Add an **ended-rooms** query (newest first) and a Past tab
  showing recap cards (title, host, date, duration, # of recommendations).
- **Recap view:** the existing `/rooms/[roomId]` page **branches on `status === 'ended'`** to render a
  read-only `<RoomRecap>` (instead of trying to join): title, host, duration, peak participants, and
  the **read-only Recommendations board** (+ optionally poll results). No new route needed.
- **Presenter roll-up:** a section ("Recommended in podcasts") driven by
  `getPresenterRecommendationsAction`, grouped by podcast. Surfaces on:
  - the presenter's **profile** (`/users/{id}`), and/or
  - a **"My Podcasts"** area reachable from the rooms lobby Past tab.

## Security rules (add in Phase 5)
- **Firestore** `firestore.rules`, inside `rooms/{roomId}`:
  ```
  match /recommendations/{recId} {
    allow get, list: if request.auth != null;   // live board + recap
    allow write: if false;                       // pin/unpin/click via server actions
  }
  ```
- **Index** (`firestore.indexes.json`): collection-group `recommendations` composite index on
  `pinnedBy ASC, pinnedAt DESC` for the roll-up query.
- No client collection-group read rule needed (roll-up runs in a server action / Admin SDK).

## Phasing
- **Phase 1 — Live board (core):** type + `room-recommendations-actions.ts` (pin/unpin) + control-bar
  toggle + Sheet board + add dialog (product search + custom link) + real-time subscription.
- **Phase 2 — Persistence & recap:** ended-room branch → `<RoomRecap>`; "Past" tab in the lobby.
- **Phase 3 — Presenter roll-up:** collection-group action + grouped display on profile / "My Podcasts".
- **Phase 4 — Engagement:** `clickCount` tracking + a small "top recommendations" view. (No
  save-for-later — user chose click-through only.)
- **Phase 5 — Hardening:** security rules + index, the `RECOMMENDATIONS_LABEL` constant + non-medical
  disclaimer, `walkthrough.md`.

## Resolved decisions (proceeding with these)
1. **Label:** "Recommendations" (see Naming / compliance above). ✅
2. **Board is a standalone surface** — own control-bar toggle + panel, never inside chat / whiteboard /
   stage. Host **and** moderator can add, and **edit/fix/paste** links after posting. ✅
3. **Roll-up placement:** **both** the presenter profile (`/users/{id}`) and a private "My Podcasts" view. ✅
4. **Past recaps visibility:** the room's **participants** (+ the host), not fully public. ✅
5. **External links:** allowed, **open in a new tab** (`rel="noopener noreferrer"`) with a brief
   "leaving the app" safety confirm; no allowlist in v1 (revisit if abuse appears). ✅

> Deferred: the user's follow-up ("…and also that…") was cut off; capture and slot it in when provided.

## Verification plan
- Phases 1–3 are **fully testable in two browser tabs** (no special network): pin a product + a link
  as host, confirm both tabs see the board live, end the room, confirm the recap and the presenter
  roll-up show the items.
- `npm run typecheck` + `npm run build` clean at each phase (matches the rest of the Live Rooms work).
