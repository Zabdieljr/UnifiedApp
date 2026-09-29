# Task List: Beza 2.0 Roadmap

Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on owner

## Stage 1 — Guardrails
- [x] Retired `deploy-staging.yml`, `deploy-production.yml`, `deploy-client.yml`.
- [x] ESLint 9 flat config (`eslint-config-next` 16.3.6). Baseline: 0 errors, ~1.9k warnings.
      - Style and React Compiler rules are warnings; crash-catching rules stay errors.
      - Found and fixed 3 real conditional-hook bugs (`join-requests-popover`, `upgrade-modal`).
      - Bumped `zod` 3.24 → 3.25.76 (backward compatible) because the lint plugin requires it.
- [x] Vitest 5: 41 tests across `require-auth` (security), `role-constants`, `poll-utils`, and
      `user-id-encoder`.
- [x] `.github/workflows/pr-check.yml` (typecheck, lint errors, tests, build). The CI-style build
      was simulated locally without `.env` and passes.

## Stage 2 — Security sweep
- [x] Money modules: live (PR #148)
- [x] Live Rooms & streams: live (PR #149)
- [x] Consultations / bookings / availability: live (PR #151)
- [x] Community / chat / bookmarks / notifications / support / email: live (PR #152)
- [x] Topics, content, discover, investors, pests, security logs, search, legacy `actions.ts`:
      live (PR #153)
- [x] Full scan of every `'use server'` export plus server-rendered admin pages: live (PR #154).
      Includes a fix for the confirmed live `/users` email leak.
- [x] QA agent: Playwright E2E with temporary accounts, 48 checks (PR #150)
- [ ] Firestore rules tests (emulator) + rules cleanup
- [ ] Dependency vulnerabilities
- [ ] Firebase App Check
- [ ] Shared rate limiting

## Stage 3 — Staging
- [?] Owner: approve creating the Firebase project and link billing (Blaze).
- [ ] App Hosting backend on the `staging-2` branch + seed data.

## Stage 4 — 2.0 vision
- [ ] Draft `vision.md` with the owner.
- [ ] Design direction.
- [ ] Build order.
