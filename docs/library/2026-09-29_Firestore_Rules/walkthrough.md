# Database Rules Hardening — Walkthrough

## What changed and why
The app writes through server actions (Admin SDK, which ignores rules), but the browser SDK
talks to the database directly, so the **rules are the only thing stopping a signed-in user
from reading or changing data they shouldn't**. This change closes the holes listed in
`plan.md` while allowing everything the app's screens actually do.

| Area | Before | After |
|---|---|---|
| Realtime DB | Any signed-in user could read/write **everything** (all private chats) | No root grant. Chats and rooms are participants only; you can only send as yourself, only mark your own read receipts, only set your own typing flag. Chat rooms and participant lists are created by server actions only |
| `consultations` | Any signed-in user could list all. Defined twice (duplicates are OR'ed, so the loose one won) | One block. Staff (Admin/Advisor) see all; others see only consultations where they're `userId`, `clientId` or `consultantId`. In-call chat is participants only |
| `calls` (video signaling) | Open to any signed-in user, defined twice | Only the consultation's client, consultant, or an Admin |
| `courses` | Anyone signed in could edit (prices, content) | Needs the role's `Academy` edit (create/update) or delete permission, read live from `roles/{role}` |
| `orders` | Anyone signed in could list every order (addresses) | Own orders only; Admins via collection-group queries (the admin Orders screen was broken before this) |
| `conversations` | Anyone could list conversations and read all messages | Participants only |
| `credit_transactions` | Anyone could create a transaction for anyone | Admin only (server actions do the real writes) |
| `site_config` | Hard-coded owner email | `isAdmin()` (the owner has the Admin claim) |
| Storage staff folders | Any signed-in user could overwrite logos, product images, library PDFs… | Admin claim only. User folders (avatars, posts, chat, rooms) unchanged |

## Where the code lives
- Rules: `firestore.rules`, `database.rules.json`, `storage.rules`
- Rollback snapshot of production (2026-09-29): `rules-previous/`
- Tests: `rules-tests/*.test.ts`, run with `npm run test:rules` (`scripts/test-rules.mjs` starts
  the emulators with a `demo-` project id, so nothing real is touched, and cleans up the emulator
  processes that Windows leaves behind)
- App change: `src/app/(dashboard)/consultations/page.tsx`

## Helper worth knowing: `hasPermission(feature, action)`
Firestore rules can now check the same RBAC table as the app: the role comes from the auth claim
(or the `/users` doc if the claim is missing), and the permission comes from `roles/{role}`. Custom
roles like "Community Admin" work automatically. Each check costs one document read.

## Deploy order (hard gate: owner approves)
1. Merge the PR → App Hosting rolls out the `/consultations` change. It works with both old and new rules.
2. After the rollout is live:
   `firebase deploy --only firestore:rules,database,storage --project beza-nexus`
3. Run the QA agent (`npm run e2e`) against live.

The reverse order would break `/consultations` for non-staff members until the app rolled out.

## Rollback
Copy the snapshot back, deploy, then restore the working tree:
```
cp rules-previous/firestore.rules rules-previous/database.rules.json rules-previous/storage.rules .
firebase deploy --only firestore:rules,database,storage --project beza-nexus
git checkout -- firestore.rules database.rules.json storage.rules
```
