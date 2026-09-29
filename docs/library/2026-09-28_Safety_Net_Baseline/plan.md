# Safety Net & Baseline — Plan

> **What this is:** Before we write new features, put guardrails in place so that changes to a
> large, months-old codebase (612 files, ~133k lines, 36+ server-action modules) can be made
> without silently breaking something. Nothing in this plan changes app behavior until Phase 4,
> and Phase 4 only starts after the user approves it.

## Why now
- **No automated tests** of any kind (unit, rules, or end-to-end).
- **No working lint:** `npm run lint` calls `next lint`, which Next.js 16 removed. There is no
  ESLint config either.
- **Typecheck has never been recorded as a baseline.** `build_errors.txt` lists 2 old TS errors;
  we don't know the current count. `node_modules` isn't installed locally yet.
- **CI only deploys; it doesn't check anything.** No workflow runs typecheck or build on a PR.
- **The production workflow is aimed at the wrong branch:** it triggers on `main`, but the repo
  merges into `master`. Also, `origin/staging` is 137 commits behind `master`.
- **Security gap found during orientation:** most server actions trust a `userId` sent from the
  browser and never verify who is calling (details in `state.md`).
- **No agent memory:** there's no `CLAUDE.md` or `.claude/` folder, so every AI session has to
  learn the project from scratch.

## Guiding rules
1. **Measure before touching.** Record the baseline (typecheck, build, routes that load) first.
   After that, "broken" means "worse than the baseline."
2. **Add guardrails before making changes.** Tests and checks come before refactors.
3. **Keep each PR small and aimed at one area**, one module at a time, following the existing
   branch naming (`sep28-<topic>`) → PR → `master`.
4. **Pure additions first.** Phases 0–3 only add files (docs, config, tests, CI). They don't
   change runtime code.
5. **Every change has a way back.** Each phase is its own branch and PR and can be reverted on
   its own.

## Phases

### Phase 0 — Baseline snapshot (no code changes)
- `npm ci`, then `npm run typecheck` and `npm run build`. Save the full output to `state.md` as
  the **baseline error list**.
- Run the dev server and click through every sidebar route. Record which pages load, error, or
  sit on a spinner.
- List every Firestore collection the code uses and compare it with `firestore.rules`
  (look for gaps and duplicates).

### Phase 1 — Agent memory & project map (docs only)
- **`CLAUDE.md` at the repo root:** stack, commands, folder map, conventions (branch names,
  `docs/library` folders, shadcn-first UI rule from `prompts/AI_SYSTEM_ROLE.md`, "server actions
  write, clients read"), and a **"do not touch without asking" list** (payments, role claims,
  `firestore.rules`, `apphosting.yaml`, CI).
- **`docs/library/.../module-map.md`:** one row per module (Community, Academy, Shop, Rooms,
  Consultations, Subscriptions, Investors, CRM, and so on). For each: its routes, components,
  actions, Firestore collections, rules block, and who owns or edits it.
- Optional **`.claude/agents/`** subagents for repeatable jobs, for example a
  "rules-auditor" (checks that a change has matching `firestore.rules` entries) and a
  "regression-checker" (runs typecheck, tests, and build, then compares against the baseline).

### Phase 2 — Automated guardrails (tooling only, no app code touched)
- **Lint:** add an ESLint flat config (`eslint.config.mjs`, `eslint-config-next`) and change the
  `lint` script to `eslint .`. Start with warnings only so the current code doesn't fail.
- **Unit tests (Vitest):** pure logic with no Firebase, e.g. `lib/rooms/poll-utils.ts`,
  `lib/subscription/plan-helpers.ts`, `lib/user-id-encoder.ts`, and consistency checks on
  `role-constants.ts` (every role has every `FEATURES_LIST` key).
- **Firestore rules tests:** Firebase Emulator Suite + `@firebase/rules-unit-testing`. These lock
  in *today's* rules so any rule change shows its effects.
- **Smoke E2E (Playwright), running against the emulators with seeded users:** log in, open each
  main route, create a post, join a room, add to cart. This is a small "did anything catch fire"
  suite, not full coverage.
- **PR check workflow** (`.github/workflows/pr-check.yml`): typecheck, lint, unit and rules
  tests, and build on every PR to `master`. It blocks the merge if typecheck or build is worse
  than the baseline.

### Phase 3 — Deployment hygiene (config only, needs user decisions)
- Fix the branch mismatch between `deploy-production.yml` and `master`, whichever way the user
  chooses (see questions).
- Decide what to do with `staging` (resync it or retire it).
- Tidy the repo root: move the `build_log*.txt` / `build_errors.txt` files into
  `docs/library/.../archive/` so nothing is lost.

### Phase 4 — Security hardening (behavior changes, one module per PR, needs approval)
- Build one shared server helper, `requireUser(idToken)` / `requireRole(idToken, roles)`, that
  uses `adminAuth.verifyIdToken`. This is the pattern already working in `consent-actions.ts`,
  `report-actions.ts`, and parts of `actions.ts`.
  - We won't use `safe-action.ts` as it is. It expects a `session` cookie, and nothing in the
    app ever sets one.
- Migrate in order of risk:
  1. `role-actions.ts` (assignRole, save/create/deleteRole)
  2. `actions.ts` user admin (`deleteUserAction`, `createUserAction`)
  3. `/api/debug-roles` (delete it or restrict it to Admin)
  4. `subscription-actions.ts` / `credit-actions.ts` / `billing-actions.ts` (money)
  5. `room-*` + `live-actions.ts` (swap the `userId` parameter for the verified UID)
  6. everything else
- After each module: typecheck, then tests, then a manual click-through of that module's
  screens.

## Out of scope (for now)
- New features, UI redesigns, and breaking up the `actions.ts` monolith. Those come after the
  safety net exists.
