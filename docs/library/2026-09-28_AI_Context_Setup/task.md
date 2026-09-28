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
- [?] `start-task` skill step 4 still says "ask about anything touching the do-not-touch list".
      Claude's safety check blocked the edit that would align it with the autonomy policy (an
      AI editing its own instructions). **The owner should approve that edit.** The intended
      text is in `walkthrough.md`.
- [ ] Owner: install the Google Cloud CLI and run `gcloud auth application-default login`.
- [ ] Next session: check that Claude Code loads CLAUDE.md → AGENTS.md (run `/memory`) and that
      the skills appear (type `/`).
