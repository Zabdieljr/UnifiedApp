# State — Safety Net & Baseline

A snapshot of where the project stands as of **2026-09-28**. Update it at the end of every phase.

## Repo
- Branch in use: `sep27-cloudeagent`, identical to `master` @ `7beb16d` (PR #145, Live Rooms
  studio identity + recap chat). Working tree is clean.
- `origin/staging` is **137 commits behind** `master`.
- About 75 remote branches, named `<mon><day>-<topic>` (e.g. `jul15-liverooms-upgrade`).
- `.env` and `docs/RAW_SERVICE_ACCOUNT.json` are gitignored and not tracked (verified).

## Health checks — BASELINE (2026-09-28, branch `sep28-safety-net` @ `7beb16d`, Node 22.19 / npm 10.9)
| Check | Status |
|---|---|
| `npm ci` | ✅ 890 packages installed. `npm audit`: 104 vulns (6 critical, 24 high); production deps alone: 100 (6 critical) |
| `npm run typecheck` | ✅ **0 errors**. `build_errors.txt` is stale and can be archived |
| `npm run build` | ✅ Compiled in 87s, **96/96 pages** generated. Logged runtime errors during page generation (below) are non-fatal |
| `npm run lint` | Broken: `next lint` was removed in Next 16, and there's no ESLint config |
| Tests | None exist |
| CI on PRs | None. The workflows only deploy |
| Production deploy trigger | `deploy-production.yml` triggers on `main`, which doesn't exist. The repo uses `master` |

## Known risks (found during orientation, 2026-09-28)
1. **Most server actions don't check who is calling.** Only 5 action files call
   `verifyIdToken` (`billing`, `consent`, `disclaimer`, `report`, parts of `actions.ts`). The
   others accept `userId` from the browser as a plain argument.
   - Examples: `assignRoleAction(userId, roleName)`, `deleteUserAction(uid)`, and all
     `room-*-actions`.
   - Because server actions are public endpoints, a signed-in user could likely give themselves
     Admin or pretend to be a room host.
2. **`safe-action.ts` is unused, and it wouldn't work as written.** It reads a `session` cookie,
   and nothing in the app ever creates one (`createSessionCookie` never appears).
3. **`/api/debug-roles` has no auth check** and returns every user's email and role.
4. **Firestore rules deny client writes** for rooms, polls, and recommendations. That's only safe
   if the server actions verify the caller, and they don't (see 1).
5. **Vulnerable dependencies:** npm flags `next@16.0.8` as having a known vulnerability.
   - The critical advisories include "Next Server Actions Source Code Exposure" and DoS issues.
     These matter a lot here because the whole app runs on server actions.
   - Other critical advisories: `jspdf` (used for invoices and certificates), `protobufjs`,
     `fast-xml-parser`, `handlebars` (transitive), `websocket-driver`.
6. **The Admin SDK can't authenticate locally.** `src/firebase/admin.ts` only uses Application
   Default Credentials.
   - The code path that used `FIREBASE_SERVICE_ACCOUNT_JSON` is commented out, even though that
     variable is set in the local `.env`.
   - No ADC file exists on this machine, so every server action and server read fails in local
     dev and during the build ("Could not load the default credentials").
   - Production works because App Hosting provides ADC.
7. **Possible cold-start bug:** `topic-category-actions.ts` (and about 10 other files that
   import the `firebase-admin` default from `lib/firebase/admin-app.ts`) calls the namespace API
   (`admin.firestore()` / `admin.auth()`).
   - If that runs before the lazy proxy has initialized the app, it fails with "The default
     Firebase app does not exist". The build log shows this happening.
   - It needs checking in prod logs.
8. **`.env` lists the same `NEXT_PUBLIC_FIREBASE_*` keys twice.** All values match except
   `NEXT_PUBLIC_FIREBASE_DATABASE_URL`, where the two differ (likely only a trailing `/`).
   dotenv uses the first one.
9. Known debt, from `2026-02-10_Codebase-Orientation/detailedapp.md`:
   - the `actions.ts` monolith (2,518 lines)
   - `consultations` rules defined twice
   - in-memory rate limiting
   - a hard-coded admin email in the `site_config` rule

## Agent / skills setup
- The project has no `CLAUDE.md` and no `.claude/` or `.agent/` folder, so AI sessions start
  with no project knowledge.
- The user-level skills that exist are generic (docs, docx, pdf, pptx, xlsx, and so on), not
  specific to this project.
- The only standing AI guidance is `prompts/AI_SYSTEM_ROLE.md` (UI/design persona, shadcn-first).

## Deployment topology (clarified 2026-09-28)
Three deploy branches, each tied to its own environment:

| Branch | GitHub environment | vs `master` | Notes |
|---|---|---|---|
| `master` | *(none named `production`)* | — | Main line. All PRs merge here |
| `staging` | `staging` | 137 behind, 0 ahead | Last updated 2026-01-25 |
| `client-webbapp-mykywa` | `client-webapp-mykywa` | 72 behind, 14 ahead | Only real difference is `apphosting.yaml` (env values come from secrets for multi-tenant) |

Also, GitHub environment `client-a-staging` exists. There is no `main` branch and no
`production` environment.

**What we observed:**
- **GitHub Actions haven't run since 2026-01-25** (last "Deploy to Staging" run).
- The workflows use `FirebaseExtended/action-hosting-deploy`. That deploys to Firebase
  *Hosting*, not *App Hosting*.
