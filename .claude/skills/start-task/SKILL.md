---
name: start-task
description: Start any new feature, fix, or change in UnifiedApp the house way. Creates or uses today's branch and a dated docs/library folder with plan.md and task.md, researches the affected module, and asks the user the open questions BEFORE writing code. Use when the user asks to build, add, fix, change, or redesign something non-trivial.
---

# Start a task

Goal: understand before touching anything, write the plan down, and agree on it with the user.

## 1. Branch
- `git status`. If there are uncommitted changes, stop and ask.
- Today's branch is `<mon><day>-<topic>` (lowercase month abbreviation, no zero-padding, e.g.
  `sep28-safety-net`).
  - If a branch for today already exists, ask whether to continue on it or start a new one.
  - Otherwise: `git switch -c <name> master`.

## 2. Research (read-only)
- Find the module in `docs/ai/module-map.md`.
- Read the actual route page, components, actions, types, and the matching `firestore.rules`
  block.
- Check `docs/library/` for earlier work on the same module (grep the folder names), and read
  its plan/walkthrough.
- Note which server actions you'll touch and whether they already verify the caller
  (`requireUser` / `requirePermission`).

## 3. Docs folder
Create `docs/library/YYYY-MM-DD_Topic_Name/` (today's date, Title_Case_With_Underscores):
- `plan.md`:
  - "What this is" (2–3 lines)
  - Decisions locked with the user
  - Data model / types
  - Server actions
  - UI
  - Rules / indexes
  - Phases
  - Risks, and what could break
- `task.md`: phases as checklists. Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]`
  waiting on the user.

Match the tone of the newest folders, e.g. `2026-07-15_Live_Rooms_Prescriptions/`.

## 4. Decide, then ask only what you must
The owner wants you to decide technical matters yourself (AGENTS.md section 1a). Record each
technical decision and its one-line reason under "Decisions locked" in plan.md.

Use AskUserQuestion only for:
- **product/business intent** the code can't answer (what it should do, who sees it, wording)
- **hard gates** (live deploy, deleting data, money/secrets, frozen branches)

Put the recommended option first. If there's nothing to ask, don't ask. Proceed and tell the
owner what you decided.

## 5. Implement
Work phase by phase and tick items in task.md as you go. When a phase is done, run the
`verify-change` skill.
