# AGENTS.md — BEZA UnifiedApp

> **For every AI assistant working in this repo** (Claude, ChatGPT/Codex, Gemini/Antigravity,
> Copilot, Cursor, …). This file is the single source of truth. `CLAUDE.md` and `GEMINI.md`
> only import it. If you are an AI in a chat window without repo access, ask the user to paste
> this file first.

## 1. What this is
**BEZA UnifiedApp**: a white-label SaaS platform (agriculture / natural-products community +
commerce + learning), built by one developer (Zabdiel) over many months.
- **Stack:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind 3 + shadcn/ui
  (Radix), Firebase (Auth, Firestore, Realtime DB, Storage), Genkit + Gemini, Stripe + NMI,
  Resend, Zustand, Framer Motion.
- **Size:** about 610 files and 133k lines. Read before you write. See `docs/ai/module-map.md`.
- **Hosting:** Firebase App Hosting, backend `unifiedapp`, project `beza-nexus`. **Every merge
  to `master` deploys to the LIVE app automatically.**

## 1a. How to work with the owner (autonomy policy)
The owner is **not a developer** and explicitly wants the AI to **do the work and make the
decisions**: research, plan, code, verify, commit, push, and open PRs, without asking permission
for each step.
- **Decide, don't ask** about anything technical: implementation approach, file structure,
  naming, refactoring scope, which tests to add. Pick the option that is safest and most
  consistent with the codebase, and explain the choice in one line.
- **Ask only about** product/business intent the code can't answer (what a feature should do,
  who should see it, wording, pricing) and the **hard gates** below. Put your recommended option
  first.
- Explain things in plain language. No jargon without a one-line explanation.
- The flip side of autonomy is **never breaking what works**. Verify everything (section 3),
  keep changes small and on a branch, and always leave a way back.

**Hard gates. Always get an explicit "yes" first:**
1. **Merging to `master`**, or anything else that changes the LIVE app (App Hosting rollouts,
   `firebase deploy`, rules deploys).
2. **Destroying data or history:** deleting Firestore/Storage/Auth data in production, force
   pushes, `git reset --hard`, deleting branches.
3. **Money & secrets:** payment logic and webhooks, pricing, env vars and secrets (GitHub
   environments, App Hosting environment, `apphosting.yaml`).
4. **Touching the frozen branches** `staging` and `client-webbapp-mykywa`.

Everything else (edits anywhere in `src/`, new files, docs, tests, dependency *proposals*) is
fair game on a feature branch.

## 1b. Tools & access (what's connected on the owner's machine)
| System | Access | Notes |
|---|---|---|
| **GitHub**: private repo `Zabdieljr/UnifiedApp` | `gh` CLI logged in as `Zabdieljr` (scope: `repo`) | Branches, PRs, checks, issues. Default branch `master` |
| **Firebase**: project `beza-nexus` ("BEZA UNIFIEDAPP") | `firebase` CLI 15.x, account `zabdieljr2@gmail.com` for this folder | Firestore, Auth, Storage, RTDB, App Hosting |
| **App Hosting**: backend `unifiedapp` (us-east4) | Firebase console / CLI | Live URL: https://unifiedapp--beza-nexus.us-east4.hosted.app. Auto-deploys `master` |
| **Google Cloud** (same project) | `gcloud`: **not installed yet** | Needed for local ADC: `gcloud auth application-default login` |
| **Stripe, NMI, Resend, Gemini** | Keys in env vars only | Never ask for keys in chat |

The live `beza-nexus` app is currently **white-labelled as "CurrentHire"** (brand config lives in
Firestore). That's intentional and not a sign of the wrong project.

Other Firebase projects on the same account (e.g. `mykywa-mobile`, `studio-6890520057-7f8f3`
"MYKYWA FULL") belong to other apps or clients. **Never run commands against them from this
repo** unless the owner asks. Always pass or confirm `--project beza-nexus`.

**Env vars** live in GitHub environments and in the App Hosting backend (console → Settings →
Environment), together with `apphosting.yaml`. The live app uses the App Hosting ones. See
`.env.example` for names.

Claude Code enforces the hard gates through `.claude/settings.json`.

