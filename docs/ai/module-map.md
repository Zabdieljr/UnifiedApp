# Module Map: where each feature lives

A quick index so any AI (or human) can find the right files before changing something. It was
generated from the code on 2026-09-28. **Paths are accurate as of that date. Verify with a
quick search before relying on one.** Update this file when you add or move a module.

Legend: 🔒 = server actions verify the caller (`require-auth` / `verifyIdToken`).
⚠️ = actions still trust a client-supplied `userId` (harden them when you touch the module).

Route gate = the permission key in `src/components/auth/permission-gate.tsx`.

| Module | Routes (`src/app/(dashboard)/…`) | Gate | Components | Server actions | Firestore collections |
|---|---|---|---|---|---|
| **Community** (feed, posts, comments, reactions) | `community/`, `community/reports` | Community / Moderation | `components/community/` | legacy `app/actions.ts` (posts), `report-actions.ts` 🔒, `analytics-actions.ts` ⚠️ | `posts`, `comments`, `reports` |
| **Members / profiles / follow** | `members/`, `profile/` | Members | `components/members/` | `user-actions.ts` ⚠️, legacy `actions.ts` | `users` |
| **Messages / chat** | `messages/` | Messages | `components/chat/` | `chat-actions.ts` ⚠️ | RTDB `chatRooms`, `userChats`; `users` |
| **Notifications** | `notifications/` | Notifications | `components/notifications/` | `notification-actions.ts` ⚠️ | per-user notification docs |
| **Bookmarks** | `bookmarks/` | Bookmarks | — | `bookmark-actions.ts` ⚠️ | `bookmarks`, `bookmarkFolders` |
| **Live Rooms** (audio/video, stage, whiteboard, polls, recommendations) | `rooms/`, `rooms/[roomId]` | LiveStreaming | `components/rooms/`, hooks `use-room-media.ts`, `use-room-whiteboard.ts` | `live-actions.ts` ⚠️, `room-stage-` / `room-polls-` / `room-recommendations-` / `room-branding-actions.ts` ⚠️ | `rooms` (+ `chat`, `polls`, `recommendations`, `files`, `moderationLogs`, `webrtc_signals`), `studio_identities` |
| **Live Streams** | `live/` | LiveStreaming | `components/live/` | `live-actions.ts` ⚠️ | `live_streams` |
| **Topics / Contents** (knowledge hierarchy) | `topics/`, `contents/` | Topics / Contents | `components/topics/`, `components/subtopics/`, `components/contents/` | `topic-actions.ts`, `subtopic-actions.ts`, `topic-category-actions.ts`, `content-meta-actions.ts` ⚠️ | `topics` (+ `subtopics`), `contents`, `categories` |
| **Academy / Library** (courses, PDFs) | `academy/`, `academy/library/studio` | Academy | `components/academy/` (+ `library/`), `services/academy-service.ts` | `library-actions.ts` 🔒; API `api/library/pdf-proxy` (purchase route removed 2026-09-29) | `courses`, `enrollments`, library docs, `purchases` |
| **Discover / Wiki** | `/discover`, `admin/discover-studio` | public / Billing | `components/discover/` | `discover-actions.ts` ⚠️ | `discover_content` |
| **Shop** (catalog, cart, favorites, checkout) | `shop/`, `orders/`, `/admin/orders` | Shop | `components/shop/` (+ `admin`, `studio`), `lib/shop/*` (cart/favorites contexts, shipstation) | legacy + `lib/payments/*`; webhooks `api/webhooks/stripe`, `api/webhooks/nmi` | `products`, `orders` |
| **Subscriptions / plans / billing** 💰 | `subscription/`, `subscription/studio`, `pricing/`, `admin/billing` | Dashboard / Users / Billing | `components/subscription/`, `context/subscription-context.tsx`, `lib/subscription/plan-helpers.ts` | `subscription-actions.ts` (2.3k lines) 🔒, `plan-actions.ts` 🔒, `billing-actions.ts` 🔒 | `subscriptions`, `subscriptionPlans` (⚠️ one read of `subscription_plans`), `invoices`, `promoCodes`, `usedPromoCodes`, `paymentMethods`, `pauseHistory`, `referrals`, `usage` |
| **Credits / packages** 💰 | `credits/` | Credits | `components/credits/` | `credit-actions.ts` 🔒, `package-actions.ts` 🔒 | `subscriptions`, `user_packages` |
| **Consultations / video calls / experts** | `consultations/`, `video-consultations/`, `expert-dashboard/`, `expert-availability/`, `advisors/`, `consultant/`, `test-call/` | Consultations / VideoCalls / Advisors / InstantCall | `components/consultations/` | `consultation-actions.ts` (1.4k lines) ⚠️, `availability-actions.ts` ⚠️, `reminder-actions.ts` ⚠️, `agent-availability-actions.ts` ⚠️ | `consultations` (+ `notes`), `bookings`, `consultation_reminders`, `advisors`, `support_config` |
| **Pests / Pest ID (AI)** | `pests/`, `pest-identification/` | Pests / Pest ID | `components/pests/`, root `*pest*` components | `pest-actions.ts` ⚠️, legacy `actions.ts`; flow `ai/flows/identify-pest.ts` | `pests`, pest types |
| **Moon phase** | `moon-phase/` | Moon Phase | `moon-phase-*.tsx` | legacy `getMoonPhaseAction` (RapidAPI) | — |
| **AI Consultant / Feed Summary** | `ai-consultant/`, `ai-summary/` | AI | — | `ai-summary/actions.ts`; flows in `src/ai/flows/` | reads `posts` |
| **CRM** | `crm/` | CRM | `components/crm/` | legacy `actions.ts` (`updateUserAction` 🔒, interactions) | `users`, `interactions`, `tasks` |
| **Users & Roles admin** | `users/`, `users/roles`, `users/[id]` | Users | root `*-user-dialog.tsx`, `create-role-dialog.tsx`, `users-table*.tsx`, `components/admin/` | `role-actions.ts` 🔒 (mutations), legacy `create/update/deleteUserAction` 🔒 | `users`, `roles`, `role_requests` |
| **User analysis / security center / engagement** | `users/analysis`, `users/security`, `users/engagement` | Users | `components/security/`, `components/analytics/` | page-local `actions.ts`, `security-actions.ts` ⚠️, `auth-logging-actions.ts` | `security_audit_log`, `security_alerts`, `activityLog`, `rate_limits` |
| **Analytics / Creator Studio** | `analytics/`, `creator/`, `dashboard/` | Analytics / Dashboard | `components/analytics/`, `components/dashboard/` | `analytics-actions.ts` ⚠️ | `posts`, `comments`, `analytics_events` |
| **Support inbox** | `admin/support`, floating support menu | Users | `components/chat/` (support), `hooks/use-guided-tour.ts` | `support-actions.ts` ⚠️, `email-actions.ts` | `support_requests` (+ `replies`), `support_config` |
| **Legal / disclaimers / consent** | `admin/legal`, `/legal/[slug]` | LegalStudio | `components/legal/` (`ConsentGate`) | `disclaimer-actions.ts` 🔒, `consent-actions.ts` 🔒 | `disclaimers`, consents |
| **Branding (white-label)** | `settings/branding` | Branding | `components/branding/`, `context/brand-context.tsx` | legacy / settings actions | `settings`, `site_config` |
| **Investors hub** | `investors/`, `admin/investors` | InvestorsHub / Billing | — | `investor-actions.ts` ⚠️ | `investorProfiles`, `investorBroadcasts`, `appReleases`, `settings` |
| **Magic Drop / access portal** | `admin/access-ops` | Billing | `components/admin/access/` | `library-actions.ts` ⚠️ | — |
| **Sponsors** | `sponsors/` | Sponsors | root `*-sponsor-dialog.tsx` | legacy `actions.ts` | `sponsors` |
| **Media** | `media/` | Media | `media-upload-form.tsx` | legacy storage actions | Storage |
| **Auth / onboarding / login** | `/` (login), `/register`, `(auth)/onboarding`, `/mobile-hub` | public | `components/auth/` | `auth-logging-actions.ts`, legacy `updateLastSignInTimeAction` 🔒 | `users` |

## Cross-cutting infrastructure
| Concern | Where |
|---|---|
| Caller verification | `src/lib/security/require-auth.ts` |
| Rate limiting / threat response / audit | `src/lib/security/*` |
| Permissions (client) | `src/hooks/use-permissions.ts`, `src/components/auth/permission-gate.tsx`, `src/components/dashboard-nav.tsx` |
| Role definitions | `src/app/actions/role-constants.ts` |
| Presence (online status) | RTDB `/presence/{uid}` in `(dashboard)/layout.tsx`, `hooks/use-presence.ts` |
| Firebase client hooks | `src/firebase/*` (`useUser`, `useRole`, `useCollection`, `useDoc`, `useMemoFirebase`) |
| Admin SDK | `src/firebase/admin.ts`, legacy `src/lib/firebase/admin-app.ts` |
| Payments routing | `src/lib/payments/gateway-router.ts` |
| Env validation | `src/lib/env-validator.ts` |
| Rules | `firestore.rules`, `storage.rules`, `database.rules.json` |
| Past work and decisions | `docs/library/*` (dated folders) |
