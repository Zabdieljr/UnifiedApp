# UnifiedApp — Codebase Orientation

## Project Identity

| Property | Value |
|---|---|
| **Framework** | Next.js 16.0.8 (App Router) + React 19 |
| **Styling** | Tailwind CSS 3.4 + Shadcn UI (38 components in `src/components/ui/`) |
| **Backend** | Firebase (`beza-nexus`): Auth, Firestore, Storage, Realtime DB |
| **AI** | Genkit + Google GenAI (11 flows) |
| **Payments** | Stripe + NMI Pay |
| **State** | Zustand + React Context (brand, role, subscription) |
| **Animations** | Framer Motion |
| **Deployment** | Firebase App Hosting via 3 GitHub Actions workflows |

---

## Source Structure (`src/`)

```
src/
├── ai/flows/              # 11 Genkit AI flows (pest ID, chat, security, analytics)
├── app/
│   ├── (auth)/             # Auth layout group
│   ├── (dashboard)/        # 37 dashboard routes (see below)
│   ├── actions/            # 28 modular server action files
│   ├── actions.ts          # Legacy monolith (91KB) — candidate for deprecation
│   ├── api/                # API routes (debug, library, users, webhooks)
│   ├── admin/              # Admin page
│   └── register/           # Registration
├── components/             # 60+ components across 24 feature directories
├── context/                # brand-context, role-provider, subscription-context
├── firebase/               # Admin SDK, client SDK, provider, error handling
├── hooks/                  # 11 hooks (permissions, presence, RTDB, toast, etc.)
├── lib/                    # Utilities, seed data, payments, security
├── services/               # Service layer
└── types/                  # 15 type definition files
```

### Dashboard Routes (37 total)

| Category | Routes |
|---|---|
| **Core** | dashboard, profile, settings, notifications, analytics |
| **Content** | contents, topics, pests, pest-identification, media, library, bookmarks |
| **Community** | community, members, messages, rooms, live |
| **Commerce** | shop (56 children!), orders, credits, pricing, subscription, sponsors |
| **Consulting** | consultations, video-consultations, consultant, expert-availability, expert-dashboard, ai-consultant, ai-summary |
| **Academy** | academy (13 children) |
| **Admin** | admin, users (9 children), crm, advisors, creator |

### AI Flows (11)

`identify-pest`, `ai-chat-farming-advice`, `analyze-user-activity`, `detect-security-threats`, `product-description-generator`, `re-engage-user`, `set-user-role`, `summarize-posts`, `summarize-feed-flow`, `chatbot-answers-customer-inquiries`, `admin-uploads-knowledge-base`

---

## Deployment Architecture

```mermaid
graph LR
    A["Feature Branch"] -->|merge| B["staging"]
    B -->|auto-deploy| C["Staging URL"]
    B -->|merge| D["main"]
    D -->|auto-deploy| E["Production URL"]
    D -->|manual dispatch| F["Client Deploy"]
```

- **3 GitHub Actions**: `deploy-staging.yml`, `deploy-production.yml`, `deploy-client.yml`
- **App Hosting config**: [apphosting.yaml](file:///c:/Users/zabga/.gemini/antigravity/scratch/UnifiedApp/apphosting.yaml) — targets `beza-nexus`
- **Secrets**: `FIREBASE_SERVICE_ACCOUNT_JSON` managed via Firebase Secrets Manager

---

## Error Check Results

### TypeScript Compilation: ✅ CLEAN
`npx tsc --noEmit` exited with **code 0** — no type errors.

### Stale `build_errors.txt` (likely outdated)
The file references 2 errors that no longer reproduce:
- `course-preview-studio.tsx(572,86)` — `string | undefined` not assignable
- `member-search.tsx(29,25)` — expected 1 arg, got 0

These appear to have been **already fixed** since the file was last written.

---

## Notable Observations

> [!IMPORTANT]
> **Monolith `actions.ts`** — The legacy `src/app/actions.ts` is **91KB**. The newer `src/app/actions/` directory has 28 modular files. The monolith should eventually be fully migrated and deleted.

> [!NOTE]
> **No `.agent/` skills directory** exists. If you want agent workflows/skills, they'll need to be created.

> [!NOTE]
> **`apphosting.yaml` has hardcoded values** for `beza-nexus` — per the Anti-Hardcode Protocol, this is acceptable only if this branch is specifically for the beza-nexus tenant. For client branches, these values must be overridden.

---

## Library History (`docs/library/`)

| Date | Task |
|---|---|
| 2026-01-12 | Context Establishment |
| 2026-01-16 | Shop-Community Unification |
| 2026-01-17 | Multi-Tenant Deploy Fix |
| 2026-01-23 | Update Firebase CLI |
| 2026-01-25 | Fix AppHosting Env |
| 2026-02-01 | Pests Cloning |
