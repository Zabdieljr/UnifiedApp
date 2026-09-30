# Mykywa Mobile — Review (2026-09-30)

> Read-only review of the Flutter app `Elias-Desk/Mykywa-Mobile` and its Firebase project
> `mykywa-mobile` (plan: Spark / free), requested by the owner to plan mobile for Beza 2.0.
> Nothing was changed in that repo or project.

## What it is
- A **Flutter** app (Android, iOS, web): 183 Dart files, about 42.7k lines. Features: sign-in,
  community feed, chat with voice notes, 1-to-1 video calls (WebRTC), crops and pests knowledge,
  consultations and scheduling, wallet, reviews, a Stripe shop with an admin panel, an academy
  (courses, curriculum, player, certificates), and an AI assistant.
- Server code: 7 Cloud Functions (shop payments and webhook, academy purchase, redemption and
  webhook, new-post trigger, AI assistant).
- **Git state:** the default branch `workspace` is from February. All real work sits on 25 dated
  branches; the newest are `may3-build-academy-implm` and `may2-debug` (2026-05-09). Nothing
  was merged back. About 41k `functions/node_modules` files are committed.

## What's good
- Payment functions require sign-in and **re-price everything on the server** from the product
  and course documents. The client never sets the price.
- Stripe keys are stored as Firebase secrets (`defineSecret`), not in code.
- `.env` is gitignored; the only value the app reads from it is the Stripe *publishable* key
  (public by design). The Firebase config keys in the repo are also public by design.

## Problems found
| # | Severity | Where | Problem |
|---|---|---|---|
| 1 | 🔴 **Critical, live** | Firestore rules, `users/{userId}` | Users can update their own profile with **no field allowlist**, and `isAdmin()` reads `users/{uid}.role`. **Any signed-in user can make themselves admin.** Live since 2026-04-21 |
| 2 | 🟠 Live | `posts/{postId}` | Any signed-in user can edit anyone's post |
| 3 | 🟠 Live | `transactions/{id}` | Any signed-in user can create transaction records (wallet history) for anyone |
| 4 | 🟠 Live | `users/{userId}` | Every signed-in user can read every profile (emails, phone) |
| 5 | 🔴 Repo only | `database.rules.json` | Root read/write for any signed-in user (no Realtime Database exists on the project yet, so not live) |
| 6 | ⚠️ Broken | Rules deploy | The live rules are from April. Shop, academy, chat and calls rules were **never deployed**, so those features are denied in production |
| 7 | ⚠️ Broken | Functions | Only `onPostCreated` is deployed. Payments, academy purchase and AI aren't: the project is on **Spark**, and those functions need **Blaze** |
| 8 | ⚠️ Broken | AI assistant | `smartScheduleAssistant` is a Genkit flow, not a callable function, so the app can't call it. Its prompt says "yoga and fitness classes" (template text) |
| 9 | ⚠️ Hygiene | Repo | 25 unmerged branches; `node_modules` committed |

## Fix applied (2026-09-30, owner approved)
- **Live rules on `mykywa-mobile` fixed and verified:** #1 (self-promotion to admin, plus
  self-granted `walletBalance`), #2 (post tampering) and #3 (forged transactions) are closed.
  Built on the exact live rules; only those three blocks changed. Emulator: 22/22 (the old rules
  fail 9 of them). The live release was re-read afterwards and matches the tested file.
- Before the fix, no sign of abuse: 8 users (6 farmers, 1 demo expert, 1 admin created
  2026-04-12), and the 2 non-zero wallets are the demo accounts.
- Recorded on branch `sep30-security-rules-fix` in `Elias-Desk/Mykywa-Mobile` (repo rules
  patched the same way, rollback snapshots in `rules-previous/`, notes in
  `docs/2026-09-30_security_rules_fix.md`). No PR opened in that repo.
- Still open: #4 (every member can read every profile), #6–#9.

## The bigger picture
Mykywa exists in **three places that drift apart**:
1. This Flutter app (project `mykywa-mobile`).
2. The web version: the frozen `client-webbapp-mykywa` branch of UnifiedApp. It's **140 commits
   behind** `master`, so it has none of the 2026-09-29 security work.
3. Another Firebase project behind that web branch (configured via secrets; likely "MYKYWA
   FULL").

Most features exist twice (feed, chat, shop, academy, consultations, crops/pests), built
separately, on different databases.

## Recommendation
1. **Now (owner approval needed; deploying rules to another project is a hard gate):** close
   hole #1 on the live `mykywa-mobile` rules. Keep everything else identical, and allow users to
   update only non-privileged profile fields (no `role`). Ideally close #2–#4 in the same small
   change.
2. **2.0 direction (per the owner's decision: installable web app first):** Mykywa becomes a
   **brand on the UnifiedApp platform** (Brand Kit + Agriculture pack), installable on phones
   as a web app. The web fork and the separate projects are retired once members and data are
   moved.
3. **The Flutter app keeps going.** The owner is actively building it and plans to merge it with
   this web app later, as one shared "Beza mobile" app on the same backend. Mobile work is
   scheduled after the current web task list.
