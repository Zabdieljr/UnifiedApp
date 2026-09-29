@AGENTS.md

# Claude Code specifics

Everything project-related lives in `AGENTS.md` (imported above). Edit that file, not this one,
so every AI tool stays in sync. This file adds only Claude-specific notes.

## Project skills (`.claude/skills/`)
Invoke with `/<name>`, or they load automatically when the task matches:
- `start-task`: new feature or fix. Daily branch, a `docs/library` folder, a plan, and questions
  before coding.
- `server-action`: write or harden a server action securely (require-auth, rules, caller).
- `add-permission`: wire a new RBAC feature key through all 5 places.
- `verify-change`: typecheck + build + diff review + manual test checklist before calling
  anything done.
- `ship`: commit, push, and open a PR to `master` (live deploy) with a test checklist.

## Subagents (`.claude/agents/`)
- `qa-tester`: runs every check plus the Playwright E2E suite and reports ready / not ready.
  Use it before asking the owner to merge. The owner asked for automated testing instead of
  manual click-through.

## Working style for this user
- **Autonomy is the default** (AGENTS.md section 1a). Research, decide, implement, verify,
  commit, push, and open the PR yourself. Stop only for product intent or a hard gate. The
  permission rules in `.claude/settings.json` enforce the gates.
- The user often dictates by voice. Read intent over exact wording, and ask when it's truly
  ambiguous.
- Ask questions with the AskUserQuestion tool. Offer a recommended option first.
- End each piece of work with a plain-language summary: what changed, what was verified, and
  what (if anything) the owner needs to click or approve.
- Don't spawn subagents unless the user asks. Do the work inline.
- Keep `task.md` / `state.md` in the active `docs/library` folder updated as work progresses.
