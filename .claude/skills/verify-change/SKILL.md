---
name: verify-change
description: Verify a change to UnifiedApp before calling it done. Runs typecheck and the production build, compares the result to the recorded baseline, reviews the diff for scope creep and security issues, and produces a manual test checklist. Use after finishing any code change and before committing or opening a PR.
---

# Verify a change

Never report "done" without this. If a step can't run, say which one and why.

## 1. Automated checks (from the repo root)
```bash
npm run typecheck        # must be 0 errors
npm run lint -- --quiet  # must be 0 errors (warnings are the known baseline)
npm test                 # must pass
npm run build            # must pass, and all pages must generate
```
- Baseline (2026-09-29): typecheck 0 errors, lint 0 errors / ~1.9k warnings, 41 tests passing,
  build passes with 96 pages. Compare against it. Any new error, failing test, or lower page
  count is a regression you introduced.
- The same checks run in CI (`.github/workflows/pr-check.yml`) on every PR.
- If typecheck complains about a missing module under `.next/types/` after deleting a route,
  that's stale generated types. Run the build (which regenerates them), then re-run typecheck.
- "Could not load the default credentials" during the build or dev means local ADC isn't set
  up (`gcloud auth application-default login`). It's not caused by your change.

## 2. Diff review
Run `git diff master...HEAD --stat` and `git diff`, and check:
- [ ] Only files the task needs. No stray reformatting, renames, or unrelated "improvements".
- [ ] No hard-gate changes (AGENTS.md section 1a) without an explicit yes. Any sensitive-area
      changes (section 8) are flagged in the PR with their own manual test.
- [ ] Server actions verify the caller with `idToken` and don't trust a passed `userId`.
- [ ] New collections have `firestore.rules` entries (or a proposed diff is waiting on the
      user).
- [ ] New permission keys are wired in all 5 places (`add-permission` skill).
- [ ] Every changed function signature has all its callers updated (grep).
- [ ] No secrets, keys, or `.env` values in the diff. No `console.log` of tokens or PII.
- [ ] shadcn primitives are used and no new dependencies were added.

## 3. Manual test checklist
Write a short, click-by-click list for the user covering:
- the happy path as the role that should have access
- the same action as a role that should NOT have access (expect "Permission denied" or a
  hidden UI)
- one adjacent feature that shares the changed code

Put it in the PR description and in task.md.

## 4. Record
Tick the items in the active `docs/library/.../task.md`, and update `state.md` if the project
status changed.
