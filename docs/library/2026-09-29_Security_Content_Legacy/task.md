# Task List: Security Sweep — Content, Investors, Discover, Legacy `actions.ts`

Stage 2, step 5, the last action-module sweep. Branch `sep29-security-content`.

Legend: `[x]` done · `[ ]` todo

## Modules (≈90 functions, none verified the caller before)
- [x] **Topics / subtopics / topic categories:** writes need `Topics.edit`, deletes need
      `Topics.delete`, seeding/sync is Admin-only. Reads stay public.
- [x] **Content categories/types (`content-meta`):** `Contents.edit` / `Contents.delete`;
      seeding is Admin-only.
- [x] **Discover:** studio writes and the AI ingest need Discover Studio access (`Billing.edit`,
      the same gate as the studio page). Reading **published** items stays public (the /discover
      page). Drafts / AI review queue need studio access.
- [x] **Investors** 🔴 (payments, share certificates, cap table):
      - admin reads/writes need `Billing`
      - an investor reads **only their own** profile
      - hub settings, broadcasts, and app releases need `InvestorsHub.view`
- [x] **Pests:** clone/link need `Pests.edit`.
- [x] **Security audit logs:** `SecurityCenter.view`. **Global search:** signed-in.
- [x] **Legacy `src/app/actions.ts`:**
  - 🔴 `deleteStorageFileAction` (anyone could delete **any file in Storage**) → `Media.delete`.
    `replaceStorageFileAction` → `Media.edit`. Test upload → Admin.
  - 🔴 Storage diagnostics (listed bucket files) → moved to server-only
    `src/lib/storage/diagnostics.ts` (the /media page renders it server-side).
  - 🔴 `createAdvisorAction` → `Advisors.edit`.
  - 🔴 `identifyPestAction` ran the **paid Gemini model** for anyone → `Pest ID` permission.
  - Moon phase (paid RapidAPI) → signed-in.
  - Contents, sponsors, pests, pest types, pest topics CRUD → their feature permissions. Seeds
    are Admin-only.
  - CRM interactions/tasks and the legacy consultation update → `CRM.edit`. Creating a legacy
    consultation for someone else needs `CRM.edit`.
  - Likes/reactions on posts and comments: the actor comes from the token (was a client
    `userId`). View/reshare counters require sign-in.
- [x] Form actions (`useActionState`) get the token through the new `withIdToken()` helper
      (it adds `idToken` to the FormData).

## Verification
- typecheck 0 · lint 0 errors · 47/47 unit tests
- E2E extended to 18 admin + 15 member screens (Investors, Discover studio, Security Center,
  Topics, Contents, Pests, Media, Sponsors, public Discover, Moon phase, Pest ID)

## Known follow-up
- `/media` is a server-rendered page that shows storage diagnostics. It's protected only by the
  client-side permission gate, so the page's server output isn't auth-checked. Move admin-only
  server-rendered data behind a server-side session check (part of the rules/session task).