- `firebase.json` hosting is a static-site config (`public/`, rewrite to `/index.html`).
- **Working assumption (to confirm):** live deploys now come from Firebase **App Hosting's own
  GitHub integration**. Each Firebase project's backend watches one branch, and the
  `.github/workflows` files are legacy.

**Workflow mismatches (only matter if the workflows are still meant to be used):**
- `deploy-production.yml`: triggers on `main` and uses environment `production`. Neither exists.
- `deploy-client.yml`: builds the environment name as `client-{a|b|c}-{staging|production}`, so
  it can't reach `client-webapp-mykywa`.
- Spelling differs between the branch and the environment: `webbapp` vs `webapp`.

**What this means for the safety net:** a change merged to `master` isn't live for the client
until it's merged into `client-webbapp-mykywa`. That branch must keep its own `apphosting.yaml`,
so every sync needs care with that file. `staging` needs the same kind of sync.

## Open questions (waiting on user)
1. Test accounts: the Google account the user provided has which role, Admin or regular? And is
   there a second account for the other role? (Only needed for the Phase 0 click-through.)

## Decisions log
- **2026-09-28:** Deploy branches are `master`, `staging`, and `client-webbapp-mykywa`, each
  with its own environment. No `main` branch.
- **2026-09-28:** Security. Fix the roles/users server actions **first, right after the
  baseline** (`role-actions.ts`, user create/delete in `actions.ts`, `/api/debug-roles`). The
  rest of the auth hardening stays in Phase 4.
- **2026-09-28:** The baseline may run `npm ci`, typecheck, build, and the dev server against
  **`beza-nexus`** with test accounts.
- **2026-09-28:** `master` is the branch that deploys to live `beza-nexus`.
- **2026-09-28:** `staging` and `client-webbapp-mykywa` are **not** being updated. Leave them
  alone. Workflow from here: feature branch → PR → `master`.
- **2026-09-28 (recommended, user deferred to Claude):** Retire the three legacy deploy
  workflows and replace them with a checks-only `pr-check.yml`. Reasons:
  - They haven't run since Jan 2026.
  - They target Firebase *Hosting*, not the App Hosting that actually serves the app.
  - Two of them point at environments or branches that don't exist.
  - Keeping them misleads anyone reading the repo.

  They stay in git history, and the multi-client docs will get a note pointing to App Hosting.
  This is done in its own PR.
- **2026-09-28:** "Main" means `master`. The user **creates a new branch every day**
  (`<mon><day>-<topic>`, e.g. `sep28-safety-net`) and keeps each one separate, with a PR into
  `master`.
- **2026-09-28 (user delegated scope to Claude):** Feature work resumes after **Phases 0, 0.5,
  1, 2 and 3**: baseline, roles/users security fix, `CLAUDE.md` + module map, lint + tests + PR
  check, and retiring the workflows.
  - **Phase 4** (auth hardening for the remaining action modules) is done **step by step
    alongside feature work**. When a module is next touched for a feature, it gets hardened in
    that same branch.
  - Reason: Phase 4 changes behavior across about 30 modules. It's safer to do once tests exist,
    and one module at a time.
- **2026-09-28:** Confirmed in the Firebase console (project "BEZA UNIFIEDAPP"): App Hosting
  backend **`unifiedapp`** has live branch **`master`**, app root `/`, connected to GitHub
  `Zabdieljr/UnifiedApp`.
- **2026-09-28:** Credentials stay **Google ADC only**, locally and in prod. There's no
  service-account JSON path. Local dev uses `gcloud auth application-default login`.
- **2026-09-28:** Done on `sep28-safety-net` (not committed yet): Next.js upgraded to 16.3.6,
  and the cold-start "default Firebase app does not exist" bug fixed (risks 5 and 7).
- **2026-09-28:** Environment variables live in **two places**:
  - **GitHub environments** (secrets for the legacy workflows). Retiring the workflow files
    does **not** delete these.
  - **The Firebase App Hosting backend** (console → Settings → Environment), together with
    `apphosting.yaml`. These are what the live app runs with. Don't change them without asking.
- **2026-09-28:** Phase 0.5 security fix for roles/users done on `sep28-safety-net`
  (`require-auth.ts` helper, role + user actions, `/api/debug-roles` removed). Needs a manual
  test before merge.
- **2026-09-29:** Local ADC set up. The owner installed the gcloud CLI and ran
  `gcloud auth application-default login` + `set-quota-project beza-nexus` as
  zabdieljr2@gmail.com.
  - Build now reads live Firestore with no credential errors (typecheck 0, build 96/96).
  - The only local limitation: Storage signed URLs need a service account, so signed-URL
    uploads in topics/subtopics/actions.ts fail locally. Expected; it works in prod.
- **2026-09-29:** PR #146 is live: Next 16.3.6, the admin cold-start fix, the role/user auth
  fix, `/api/debug-roles` removed, the github.com image host allowed, and the AI context files.
  Phase 0.5 is complete. Work continues on daily branch `sep29-post-merge`.
- **2026-09-28:** The test account uses **Google sign-in only**. Consequences:
  - Manual click-throughs: the user signs in themselves (Google's popup can't be scripted
    reliably).
  - Automated smoke tests (Phase 2) will need the Firebase **Auth emulator** or dedicated
    email/password test users. They can't use the Google account.
