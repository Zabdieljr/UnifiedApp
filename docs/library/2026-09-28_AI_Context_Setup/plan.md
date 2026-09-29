# AI Context Setup — Plan

> **What this is:** One shared "brain" for every AI that works on UnifiedApp (Claude, ChatGPT /
> Codex, Gemini / Antigravity, Copilot, Cursor). It gives them the full project context,
> playbooks (skills), a map of the tools and systems they can reach, and an autonomy policy so
> the AI does the work while staying away from anything that could break the live app.

## Decisions locked (2026-09-28)
- **The owner wants maximum autonomy.** The AI decides technical matters and executes. It stops
  only for product intent and **hard gates** (live deploy / merge to `master`, destroying data
  or history, money and secrets, frozen branches).
- **Single source of truth: `AGENTS.md`.** It's the open cross-tool standard, read
  automatically by Codex, Cursor, Copilot and others. We don't duplicate content.
- **Thin adapters:** `CLAUDE.md` (`@AGENTS.md` import plus Claude specifics) and `GEMINI.md`
  (`@./AGENTS.md` import plus Gemini notes).
- **Skills live in `.claude/skills/<name>/SKILL.md`.** They're plain markdown, so non-Claude AIs
  can be pointed at them too.
- **The gates are enforced, not just documented.** `.claude/settings.json` pre-approves safe
  commands and always prompts for gated ones.
- **The module map lives in `docs/ai/module-map.md`**, separate from AGENTS.md so AGENTS.md
  stays short enough to always load.

## Deliverables
| File | Purpose |
|---|---|
| `AGENTS.md` | Canonical instructions: autonomy policy, tools and access, commands, golden rules, architecture, code patterns, git/deploy, docs convention, sensitive areas, known pitfalls |
| `CLAUDE.md` | Imports AGENTS.md, plus the skills list and working style |
| `GEMINI.md` | Imports AGENTS.md, plus Gemini/Antigravity notes |
| `.claude/skills/start-task/` | Branch, research, docs folder, decide or ask, implement |
| `.claude/skills/server-action/` | Secure server action recipe (require-auth, validation, rules, callers) |
| `.claude/skills/add-permission/` | Wire a new RBAC key through all 5 places |
| `.claude/skills/verify-change/` | Typecheck + build vs baseline, diff review, manual test checklist |
| `.claude/skills/ship/` | Commits, push, PR to `master` with a test checklist, never merge |
| `.claude/settings.json` | Permission allow/ask rules that enforce the hard gates |
| `docs/ai/module-map.md` | Feature → routes / components / actions / collections, with hardening status |
| `docs/ai/architecture.md` | Folder layout, provider chain, RBAC, code templates (on demand, keeps AGENTS.md lean) |

## Out of scope
- Tool-specific files beyond Claude and Gemini (Copilot and Cursor already read AGENTS.md).
- Installing gcloud (the owner does this; see walkthrough).
