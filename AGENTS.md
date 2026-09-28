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
- **Size:** about 610 files and 133k lines. **Nobody, human or AI, holds all of it in their head.**
  Read before you write. See `docs/ai/module-map.md` for where each feature lives.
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
| **Payments** | Stripe + NMI dashboards (owner only) | Keys live in env vars only. Never ask for them in chat |
| **Email**: Resend | Env var `RESEND_API_KEY` | |
| **AI**: Gemini via Genkit | Env var `GEMINI_API_KEY` | Flows in `src/ai/flows/` |

Other Firebase projects on the same account (e.g. `mykywa-mobile`, `studio-6890520057-7f8f3`
"MYKYWA FULL") belong to other apps or clients. **Never run commands against them from this
repo** unless the owner asks. Always pass or confirm `--project beza-nexus`.

Claude Code also enforces these gates mechanically through `.claude/settings.json`: safe commands
are pre-approved, and gated ones always prompt.

## 2. Commands
| Task | Command |
|---|---|
| Install | `npm ci` |
| Dev server | `npm run dev` (http://localhost:3000) |
| Typecheck | `npm run typecheck`. **Must be 0 errors** |
| Production build | `npm run build`. **Must pass**. It also runs the typecheck |
| Genkit dev UI | `npm run genkit:dev` |
| Lint | ⚠️ Broken: `next lint` was removed in Next 16. Don't rely on it |
| Tests | None yet (planned: Vitest, Firestore rules tests, Playwright) |

**Local credentials:** the Admin SDK uses Google Application Default Credentials only. Locally,
that needs `gcloud auth application-default login`. Without it, server actions fail with
"Could not load the default credentials". That's an environment problem, not a code bug.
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
4. **Respect the hard gates** (section 1a) and treat the sensitive areas in section 9 with
   extra care.
5. **Plan before multi-file work.** Write it in `docs/library/` (section 8). Only pause for the
   owner when the plan contains a product decision or a hard gate.
6. **Match the surrounding code:** same patterns, naming, comment density, and shadcn
   components. Don't add new libraries without asking.
7. **Never commit secrets.** `.env` and `docs/RAW_SERVICE_ACCOUNT.json` are gitignored. Keep it
   that way.
8. **Be honest.** If something is untested, unverified, or skipped, say so plainly.

## 4. Architecture
```
src/
  app/
    page.tsx                 ← login page (brand-aware)
    (auth)/, register/       ← onboarding & sign-up
    (dashboard)/<feature>/   ← all signed-in features (layout = sidebar, presence, gates)
    actions/<domain>-actions.ts  ← server actions (write path)
    actions.ts               ← LEGACY 2.5k-line monolith of actions: add nothing new here
    api/                     ← webhooks (stripe, nmi), library pdf-proxy/purchase, user search
  components/ui/             ← shadcn primitives (use these; don't hand-roll)
  components/<feature>/      ← feature components
  firebase/                  ← client SDK + hooks (useUser, useRole, useCollection, useDoc…)
  firebase/admin.ts          ← Admin SDK (lazy Proxy, ADC only)
  lib/security/              ← require-auth, rate-limiter, security-logger, threat-response
  lib/payments/              ← gateway-router, stripe-handler, nmi-handler
  ai/flows/                  ← Genkit flows
  types/                     ← shared types (some files are 'use client'!)
  context/                   ← brand, role, subscription providers
```
**Provider chain:** `ThemeProvider → FirebaseClientProvider → BrandProvider` (root), then
`Cart → Favorites → Subscription → DashboardMain` in the `(dashboard)` layout.

**Data flow, the house pattern:**
- **Reads:** client subscribes in real time: `useCollection` / `useDoc` / `onSnapshot`.
- **Writes:** client calls a **server action**, which uses the Admin SDK. Firestore rules deny
  client writes for server-owned collections (`allow write: if false`).

**Roles & permissions (RBAC):**
- Roles: Admin, Advisor, Moderator, Farmer, Regular, Sponsor, Investor, `pending`, plus custom
  roles.
- Defaults are in `src/app/actions/role-constants.ts` (`DEFAULT_ROLES`, `FEATURES_LIST`). Live
  copies are in Firestore `roles/{name}`, mirrored to Auth custom claims (`role`, `isAdmin`,
  `isAdvisor`).
- Client checks: `usePermissions().hasPermission(feature, 'view'|'edit'|'delete')`.
- Route gates: `src/components/auth/permission-gate.tsx` (`ROUTE_PERMISSION_MAP`).
- Sidebar: `src/components/dashboard-nav.tsx`.

## 5. Code patterns (copy these)

**Server action**, in `src/app/actions/<domain>-actions.ts`:
```ts
'use server';
import { adminDb } from '@/firebase/admin';
import { requirePermission } from '@/lib/security/require-auth';
import { revalidatePath } from 'next/cache';

export async function doThingAction(idToken: string, input: Input): Promise<{ success: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Rooms', 'edit');
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        // validate input (zod for anything non-trivial), then use caller.uid, never a passed-in uid
        await adminDb.collection('things').doc(input.id).update({ ... });
        revalidatePath('/things');
        return { success: true };
    } catch (error: any) {
        console.error('[doThingAction] Error:', error);
        return { success: false, error: error.message };
    }
}
```
Caller: `const idToken = await user?.getIdToken();` where `const { user } = useUser();` comes
from `@/firebase`.

**`'use server'` file gotchas:**
- It may only export **async functions**. No constants, no re-exported values (types are OK).
- It cannot call functions from a `'use client'` module. `src/types/rooms.ts`, `live.ts`,
  `messages.ts`, `notifications.ts`, `analytics.ts`, `creator-analytics.ts` and
  `video-consultation.ts` are `'use client'`. Import **types** from them, but inline any helper
  logic you need.

**Admin SDK:** import `adminDb` / `adminAuth` / `adminStorage` / `adminRtdb` from
`@/firebase/admin`. For `FieldValue`, import from `firebase-admin/firestore`. Avoid the legacy
`admin` namespace default export from `@/lib/firebase/admin-app` in new code.

**Client reads:** `useCollection(query)` / `useDoc(ref)` **require** the ref or query to be
wrapped in `useMemoFirebase(() => …, [deps])`, otherwise they throw.

**UI:**
- shadcn from `@/components/ui/*`, icons from `lucide-react`, toasts via
  `useToast()` (`@/hooks/use-toast`), forms with `react-hook-form` + `zod`.
- Use the path alias `@/…`, not deep relative imports.
- Design direction: `prompts/AI_SYSTEM_ROLE.md` (intentional minimalism, library-first).

**Adding a new permission-gated feature** touches 5 places, and missing one causes silent
lockouts:
1. The `RolePermissions` interface
2. **Every** role in `DEFAULT_ROLES`
3. `FEATURES_LIST`, all three in `role-constants.ts`
4. `ROUTE_PERMISSION_MAP` in `permission-gate.tsx`
5. The nav item in `dashboard-nav.tsx`

**New Firestore collection:** add a matching block to `firestore.rules` (read rule, plus
`allow write: if false` if writes go through server actions) and any composite index to
`firestore.indexes.json`. A collection without rules is denied in production.

## 6. Git & deploy workflow
- **One branch per day**, named `<mon><day>-<topic>` (e.g. `sep28-safety-net`), created from
  `master`. Commit there, then open a PR into `master`.
- Commit style: Conventional Commits, `feat(rooms): …`, `fix(security): …`, `docs(…): …`,
  `chore(deps): …`.
- **Merging to `master` = live deploy.** Put a manual test checklist in every PR description.
- Don't merge, force-push, or rewrite history unless the user explicitly asks.
- `staging` and `client-webbapp-mykywa` are **intentionally frozen**. Don't sync them unless
  asked. (The client branch has its own `apphosting.yaml`.)
- `.github/workflows/*` deploy workflows are legacy (inactive since Jan 2026). App Hosting
  deploys directly from GitHub.

## 7. Environment & config
- Env vars live in **GitHub environments** and in the **App Hosting backend** (console → Settings
  → Environment), together with `apphosting.yaml`. The live app uses the App Hosting ones.
- Client-exposed vars need the `NEXT_PUBLIC_` prefix. See `.env.example`.
- Optional: `NEXT_PUBLIC_TURN_*` for Live Rooms WebRTC relay.

## 8. Documentation convention (required for non-trivial work)
Every task gets a folder `docs/library/YYYY-MM-DD_Topic_Name/` containing:
- `plan.md`: the what and why, data model, affected files, phases, decisions locked with the
  user.
- `task.md`: a checklist. Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on
  the user.
- `walkthrough.md`: after implementation, how it works and where the code lives.
- Optional: `state.md` (current status snapshot), `summary.md`.

Look at the latest folders in `docs/library/` for tone and depth. The newest safety and
baseline status is in `docs/library/2026-09-28_Safety_Net_Baseline/state.md`.

## 9. Sensitive areas (change carefully, and flag them clearly in the PR)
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

## 10. Known pitfalls
- Most older server actions accept `userId` without verifying it (see rule 3). Tracked in
  `docs/library/2026-09-28_Safety_Net_Baseline/`.
- `src/app/actions.ts` is a legacy monolith. New actions go in `src/app/actions/`.
- `/rooms` is gated by the `LiveStreaming` permission, not `Rooms`. `/users/*` sub-pages are
  gated by `Users` in the route map but shown by other keys in the nav.
- Plans are in `subscriptionPlans`, but `subscription-actions.ts:2182` reads
  `subscription_plans`. That's a suspected bug; confirm before relying on it.
- `lib/security/safe-action.ts` expects a session cookie that the app never sets. Don't use it.
  Use `require-auth.ts`.
- `consultations` is defined twice in `firestore.rules` (the second definition wins).
- Rate limiting is in-memory (per instance).
- Windows dev machine: use forward-slash paths in scripts and expect CRLF line endings.
