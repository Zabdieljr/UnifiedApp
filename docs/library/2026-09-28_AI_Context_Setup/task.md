# Task List: AI Context Setup

Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on user

- [x] Survey the codebase: route → permission map, collections, action modules, conventions.
- [x] Write `AGENTS.md` (canonical).
- [x] Write `CLAUDE.md` and `GEMINI.md` adapters (import AGENTS.md).
- [x] Create skills: `start-task`, `server-action`, `add-permission`, `verify-change`, `ship`.
- [x] Add the autonomy policy and the tools/access map to AGENTS.md (owner request).
- [x] Verify access:
      - `gh` logged in as Zabdieljr (repo scope).
      - `firebase` CLI switched to `zabdieljr2@gmail.com` for this folder, and can see backend
        `unifiedapp`.
- [x] `.claude/settings.json`: 40 allow rules and 21 ask rules (the hard gates). JSON validated.
- [x] `docs/ai/module-map.md`.
- [x] Owner approved the `start-task` edit. Step 4 is now "decide, then ask only product intent
      or hard gates".
- [x] Trimmed AGENTS.md: architecture tour and code templates moved to `docs/ai/architecture.md`
      (loads on demand), env section merged into section 1b, sections renumbered, all cross-refs
      updated.
      - Always-loaded cost is now ~3.4k tokens (was ~4.5k).
      - Stale "do-not-touch" wording in skills now points to the hard gates (section 1a) and
        sensitive areas (section 8).
- [ ] Owner: install the Google Cloud CLI and run `gcloud auth application-default login`.
- [ ] Next session: check that Claude Code loads CLAUDE.md → AGENTS.md (run `/memory`) and that
      the skills appear (type `/`).
