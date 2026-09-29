# Task List: Safety Net & Baseline

Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on user decision

## Phase −1 — Orientation *(done)*
- [x] Read the README, configs, CI workflows, rules, docs/library, and prompts.
- [x] Map the architecture: providers, Firebase admin/client, RBAC, server actions, Rooms.
- [x] Write `plan.md`, `task.md`, `state.md`.
- [?] User answers the open questions in `state.md` → **Open questions**.

## Phase 0 — Baseline snapshot (no code changes)
- [x] Created daily branch `sep28-safety-net` from `master`.
- [x] `npm ci`: OK. Audit: 6 critical / 24 high (see `state.md`).
- [x] `npm run typecheck`: **0 errors**.
- [x] `npm run build`: **passes**, 96/96 pages. Admin SDK credential errors logged (not fatal).
- [?] Local Admin SDK credentials, needed for the click-through (see `state.md` risk 6).
- [ ] Dev-server click-through of every sidebar route as Admin (and one non-admin role). Record
      what loads, errors, or hangs. The user signs in with Google; Claude runs the server and
      records results.
- [ ] Inventory the Firestore collections used in code vs `firestore.rules` → list gaps and
      duplicates (known: `consultations` is defined twice).

## Phase 0.5 — Urgent security fix: roles/users *(user-approved 2026-09-28)*
- [x] `src/lib/security/require-auth.ts`: `requireUser` / `requireRole` / `requirePermission`.
      - Verifies the ID token.
      - Gets the role from fresh custom claims, falling back to `users/{uid}.role`.
      - Plain module (not `'use server'`), so it can't be called from the browser.
- [x] `role-actions.ts`: save/seed/create/delete/assign/migrate now take `idToken` first and
      require **Admin**.
      - `assignRoleAction` audits the verified caller instead of a client-supplied id.
      - `getRolesAction`'s auto-seed uses a private helper.
      - Reads (`getRolesAction`, `getRoleByNameAction`, `checkPermissionAction`) are unchanged.
- [x] `actions.ts`: `createUserAction` requires `Users.edit`. `deleteUserAction(idToken, uid)`
      requires `Users.delete` and blocks deleting yourself. Admin is always allowed.
- [x] `/api/debug-roles` deleted (no callers).
- [x] Upgraded `next` 16.0.8 → **16.3.6** (exact pin). `npm audit` no longer flags `next`.
      Critical advisories 6 → 5. Typecheck 0 errors, build passes 96/96.
- [x] Fixed the cold-start bug: `lib/firebase/admin-app.ts` default export is now a Proxy that
      initializes the default app on first use of `admin.firestore/auth/database/storage/...`.
      - `firebase/admin.ts` also exports `getAdminApp`.
      - Two type-only references (`ai-summary/actions.ts`, `topic-actions.ts`) now import from
        `firebase-admin/firestore`.
      - Verified: the build log no longer shows "default Firebase app does not exist".
- [ ] User: install the Google Cloud CLI, then run `gcloud auth application-default login` and
      `gcloud auth application-default set-quota-project <beza-nexus project id>`.
- [ ] Re-run the build and confirm the "Could not load the default credentials" errors are gone.
- [x] Callers updated: users/roles page, create-role-dialog, add-user-dialog,
      delete-user-dialog. Typecheck 0 errors, build 96/96.
- [x] Owner tested locally on 2026-09-29 against live beza-nexus data. The server log confirms
      each action verified the Admin ID token:
      - `saveRolesAction` ✅
      - `createUserAction` ✅ (test user "Will Del3ete")
      - `deleteUserAction` ✅
      - Not exercised: create role, and the non-admin denial path (no second account).
- [x] **PR #146 merged to `master` on 2026-09-29 (merge `2ccbf16`). The rollout was live about 6
      min later.**
      - Live checks: `/`, `/register`, `/community`, `/users`, `/users/roles`, `/academy`,
        `/shop` all return 200.
      - `/api/debug-roles` now returns **404** (it returned 200, exposing user emails/roles,
        right before the merge).
      - Note: `/_next/image` returns 404 on App Hosting for every remote host (pre-existing,
        platform behavior), so image fixes on live must be checked visually.
- [x] Fixed a pre-existing bug found 2026-09-29 while testing locally: Academy seed data uses
      the avatar `https://github.com/shadcn.png`, but `github.com` wasn't in `next.config.mjs`
      `images.remotePatterns`.
      - `next/image` threw a runtime error that **broke the Community page** (via
        FeaturedAcademySpotlight).
      - Added `github.com` to `remotePatterns`. Verified: `/community` returns 200 and the
        image proxy returns 200.

## Phase 1 — Agent memory & project map (docs only)
- [ ] Write the root `CLAUDE.md` (stack, commands, conventions, do-not-touch list).
- [ ] Write `module-map.md` (routes / components / actions / collections / rules per module).
- [?] Optional: `.claude/agents/rules-auditor.md`, `.claude/agents/regression-checker.md`.

## Phase 2 — Automated guardrails (tooling only)
- [ ] ESLint flat config + fix the `lint` script (warnings only at first).
- [ ] Vitest setup + first unit tests (poll-utils, plan-helpers, user-id-encoder, role-constants
      consistency).
- [ ] Firebase Emulator config + rules tests that lock in current `firestore.rules` /
      `storage.rules` behavior.
- [ ] Emulator seed script (one user per role, sample room/post/product).
- [ ] Playwright smoke suite (login, main routes load, post, join room, add to cart). Uses the
      Auth emulator or email/password test users, because Google sign-in can't be automated.
- [ ] `.github/workflows/pr-check.yml` (typecheck + lint + tests + build on PRs to `master`).

## Phase 3 — Deployment hygiene
- [x] Deploy branches confirmed: `master`, `staging`, `client-webbapp-mykywa` (see `state.md`).
- [x] `master` deploys to live `beza-nexus`.
- [x] Decided: **don't** sync `staging` / `client-webbapp-mykywa`. Work goes feature branch → `master`.
- [ ] Retire `deploy-staging.yml`, `deploy-production.yml`, `deploy-client.yml` (own PR). Add a
      note to `docs/MULTI_CLIENT_WORKFLOW.md` that App Hosting now deploys branches.
- [ ] Move the root `build_log*.txt` / `build_errors.txt` into an archive folder.

## Phase 4 — Security hardening (behavior changes; needs approval per step)
- [ ] Shared `requireUser` / `requireRole` helper (ID-token based).
- [ ] `role-actions.ts`
- [ ] `actions.ts` user admin (create/delete user)
- [ ] `/api/debug-roles`
- [ ] Money: `subscription-actions.ts`, `credit-actions.ts`, `billing-actions.ts`
- [ ] Rooms: `room-*-actions.ts`, `live-actions.ts`
- [ ] Remaining action modules
