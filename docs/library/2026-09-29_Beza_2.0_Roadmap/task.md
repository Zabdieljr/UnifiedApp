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
- [~] Money modules: code done on `sep29-security-money` (see `2026-09-29_Security_Money/`).
      Waiting on merge approval + a rules deploy decision.
- [~] Live Rooms & streams: code done on `sep29-security-rooms` (see `2026-09-29_Security_Rooms/`).
- [ ] Consultations / bookings / availability
- [ ] Community / chat / bookmarks / notifications / reports
- [ ] Remaining modules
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
