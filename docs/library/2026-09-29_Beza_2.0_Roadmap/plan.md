# Beza Unified App 2.0 — Roadmap

> **What this is:** The master plan for 2.0. The goal is a white-label platform that brands
> (CurrentHire, Mykywa, …) license and run as their own app, secure enough to sell and polished
> enough to be the reason they choose it. We harden the foundation first, then build 2.0 on it.

## Decisions locked with the owner (2026-09-29)
1. **Audience:** 2.0 is a **white-label platform** sold to many brands. Each brand gets its own
   branding and community. Every feature must be brand-configurable, never hard-coded to one
   brand.
2. **Staging: yes.** A separate Firebase project and App Hosting backend with fake data. Big 2.0
   changes land there before live.
3. **Order:** guardrails + security first, **2.0 vision planned in parallel**, and 2.0
   building starts after Stages 1–2.
4. **Priority areas (all four):** Community & members · Live Rooms & streams · Academy &
   library · Shop & subscriptions.

## Principles ("Jobs / Musk / Pentagon")
- **Jobs (product):** fewer things, done brilliantly. Every screen has one clear job. Cut
  before adding.
- **Musk (vision):** design for many brands and scale from day one: multi-tenant, fast, and
  automated.
- **Pentagon (security):** every server action verifies the caller. Rules are tested. Secrets
  never touch code. Bots are blocked (App Check). Every change is checked before it ships.

## Stages

### Stage 1 — Guardrails (now)
- Retire the three dead deploy workflows (they last ran Jan 2026 and target the wrong
  product).
- A PR check workflow runs typecheck + lint + tests + build on every PR to `master`.
- ESLint flat config, warn-only at first so the existing code isn't blocked.
- Vitest plus the first unit tests on pure logic (roles consistency, polls, plan helpers,
  id encoder).

### Stage 2 — Security sweep (with Stage 1, one module per PR)
Harden the remaining ~30 action modules by risk:
1. **Money:** `subscription-`, `credit-`, `package-`, `plan-actions.ts`, library purchase API
2. **Live Rooms & streams:** `live-actions.ts`, `room-*-actions.ts`
3. **Consultations / bookings / availability**
4. **Community, chat, bookmarks, notifications, reports**
5. Everything else

Also in this stage:
- Firestore rules tests with the emulator. Fix the duplicate `consultations` block and the
  hard-coded admin email.
- Dependency vulnerabilities (5 critical: `jspdf`, `protobufjs`, `fast-xml-parser`,
  `handlebars`, `websocket-driver`).
- **Firebase App Check**, so only the real app can call the backend.
- Rate limiting that works across server instances.

### Stage 3 — Staging environment
- New Firebase project (e.g. `beza-staging`) on the Blaze plan. **The owner links billing.**
- An App Hosting backend that deploys a `staging-2` branch (the old frozen `staging` branch
  stays untouched).
- A seed script with fake users per role, sample rooms, courses and products.

### Stage 4 — 2.0 vision (planned in parallel, built after Stages 1–2)
- `vision.md`: who each brand's end user is, the core promise, and the 3–5 "wow" moments per
  priority area.
- Design direction: one design system, applied consistently (shadcn-based, brand tokens from
  Brand Studio).
- Build order across the four priority areas, decided with the owner.

## Out of scope for now
Rewriting working features for style alone, new major dependencies, and touching the frozen
branches.