## 2. Commands
| Task | Command |
|---|---|
| Install | `npm ci` |
| Dev server | `npm run dev` (http://localhost:3000) |
| Typecheck | `npm run typecheck`. **Must be 0 errors** |
| Production build | `npm run build`. **Must pass**. It also runs the typecheck |
| Genkit dev UI | `npm run genkit:dev` |
| Lint | `npm run lint -- --quiet`. **Must be 0 errors.** About 1.9k warnings are the known baseline. Don't add new ones in the code you touch |
| Unit tests | `npm test` (Vitest, `src/**/*.test.ts`). **Must pass.** Add tests for pure logic and security helpers you write |
| Rules tests | `npm run test:rules`. Emulator tests for `firestore.rules`, `database.rules.json`, `storage.rules` (needs Java). **Must pass** when you touch a rules file; add allowed + denied tests for every rule you change |
| Browser (E2E) tests | `npm run e2e` (Playwright). About 5–10 min. Creates temporary Admin/Member accounts, signs in through the real login, checks member and admin screens, then deletes the accounts. Needs local ADC. Runs against the **live** DB, so only create data tagged `[E2E]` |

**CI:** `.github/workflows/pr-check.yml` runs typecheck, lint, tests and build on every PR to
`master`. Don't merge a red PR.

**QA agent:** the owner doesn't do manual testing. Before asking to merge, run the checks and
`npm run e2e` (Claude: use the `qa-tester` subagent in `.claude/agents/`) and report the result
in plain language. Add an E2E test for every new user-facing flow you build.

**Local credentials:** the Admin SDK uses Google Application Default Credentials only. Locally,
that needs `gcloud auth application-default login`. Without it, server actions fail with
"Could not load the default credentials". That's an environment problem, not a code bug.
With user ADC, Storage `getSignedUrl` fails locally ("Cannot sign data without `client_email`"),
so some uploads in topics/subtopics only work in production. This is expected; don't "fix" it.
**Never add service-account JSON / key-file code paths.**

## 3. Golden rules (read these even if you skip everything else)
1. **Don't break what works.** Change only what the task needs. No drive-by refactors, renames,
   reformatting, or dependency bumps.
2. **Verify every change:** `npm run typecheck` and `npm run build` both clean before you say
   "done". If you can't run them, say so explicitly.
3. **Never trust client-supplied identity in a server action.** Take `idToken` and call
   `requireUser` / `requireRole` / `requirePermission` from `@/lib/security/require-auth`.
   A `userId` parameter is a forgeable claim, not an identity. (Many older actions still do
   this. Harden a module when you touch it, but don't mass-migrate without asking.)
4. **Respect the hard gates** (section 1a) and treat the sensitive areas in section 8 with
   extra care.
5. **Plan before multi-file work.** Write it in `docs/library/` (section 7). Only pause for the
   owner when the plan contains a product decision or a hard gate.
6. **Match the surrounding code:** same patterns, naming, comment density, and shadcn
   components. Don't add new libraries without asking.
7. **Never commit secrets.** `.env` and `docs/RAW_SERVICE_ACCOUNT.json` are gitignored. Keep it
   that way.
8. **Be honest.** If something is untested, unverified, or skipped, say so plainly.

## 4. Architecture (short; details in `docs/ai/architecture.md`)
- **Where things live:** `docs/ai/module-map.md` (feature → routes, components, actions,
  collections).
- **House pattern:** the client **reads** in real time (`useCollection` / `useDoc` /
  `onSnapshot`), and **writes** go through **server actions** in
  `src/app/actions/<domain>-actions.ts` using the Admin SDK. Firestore rules deny client writes
  for server-owned collections.
- **RBAC:** defaults are in `role-constants.ts`, live roles in Firestore `roles/`, mirrored to
  Auth claims. Route gates are in `permission-gate.tsx`, and the sidebar is in
  `dashboard-nav.tsx`.

## 5. Traps a smart newcomer would still hit
- `'use server'` files may export **only async functions**, and can't call functions from
  `'use client'` modules. Several files in `src/types/` (e.g. `rooms.ts`) are `'use client'`:
  import types from them only.
- `useCollection` / `useDoc` **throw** unless the ref or query is wrapped in
  `useMemoFirebase`.
- New permission key → wire it through **5 places** (`add-permission` skill).
- New Firestore collection → needs a `firestore.rules` block, or production denies it.
- Admin SDK: import from `@/firebase/admin`, not the legacy `admin` default from
  `@/lib/firebase/admin-app`.
- UI: use shadcn (`@/components/ui`), `lucide-react`, `useToast`, and `react-hook-form` + `zod`.

## 6. Git & deploy workflow
- **One branch per day**, named `<mon><day>-<topic>` (e.g. `sep28-safety-net`), created from
  `master`. Commit there, then open a PR into `master`.
- Commit style: Conventional Commits, `feat(rooms): …`, `fix(security): …`, `docs(…): …`,
  `chore(deps): …`.
- **Merging to `master` = live deploy.** Put a manual test checklist in every PR description.
- Don't merge, force-push, or rewrite history unless the user explicitly asks.
- `staging` and `client-webbapp-mykywa` are **intentionally frozen**. Don't sync them unless
  asked. (The client branch has its own `apphosting.yaml`.)
- The old GitHub deploy workflows were removed on 2026-09-29. The only workflow is
  `pr-check.yml`, which checks and never deploys. App Hosting
  deploys directly from GitHub.

## 7. Documentation convention (required for non-trivial work)
Every task gets a folder `docs/library/YYYY-MM-DD_Topic_Name/` containing:
- `plan.md`: the what and why, data model, affected files, phases, decisions locked with the
  user.
- `task.md`: a checklist. Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on
  the user.
- `walkthrough.md`: after implementation, how it works and where the code lives.
- Optional: `state.md` (current status snapshot), `summary.md`.

Look at the latest folders in `docs/library/` for tone and depth. The newest safety and
baseline status is in `docs/library/2026-09-28_Safety_Net_Baseline/state.md`.

## 8. Sensitive areas (change carefully, and flag them clearly in the PR)
These are allowed on a branch, but mistakes here hurt the most. Keep the diff minimal, explain
it in the PR, and add a specific manual test for it.
- **Security rules:** `firestore.rules`, `storage.rules`, `database.rules.json`,
  `firestore.indexes.json`. Editing the files is fine; **deploying** them is a hard gate.
- **Auth & roles:** `role-actions.ts`, `role-constants.ts` defaults,
  `lib/security/require-auth.ts`, `firebase/admin.ts`.
- **Dependencies:** `package.json` versions. Upgrade only for a concrete reason (security, a
  bug) and verify with a full build.
- **Hard gates** (never without an explicit yes, see section 1a): payments
  (`src/lib/payments/*`, `src/app/api/webhooks/*`, billing/subscription/credit actions),
  `apphosting.yaml`, `.env*`, `.firebaserc`, `firebase.json`, `.github/workflows/*` secrets,
  and the frozen branches.

## 9. Known pitfalls
- Most older server actions accept `userId` without verifying it (see rule 3). The money
  modules were hardened on 2026-09-29. Progress: `docs/library/2026-09-29_Beza_2.0_Roadmap/task.md`.
- **Firestore rules only go live with a separate `firebase deploy --only firestore:rules`**
  (App Hosting doesn't deploy them). Editing `firestore.rules` changes nothing until deployed,
  and deploying is a hard gate.
- `src/app/actions.ts` is a legacy monolith. New actions go in `src/app/actions/`.
- `/rooms` is gated by the `LiveStreaming` permission, not `Rooms`. `/users/*` sub-pages are
  gated by `Users` in the route map but shown by other keys in the nav.
- Plans are in `subscriptionPlans`, but `subscription-actions.ts:2182` reads
  `subscription_plans`. That's a suspected bug; confirm before relying on it.
- `lib/security/safe-action.ts` expects a session cookie that the app never sets. Don't use it.
  Use `require-auth.ts`.
- Firestore rules: if two `match` blocks cover the same path, their `allow`s are **OR'ed**, so a
  looser duplicate silently re-opens access. Define each collection once.
- Realtime DB rules: a grant on a parent can't be revoked by a child. Never add a root `.read`/`.write`.
- Windows dev machine: use forward-slash paths in scripts and expect CRLF line endings.
- Local dev returns 500s with a Turbopack panic (`0xc0000142`, "Another next dev server is already
  running"): a stale `next dev` still holds port 3000. Kill only the PID listening on :3000,
  delete `.next/dev`, and restart. Don't mass-kill `node.exe` (VS Code and Claude run on Node).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
