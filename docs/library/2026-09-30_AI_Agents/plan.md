# AI Agents — Plan & Walkthrough (2026-09-30)

> **Owner's idea:** AI "members" that keep the community active and show up in "Active now",
> plus a dashboard with a card per agent to switch it on/off, run it, and see what it did.

## Owner decisions
- Agents: **Community, Live Room, Recruiting, Academy Coach, Tester (regular-user QA)**
- **AI writes** the content (Gemini), capped at 20 runs per agent per day
- Members always see an **"AI Agent" badge**
- Agents act **only when an admin presses "Run now"** (no schedule)

## The agents
| Agent | Name | "Run now" does |
|---|---|---|
| Community | Sparky | Writes a tip/question post in a published topic; replies to the latest member post it hasn't answered |
| Live Room | Relay | Schedules a live room for the next day (12:00 UTC) and posts a reminder |
| Recruiting | Journey | Posts career guidance or an open "who's hiring?" thread (never invents job openings) |
| Academy Coach | Coach Ohm | Picks a published course and posts a "lesson of the day" with a link |
| Tester | Tess | Health check: database read/write, file storage, live chat (Realtime DB), AI, AI writing; pass/fail per check |

Prompts carry the brand name/tagline and an audience (default: US electricians, contractors,
apprentices and electrical employees; `agents_config/settings.audience` can override it), and
forbid invented code sections, prices, laws, companies or job openings.

## How it works
- **Dashboard:** `/admin/agents` (Admin only; sidebar → Admin → AI Agents).
- **Member profiles:** `users/agent-<id>` (`isAgent: true`, role Member, no login). Created when
  an agent is first turned on. They show in Members, Profiles and "Active now" (presence is set
  online while the agent is on).
- **State:** `agents/{id}` (enabled, last run, run count). **Log:** `agent_activity`. Both are
  server-only (no client rules), read through Admin-only server actions.
- **Content markers:** posts `authorIsAgent: true`, comments `authorIsAgent: true`, rooms
  `createdByAgent: true`.
- **Code:** `src/lib/agents/definitions.ts` (who they are), `src/lib/agents/run-agent.ts`
  (behaviors), `src/app/actions/agent-actions.ts` (Admin-only actions, `agentRun` rate limit),
  `src/app/(dashboard)/admin/agents/page.tsx` (dashboard). Badges in the post card, member card
  and profile.

## AI model & key (found while building this)
- The app's AI features pointed at **retired models** (`gemini-1.5-flash`; the agents'
  `gemini-2.5-flash` is closed to new users). Now one default for everything:
  `gemini-flash-latest` in `src/ai/genkit.ts`.
- The Gemini key in the committed `.env` is **invalid** (Google: "API key not valid"), so live AI
  features were failing. The owner provided a new key:
  - **Live:** stored as App Hosting secret `GEMINI_API_KEY` (Secret Manager, access granted to
    backend `unifiedapp`) and referenced in `apphosting.yaml`. It overrides `.env` at runtime.
  - **Local:** `.env.local` (git-ignored).
- ⚠️ **Google reports the key's AI Studio project has no prepaid credits left** (402
  RESOURCE_EXHAUSTED). **The owner must add credits or billing in AI Studio**; until then every
  AI call (agents, chatbot, consultant, summaries) fails. The Tester agent shows this as
  "AI: …refused".
- The key was pasted in chat; after the demo, restrict it to the Generative Language API in
  Google Cloud (or rotate it).

## Demo content extras (same day)
`docs/library/2026-09-30_Electrician_Demo/demo-extras.js` added:
- 3 posts: a YouTube video, a PDF checklist, and an OSHA link
- The "Residential Wiring Fundamentals" course: 3 chapters, 7 YouTube lessons and a PDF
- 2 library PDFs
- 2 shop categories and 3 products

Remove with `--restore`.

## Separate switches: "Run now" and "Member chat" (2026-10-01)
The owner turned the agents off and then couldn't chat with Journey: one switch controlled both
posting and member chat. Owner decision: **separate switches**.
- `agents/{id}.enabled`: allows **Run now** (posting/acting). Unchanged.
- `agents/{id}.chatEnabled`: members can chat with the advisor (`CHAT_AGENTS` only). The chat's
  "offline" notice now follows this switch only.
- The agent shows online (presence) while either switch is on. Turning either on creates its
  member profile.
- Code: `setAgentChatEnabledAction` + shared `setAgentSwitch` in `src/app/actions/agent-actions.ts`;
  labeled switches on each card in `src/app/(dashboard)/admin/agents/page.tsx`.

## Adding a new agent (the pattern)
1. `src/lib/agents/definitions.ts`: add it to `AGENTS` (id, name, emoji, color, role, description,
   action). Add the id to `CHAT_AGENTS` if members should chat with it.
2. `src/lib/agents/run-agent.ts`: its "Run now" job in `runAgent` (and its chat persona in
   `answerAsAgent` if it chats).
3. The dashboard card, profile, AI Agent badge, run limit (20/day) and chat limits (3/day, 10/week)
   come automatically.
4. E2E: add its id to the list in `e2e/admin.spec.ts`; add a chat page test if it chats.
