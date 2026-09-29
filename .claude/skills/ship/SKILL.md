---
name: ship
description: Commit, push, and open a pull request to master for UnifiedApp work. Uses focused conventional commits and a PR body with a summary, verification results, and a manual test checklist. Reminds the user that merging to master deploys live. Use when the user asks to commit, push, open a PR, or ship.
---

# Ship

**Merging to `master` deploys to the live app** (App Hosting backend `unifiedapp`). Never merge
unless the user explicitly says so.

## 1. Preconditions
- Run the `verify-change` skill first. Don't ship on a failing typecheck or build.
- Make sure you're on today's `<mon><day>-<topic>` branch, not `master`.

## 2. Commits
- Split commits by concern (deps / fix / feature / docs), one logical change each.
- Use Conventional Commits: `type(scope): summary`. Types: `feat`, `fix`, `chore`, `docs`,
  `refactor`. Scopes match modules: `rooms`, `security`, `shop`, `firebase`, `deps`,
  `safety-net`, …
- The body explains *why*, plus any risk.
- End with the attribution line the harness provides (e.g. `Co-Authored-By: …`).
- Stage explicit paths. Never `git add -A` at the repo root without checking `git status` first.

## 3. Push & PR
```bash
git push -u origin <branch>
gh pr create --base master --head <branch> --title "<concise title>" --body-file -
```
The PR body has these sections:
- **Summary:** bullets explaining what and why.
- **Verification:** typecheck / build results.
- **Before merging (deploys live):** the manual test checklist as `- [ ]` items, split by role.
- The attribution footer the harness provides.

## 4. After
Give the user the PR URL and the checklist. Update `task.md` / `state.md` in the active docs
folder.

Don't touch `staging` or `client-webbapp-mykywa`. Those are frozen unless the user asks.
