# Walkthrough — Using the AI context with each tool

## How it fits together
```
AGENTS.md  ← the ONE file with all project knowledge (edit this one)
 ├─ CLAUDE.md  → "@AGENTS.md" + Claude extras   (Claude Code loads it automatically)
 ├─ GEMINI.md  → "@./AGENTS.md" + Gemini extras  (Gemini CLI loads it automatically)
 ├─ .claude/skills/*/SKILL.md   ← step-by-step playbooks (any AI can read them)
 ├─ .claude/settings.json       ← Claude's safety switches (what runs freely vs. asks first)
 └─ docs/ai/module-map.md       ← where each feature's code lives
```

## Per tool
| Tool | What to do |
|---|---|
| **Claude Code** (main) | Nothing. It reads CLAUDE.md, which pulls in AGENTS.md. Skills show up as `/start-task`, `/verify-change`, `/ship`, and so on, and also trigger on their own. |
| **ChatGPT Codex** (coding agent connected to GitHub) | Nothing. Codex reads `AGENTS.md` automatically. |
| **ChatGPT chat** (regular chat window) | It can't see the repo. Start with: *"Read this first and follow it"*, then upload or paste `AGENTS.md` (and `docs/ai/module-map.md` if the question is about code). |
| **Gemini CLI** | Nothing. It reads `GEMINI.md`, which imports AGENTS.md. |
| **Antigravity / other Gemini IDEs** | Tell it once per project: *"Follow AGENTS.md in the repo root, and use the playbooks in .claude/skills."* |
| **Cursor / GitHub Copilot** | Both read `AGENTS.md` automatically in recent versions. |

## The safety switches (Claude Code)
`.claude/settings.json` lets Claude run routine work without asking:
- typecheck and build
- git branch / commit / push
- opening PRs
- read-only Firebase commands

It **always asks you first** before any of these:
- merging a PR (going live) or deploying
- force-pushing, hard resets, or deleting branches
- deleting Firestore data
- changing App Hosting secrets
- any `gcloud` command
- installing or removing packages
- reading `.env` or the service-account file

## Pending: one skill edit needs your OK
Claude's safety check blocked this change to `.claude/skills/start-task/SKILL.md`, because it
won't let the AI rewrite its own instructions without you. To apply it, tell Claude "apply the
start-task edit", or paste it yourself. It replaces section 4:

> ## 4. Decide, then ask only what you must
> The owner wants you to decide technical matters yourself (AGENTS.md section 1a). Record each
> technical decision and its one-line reason under "Decisions locked" in plan.md.
>
> Use AskUserQuestion only for:
> - product/business intent the code can't answer (what it should do, who sees it, wording)
> - hard gates (live deploy, deleting data, money/secrets, frozen branches)
>
> Put the recommended option first. If there's nothing to ask, don't ask. Proceed and tell the
> owner what you decided.

## Your one-time setup
1. Install the Google Cloud CLI: https://cloud.google.com/sdk/docs/install
2. In a new terminal:
   `gcloud auth application-default login`, then
   `gcloud auth application-default set-quota-project beza-nexus`

After that, the AI can run the app on your computer and test changes before they reach the
live site.

## Keeping it accurate
When a feature is added or moved, update `docs/ai/module-map.md`. When a rule or convention
changes, update `AGENTS.md`. The `verify-change` and `ship` skills remind the AI to do this.
