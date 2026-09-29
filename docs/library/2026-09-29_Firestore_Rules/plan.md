# Database Rules Hardening — Plan

> **What this is:** The server actions are now locked down (Stage 2), but the database rules
> still let a signed-in user bypass the app and read or write data **directly from their
> browser** with the Firebase SDK. This task rewrites `firestore.rules`,
> `database.rules.json` (Realtime DB) and `storage.rules` to allow exactly what the app
> legitimately does, proves it with emulator tests, and then deploys.
> **Deploying rules is a hard gate** (`firebase deploy --only firestore:rules,database,storage`,
> which App Hosting does NOT do). The owner approves the deploy.

## Findings (2026-09-29)
### Realtime Database — 🔴 critical
- Root rule `".read": "auth != null", ".write": "auth != null"`. In RTDB, **a grant at a parent
  can't be revoked by a child rule**, so every signed-in user can read and write **every private
  chat**, chat room, user chat index, and presence entry. The careful per-chat rules below are
  dead code.
- Fix: remove the root grants. Explicit rules per path (`chats`, `chatRooms`, `userChats`,
  `presence`, `rooms/*/whiteboard`), with validation.

### Storage — 🔴
- Any signed-in user can **overwrite** brand logos/favicons, product images, studio assets,
  topics/contents/sponsors images, and library PDFs.
- `library/**` is readable by any signed-in user, so **paid PDFs can be downloaded without
  buying**.
- Fix: admin/staff-only writes via custom claims (`request.auth.token.role`); user-scoped paths
  (`avatars/{uid}`, `posts/{uid}`) stay owner-only. Library reads go through the server
  (entitlement checked) or signed URLs.

### Firestore — 🔴/🟠
| Collection | Problem |
|---|---|
| `courses` | **Any signed-in user can write** ("TEMPORARY"): change prices or content. The Academy Studio writes from the browser, so the new rule is Admin or the `Academy.edit` permission |
| `orders` | `list` for any signed-in user: **everyone's orders and shipping addresses** |
| `conversations` + `messages` | `list` for any signed-in user, and messages `get/list` for any signed-in user: **all DMs** |
| `consultations` | Defined **twice** (the second wins); `list` for any signed-in user |
| `discounts` | Listable by any signed-in user (all promo codes) |
| `users` | `list`/`get` for any signed-in user, used by the member directory, but documents include **email and other private fields** |
| `users/*/credit_transactions` | `create` by any signed-in user, for **any** user |
| `library_documents` | Readable by any signed-in user **including the file `url`** (paywall bypass) |
| `site_config` | Write rule includes a hard-coded owner email |
| `calls`, `rooms/*/webrtc_signals` | Open read/write for any signed-in user (needed for WebRTC signaling; scope to call/room participants) |

## Approach
1. **Inventory** every client-side read/write (done for the first pass: ~30 Firestore
   collections plus RTDB `chats`, `chatRooms`, `userChats`, `presence`, `.info/connected`).
2. **Emulator test suite** (`@firebase/rules-unit-testing`, Java 21 is available). Each
   collection gets "allowed" tests (what the app legitimately does) and "denied" tests (the
   abuse cases above).
3. Rewrite the rules until all tests pass. Then run the E2E suite against the emulator-backed
   app where possible.
4. **Data moves** where rules alone can't help:
   - private user fields → a server-only `users/{uid}/private` doc
   - library file URLs → server-served only
   Each in its own PR.
5. The owner approves → deploy the rules → run the live smoke test + QA agent.

## Rollback
Keep the currently deployed rules as `*.rules.previous` in the repo. Re-deploying them is one
command.
