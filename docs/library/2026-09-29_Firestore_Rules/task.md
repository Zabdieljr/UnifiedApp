# Database Rules Hardening — Tasks

Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on the owner

## Phase 1: rules + proof (PR on `sep29-firestore-rules`)
- [x] Inventory every client-side Firestore / Realtime DB / Storage read and write
- [x] Snapshot the live rules into `rules-previous/` (verified byte-identical to production on 2026-09-29)
- [x] Firestore: consultations merged into one block, participants/staff only (+ in-call chat)
- [x] Firestore: `calls` (WebRTC) limited to the consultation's participants; duplicate block removed
- [x] Firestore: `courses` writes gated by the role's live `Academy` edit/delete permission
- [x] Firestore: `orders` list own-only; admin collection-group read; own `users/{uid}/orders` read
- [x] Firestore: `conversations` + messages participants only, sent as yourself
- [x] Firestore: `credit_transactions` create Admin-only; `site_config` hard-coded email removed
- [x] Realtime DB: root read/write grant removed; per-path rules for chats, chat rooms, typing, read receipts
- [x] Storage: brand/products/studio/ingredients/library/topics/contents/sponsors/test-uploads writes Admin-only
- [x] `/consultations` page queries only the member's own consultations (no new index needed)
- [x] Emulator test suite `npm run test:rules`: 46 tests; the old rules fail 32 of them
- [x] typecheck · lint (0 errors) · unit tests · build · E2E 52/52
- [x] Merged #155; App Hosting rollout of 8a5720d SUCCEEDED
- [x] Rules deployed 2026-09-29 (owner approved); live rules verified identical to repo; E2E 51/52, the one failure (admin Orders crash, a useMemo bug unrelated to rules) is fixed in #156

## Phase 2: data moves (separate PRs)
- [ ] Private user fields (email, phone…) out of `users/{uid}` → server-only doc; then tighten `users` reads
- [ ] Library file URLs served only after an entitlement check (Storage download tokens bypass rules)
- [ ] `discounts`: validate codes in a server action, then stop client listing
- [ ] Live Rooms `webrtc_signals` + whiteboard scoped to room participants
- [ ] Rules tests in CI (needs Java + firebase-tools in the workflow)

## Found along the way (not changed here)
- Storage has no write rule for `homepage/` (shop admin hero banner) or `discover_assets/`
  (Discover Studio), so those uploads are denied today. Decide whether they should be Admin uploads.
