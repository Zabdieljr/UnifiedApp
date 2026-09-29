# Task List: QA Agent (automated testing)

> **What this is:** The owner asked for a test agent ("I don't have time" to click through
> checklists). Automated browser testing now replaces manual testing before merges.

Legend: `[x]` done · `[ ]` todo

## Done (branch `sep29-qa-agent`)
- [x] Playwright 1.63 + Chromium (dev-only). `npm run e2e`.
- [x] `e2e/support/accounts.ts`: **temporary accounts per run.**
      - `e2e-admin@beza-e2e.test` (Admin) and `e2e-member@beza-e2e.test` (Regular), random
        passwords, created through the Admin SDK (local ADC) and deleted in teardown, along with
        their `users/{uid}` data and anything titled `[E2E]`.
      - No standing test credentials exist.
- [x] `e2e/support/ui.ts`: real login form sign-in, automatic acceptance of consent popups
      (scroll to bottom → "I Agree"), uncaught-error tracking, and a "healthy page" assertion
      (no error screen, no "Permission denied." toast, no uncaught browser errors).
- [x] `e2e/member.spec.ts`: 10 everyday screens load cleanly. **4 admin screens show Access
      Denied.**
- [x] `e2e/admin.spec.ts`: 9 admin screens load with no Access Denied / Permission denied (this
      proves the ID-token plumbing works end to end), and the user list shows the test member.
- [x] `.claude/agents/qa-tester.md`: Claude subagent that runs typecheck → lint → unit tests →
      build → E2E and reports "ready / not ready" in plain language.
- [x] AGENTS.md / CLAUDE.md: the QA agent is the default before any merge request.
- [x] `.gitignore`: `e2e/.auth/`, `e2e/report/`, `test-results/`, `playwright-report/`.
- [x] **First run: 24/24 passed** (21.7 min; each page waited 60s for "network idle", which
      never happens with live Firestore listeners). Fixed with `openAndSettle` (load + 5s).

## Next
- [x] Faster run confirmed: **24/24 passed in 3.0 min** (2026-09-29).
- [ ] Flow tests (write paths, tagged `[E2E]`, cleaned up):
      - Live Room: create → chat → poll → end
      - Community post create/delete
      - Library free document opens
- [ ] Run E2E in CI. Needs a CI identity to create test accounts; better against the future
      **staging** project than live.
