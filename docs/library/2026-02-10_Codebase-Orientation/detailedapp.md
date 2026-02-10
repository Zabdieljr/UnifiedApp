# UnifiedApp — Deep Architecture Reference

> **Project:** BEZA UnifiedApp (White-Label SaaS Platform)
> **Stack:** Next.js 16.0.8 · React 19 · Firebase · Tailwind 3.4 + Shadcn UI · Genkit AI · Stripe/NMI · Zustand · Framer Motion
> **Firebase Project:** `beza-nexus` (configurable per-tenant via env vars)

---

## Table of Contents

1. [Provider Architecture](#1-provider-architecture)
2. [Firebase Architecture](#2-firebase-architecture)
3. [Authentication & Login Flow](#3-authentication--login-flow)
4. [Role-Based Access Control (RBAC)](#4-role-based-access-control-rbac)
5. [Firestore Rules & Data Security](#5-firestore-rules--data-security)
6. [Dashboard Layout & Navigation](#6-dashboard-layout--navigation)
7. [Context Providers Deep Dive](#7-context-providers-deep-dive)
8. [Server Actions Architecture](#8-server-actions-architecture)
9. [Security Infrastructure](#9-security-infrastructure)
10. [Subscription & Payments System](#10-subscription--payments-system)
11. [White-Label Branding Engine](#11-white-label-branding-engine)
12. [AI & Genkit Integration](#12-ai--genkit-integration)
13. [Real-Time Features](#13-real-time-features)
14. [Type System & Data Models](#14-type-system--data-models)
15. [Deployment & CI/CD](#15-deployment--cicd)
16. [Known Issues & Technical Debt](#16-known-issues--technical-debt)

---

## 1. Provider Architecture

The app wraps the entire tree in a **layered provider hierarchy**. Understanding this is critical because component behavior depends on which providers are ancestors.

### Root Layout (`src/app/layout.tsx`)
```
<html>
  <ThemeProvider>             ← next-themes (light/dark/system)
    <FirebaseClientProvider>  ← Initializes Firebase client SDK + auth listener
      <BrandProvider>         ← Loads brand config from Firestore, applies CSS vars
        <FontLoader />        ← Loads Google Fonts dynamically from brand config
        {children}
      </BrandProvider>
    </FirebaseClientProvider>
    <Toaster />               ← Shadcn toast notifications
  </ThemeProvider>
</html>
```

### Dashboard Layout (`src/app/(dashboard)/layout.tsx`)
```
<CartProvider>              ← Shopping cart state (Firestore-synced)
  <FavoritesProvider>       ← Product favorites (per-user subcollection)
    <SubscriptionProvider>  ← Subscription tier + feature gating
      <DashboardMain>       ← Sidebar, header, presence, notifications
        {children}
      </DashboardMain>
    </SubscriptionProvider>
  </FavoritesProvider>
</CartProvider>
```

**Key Insight:** The `FirebaseProvider` blocks rendering until auth is resolved (shows a spinner). The `DashboardMain` additionally blocks until `user` is non-null, redirecting to `/` if unauthenticated.

---

## 2. Firebase Architecture

### Client SDK (`src/firebase/index.ts`)
- **Pattern:** Lazy initialization via `initializeFirebase()` singleton
- **Exports:** `db` (Firestore), `rtdb` (Realtime Database), `storage`, `auth`
- **Config Source:** `src/lib/firebase/config.ts` → All values from `process.env.NEXT_PUBLIC_*`
- **Re-exports:** Provider, hooks (`useCollection`, `useDoc`), error handling, non-blocking utilities

### Admin SDK (`src/firebase/admin.ts`)
- **Pattern:** Proxy-based lazy initialization — exports look like direct instances but use JS `Proxy` to defer init until first property access
- **Credentials:** Uses `applicationDefault()` (ADC) — **never** uses service account JSON
- **Environment Requirement:** `FIREBASE_PROJECT_ID` or `GCLOUD_PROJECT` must be set
- **Exports:** `adminAuth`, `adminDb`, `adminStorage`, `adminRtdb` — all proxied
- **Why Proxy?** Avoids build-time errors when the Admin SDK isn't needed (e.g., during static page generation)

### Client Provider (`src/firebase/client-provider.tsx`)
Wraps `FirebaseProvider` and calls `initializeFirebase()` once — passes initialized services as props.

### Firebase Provider (`src/firebase/provider.tsx`)
- Subscribes to `onAuthStateChanged`
- Extracts **user role from custom claims** (`idTokenResult.claims.role`)
- Provides: `user`, `isUserLoading`, `userError`, `userRole`, `isRoleLoading`
- **Hooks exported:** `useFirebase()`, `useAuth()`, `useFirestore()`, `useRTDB()`, `useUser()`, `useRole()`, `useMemoFirebase()`

### Error Handling (`src/firebase/errors.ts`, `error-emitter.ts`)
Central error broadcasting with `FirebaseErrorListener` component that intercepts Firebase-specific errors and displays user-friendly toasts.

---

## 3. Authentication & Login Flow

### Login Page (`src/app/page.tsx` — 569 lines)
The root page IS the login page. It's a highly brand-aware, animated login form:

- **Auth Methods:** Email/password + Google popup
- **Redirects:** If already authenticated → `/community`; after login → `/community`
- **Brand Integration:** Dynamically reads `brand.loginPage` config for:
  - Layout: `centered`, `split-left`, `split-right`
  - Background: gradient or image with configurable fit/position/scale/overlay
  - Animations: `floating`, `pulse`, `kenburns`, `shimmer`, `particles`
  - Logo: Size (sm/md/lg/xl), animation (bounce/pulse/spin/float/none)
  - Custom welcome text, tagline toggle, form logo toggle
  
- **Security Features:**
  - Login success/failure logged via `auth-logging-actions`
  - Brute-force detection: `shouldChallenge` and `isBlocked` states
  - Account lockout after too many failures (15-minute window)

### Registration (`src/app/register/`)
Separate registration page (details in that route).

### Post-Login Flow
1. `FirebaseProvider` picks up the auth state change
2. Custom claims are force-refreshed to get the latest `role`
3. Dashboard layout checks role — if `pending`, shows `PendingApprovalPage` instead of dashboard
4. `updateLastSignInTimeAction` is called server-side
5. Presence is set to `online` in Realtime Database

---

## 4. Role-Based Access Control (RBAC)

### Architecture
The RBAC system has **three layers** that work together:

| Layer | Location | Purpose |
|---|---|---|
| **Custom Claims** | Firebase Auth token | Fast, tamper-proof role check (primary) |
| **Firestore `/roles/`** | Collection | Detailed permissions per role (fetched client-side, cached) |
| **Firestore `/users/{uid}.role`** | User doc | Fallback for legacy users not yet migrated to claims |

### System Roles (7 total, defined in `src/app/actions/role-constants.ts`)

| Role | Description | Key Access |
|---|---|---|
| **Admin** | Full unrestricted access | Everything including Users, CRM, Branding, Analytics |
| **Advisor** | CRM + consultations + content | Community, Contents, CRM, Pests, Consultations |
| **Moderator** | Content moderation | Contents, Topics, Media, Moderation queue, LiveStreaming |
| **Farmer** | Agriculture-focused end user | Community, Library, Shop (view), Pest ID, Consultations |
| **Regular** | Standard community member | Same as Farmer (community-focused) |
| **Sponsor** | Brand sponsor with limited access | Analytics (view), Sponsors (full), limited community |
| **pending** | New unassigned users | Settings only — locked out of everything else |

### Permission Structure
Each role has **30+ feature permissions**, each with `view`, `edit`, `delete` booleans:
```typescript
interface RolePermissions {
  Dashboard: Permission;  // { view, edit, delete }
  Community: Permission;
  Users: Permission;
  // ... 27 more features
  communityActions?: CommunityActions; // granular: post, comment, react, follow, etc.
}
```

### Client-Side Hook (`src/hooks/use-permissions.ts`)
```typescript
const { hasPermission, hasCommunityAction, isLoading } = usePermissions();
// usage:
if (hasPermission('Users', 'edit')) { /* show edit button */ }
if (hasCommunityAction('post')) { /* allow posting */ }
```
- **Cache:** In-memory `permissionsCache` keyed by role name
- **Fallback Chain:** Firestore `/roles/{roleName}` → `DEFAULT_ROLES` constant → `pending` role

### Navigation Gating (`src/components/dashboard-nav.tsx`)
Every nav item declares its required permission:
```typescript
{ href: '/users', label: 'Users', icon: Users, permission: 'Users' }
```
The `DashboardNav` component filters items based on `hasPermission(item.permission, 'view')`.

---

## 5. Firestore Rules & Data Security

### Rules File: `firestore.rules` (516 lines)

**Role Checking Functions:**
- `isAdmin()` — Checks claims.isAdmin, claims.role, AND Firestore fallback
- `isAdvisor()` — Same triple-check pattern
- `isAllowedUserField()` — **Allowlist** of fields users can self-edit (prevents privilege escalation)

### Security Highlights:

| Collection | Read | Write | Notes |
|---|---|---|---|
| `users/{uid}` | Any authed | Self (allowlisted fields) or Admin | Privilege escalation blocked |
| `posts` | Any authed | Author or Admin | Comments: author, post-author, or admin can delete |
| `settings` | **Public** | Admin only | Needed for brand config on login page |
| `roles` | Any authed | Admin only | Client needs to read for permission checks |
| `rooms` | Any authed | **Denied** (server-only) | All writes via Admin SDK server actions |
| `subscriptions` | Self or Admin | Admin only | Server-managed |
| `security_audit_log` | Admin | **All denied** | Immutable — even admins can't write (Admin SDK bypasses) |
| `rate_limits` | **All denied** | **All denied** | Server-only distributed rate limiting |
| `orders` | Self or Admin | Create: authed; Update/Delete: Admin | Users create, admins manage |
| `conversations` | Participants | Participants or Admin | Messages: sender can edit/delete |

### Sub-collections:
- `users/{uid}/bookmarks` — Self-only
- `users/{uid}/favorites` — Self-only
- `users/{uid}/shopping_cart` — Self or Admin
- `users/{uid}/notifications` — Self-only
- `users/{uid}/credit_transactions` — Self or Admin read; authed create
- `users/{uid}/enrollments` — Self or Admin
- `users/{uid}/courseNotes` — Self-only
- `users/{uid}/academy` — Self-only (XP, achievements)

---

## 6. Dashboard Layout & Navigation

### Layout Structure (`src/app/(dashboard)/layout.tsx`)

**DashboardMain** manages:
1. **Auth Guard:** Redirects to `/` if no user
2. **Pending Gate:** Shows `PendingApprovalPage` if `userRole === 'pending'`
3. **Presence:** Sets user online/offline in Realtime DB (`/presence/{uid}`)
4. **Sign-in Tracking:** Calls `updateLastSignInTimeAction` once per session
5. **Notifications:** Polls `getUnreadNotificationCountAction` every 30 seconds
6. **Header:** Search bar, cart badge, notification bell, user avatar dropdown with status toggle
7. **Sidebar:** Permission-filtered `DashboardNav`
8. **Floating Chat:** Always visible for authenticated non-pending users

### Navigation Groups (6):

| Group | Items |
|---|---|
| **Community** | Community, Members, Messages, Rooms, Live, Shop, Credits, My Plan, Sponsors |
| **Tools** | Academy, Video Calls, Consultations, Pests, Library, Contents, Pest ID, Moon Phase |
| **Creator Studio** | Creator Studio, Sub Studio, Analytics, CRM, Admin, Topics, Users, Engagement, Instant Call |
| **AI** | AI Consultant, AI Feed Summary |
| **Platform** | Settings, Notifications, Bookmarks |

---

## 7. Context Providers Deep Dive

### BrandProvider (`src/context/brand-context.tsx`)
- **Source:** Firestore `settings/brand` document
- **Manages:** Complete white-label theming (colors, typography, shape, identity, terminology)
- **DOM Application:** Converts hex colors to HSL and sets as CSS custom properties on `<html>`
- **Dark Mode:** Preserves brand identity colors (primary, accent) but resets surfaces to defaults
- **Features:** Presets (midnight, earth, forest, ocean), dirty-state tracking, save/reset
- **Hooks:** `useBrand()`, `useBrandValues()`, `useTerminology()`

### RoleProvider (`src/context/role-provider.tsx`)
- **Source:** Firestore `users/{uid}` document (real-time listener)
- **Syncs with:** Firebase Auth custom claims (calls `getIdToken(true)` when role changes in Firestore)
- **Note:** Dashboard layout uses `useRole()` from Firebase provider (custom claims), NOT this provider. This provider exists for real-time reactivity to admin role changes.

### SubscriptionProvider (`src/context/subscription-context.tsx`)
- **Source:** Firestore `subscriptions/{uid}` (real-time listener)
- **Auto-creates:** Free subscription (`seed` tier) if none exists via `ensureFreeSubscriptionAction`
- **Feature Gating:** `canUseFeature(featureId)` checks against comprehensive feature matrix
- **Tier Hierarchy:** `seed` (free) → `sprout` → `bloom` ($29.99/mo) → `harvest` ($99.99/mo)
- **Hooks:** `useSubscription()` → `{ subscription, currentTier, hasAccess, canUseFeature, availableFeatures }`

---

## 8. Server Actions Architecture

### Legacy Monolith: `src/app/actions.ts` (91KB)
A massive single file containing all original server actions. **Still in use** — not yet fully migrated.

### Modular Actions: `src/app/actions/` (28 files)
The new, properly organized server action modules:

| Module | Size | Scope |
|---|---|---|
| `subscription-actions.ts` | 75KB | Subscription CRUD, tier changes, Stripe/NMI integration |
| `consultation-actions.ts` | 55KB | Video consultations booking, scheduling, status |
| `live-actions.ts` | 38KB | Live streams, audio rooms |
| `availability-actions.ts` | 27KB | Consultant availability management |
| `topic-actions.ts` | 20KB | Topics CRUD, categories |
| `subtopic-actions.ts` | 18KB | Subtopics within topics |
| `library-actions.ts` | 15KB | Document library management |
| `role-constants.ts` | 13KB | Shared role/permission definitions |
| `analytics-actions.ts` | 14KB | Analytics data aggregation |
| `reminder-actions.ts` | 13KB | Consultation reminders |
| `role-actions.ts` | 12KB | Role assignment, custom claims sync |
| `credit-actions.ts` | 11KB | Credit management |
| `package-actions.ts` | 10KB | Consultation packages |
| `plan-actions.ts` | 10KB | Subscription plan management |
| `pest-actions.ts` | 10KB | Pest database management |
| `notification-actions.ts` | 9KB | Notification CRUD |
| `bookmark-actions.ts` | 8KB | Bookmark CRUD |
| `chat-actions.ts` | 7KB | Chat/messaging |
| `email-actions.ts` | 7KB | Email sending via Resend |
| `content-meta-actions.ts` | 6KB | Content metadata |
| `support-actions.ts` | 5KB | Support ticket handling |
| `security-actions.ts` | 5KB | Security operations |
| `agent-availability-actions.ts` | 4KB | Agent scheduling |
| `topic-category-actions.ts` | 4KB | Topic categories |
| `search-actions.ts` | 4KB | Search functionality |
| `auth-logging-actions.ts` | 3KB | Auth event logging |
| `report-actions.ts` | 3KB | Content reporting |
| `user-actions.ts` | 2KB | User profile actions |

### Pattern: All actions use `'use server'` directive and follow this pattern:
```typescript
export async function someAction(idToken: string, ...args) {
  // 1. Verify the token via Admin Auth
  // 2. Check role/permissions
  // 3. Perform Firestore operations via Admin SDK
  // 4. Return { success, data?, error? }
}
```

---

## 9. Security Infrastructure

### Safe Action Middleware (`src/lib/security/safe-action.ts`)
A factory function for creating secure server actions with built-in:

1. **Authentication:** Verifies Firebase ID token from cookies
2. **RBAC Authorization:** Checks role against required role(s)
3. **Zod Input Validation:** Schema-based input sanitization
4. **Rate Limiting:** In-memory store (per-user, per-action)
5. **Audit Logging:** Via security logger

**Convenience wrappers:**
- `createAdminAction()` — Admin-only
- `createRateLimitedAction()` — 10 req/min
- `createSensitiveAction()` — 3 req/min (for destructive operations)

### Security Logger (`src/lib/security/security-logger.ts`)
Logs security events to `security_audit_log` collection (immutable — client-side rules deny all writes).

### Threat Response (`src/lib/security/threat-response.ts`)
Automated response system for detected threats (brute force, suspicious activity).

### Rate Limiter (`src/lib/security/rate-limiter.ts`)
Distributed rate limiting using Firestore `rate_limits` collection.

---

## 10. Subscription & Payments System

### Subscription Tiers (4 tiers, defined in `src/types/subscription.ts`)

| Tier ID | Name | Price/mo | Price/yr | Key Features |
|---|---|---|---|---|
| `seed` | Seed 🌱 | Free | Free | Community, browse content, basic analytics |
| `sprout` | Sprout | — | — | Comments, DMs, courses, certificates |
| `bloom` | Bloom 🌺 | $29.99 | $299.99 | Creator tools, live streaming, advanced analytics, monetization |
| `harvest` | Harvest 🌳 | $99.99 | $999.99 | Enterprise: API, white-label, team management, custom contracts |

### Feature Access Matrix
42+ platform features mapped to tier requirements via `PLATFORM_FEATURES` array:
- **Core (seed):** Browse community, view content, moon phases, pest library, watch streams
- **Communication (sprout):** Post comments, DMs, create posts, download resources
- **Creator (bloom):** Host live streams, create courses, advanced analytics, monetization
- **Enterprise (harvest):** API access, white-label, team management

### Payment Gateway Router (`src/lib/payments/gateway-router.ts`)
- **Factory Pattern:** `getGatewayHandler()` dynamically imports Stripe or NMI handler
- **Interface:** `GatewayHandler` with `createSubscription`, `cancelSubscription`, `updateSubscription`, `chargeOneTime`, `getPaymentMethods`, `pauseSubscription`, `resumeSubscription`
- **Config:** Cached in-memory with 1-minute TTL, sourced from Firestore `settings/payment-config`
- **Handlers:**
  - `src/lib/payments/stripe-handler.ts` (17KB)
  - `src/lib/payments/nmi-handler.ts` (12KB)

### Credits System (`src/types/credits.ts`)
In-app currency for consultations, premium content, etc. Managed via `credit-actions.ts`.

---

## 11. White-Label Branding Engine

### BrandConfig (`src/types/branding.ts` — 310 lines)
Complete brand customization stored in Firestore `settings/brand`:

```
BrandConfig
├── theme: ThemeConfig
│   ├── name, mode (light/dark/system)
│   ├── colors: ColorPalette (15 semantic colors)
│   ├── darkColors?: ColorPalette (overrides for dark mode)
│   ├── typography: { fontFamily, headingFontFamily, fontSize, lineHeight, weights }
│   └── shape: { borderRadius (none→full), shadowIntensity }
├── identity: BrandIdentity
│   ├── name, tagline
│   └── logoUrl, logoDarkUrl, faviconUrl, ogImageUrl
├── terminology: CustomTerminology
│   └── members, posts, community, courses, shop (rename any UI label)
├── socialLinks: { website, instagram, facebook, twitter, youtube, linkedin, tiktok, discord }
├── footer: FooterConfig
│   └── showPoweredBy, copyright, columns[] of links
└── loginPage: LoginPageConfig
    ├── layout: centered | split-left | split-right
    ├── backgroundType: gradient | image
    ├── backgroundImage, gradientFrom, gradientTo
    ├── overlayOpacity, animationType (floating|pulse|kenburns|shimmer|particles)
    ├── showTagline, showFormLogo, welcomeText
    ├── logoSize (small→xlarge), logoAnimation (bounce|pulse|spin|float)
    └── imageFit, imagePosition, imageScale
```

### Presets (4 built-in):
- **Midnight:** Dark purple (#8B5CF6) + deep blues
- **Earth:** Warm oranges (#EA580C) + stone tones
- **Forest:** Natural greens (#16A34A) + earth tones
- **Ocean:** Cool blues (#0EA5E9) + sky tones

### DOM Application Flow:
1. `BrandProvider` loads config from Firestore
2. For each color in palette: converts hex → HSL → sets as CSS `--variable`
3. Dark mode: Preserves identity colors (primary, accent), removes surface overrides so Tailwind defaults take over
4. Typography and border-radius applied as CSS vars
5. `FontLoader` component dynamically loads Google Fonts

---

## 12. AI & Genkit Integration

### Location: `src/ai/`
```
src/ai/
├── genkit.ts       ← Genkit instance initialization (Google GenAI plugin)
├── dev.ts          ← Dev server entrypoint
└── flows/          ← 11 AI flows
```

### AI Flows (11):

| Flow | File | Purpose |
|---|---|---|
| Pest Identification | `identify-pest.ts` | Image-based pest identification |
| Farming Chat | `ai-chat-farming-advice.ts` | AI farming advisor chatbot |
| Customer Chatbot | `chatbot-answers-customer-inquiries.ts` | Customer support bot |
| Activity Analysis | `analyze-user-activity.ts` | User behavior analytics |
| Security Detection | `detect-security-threats.ts` | Automated threat detection |
| Product Descriptions | `product-description-generator.ts` | AI-generated product copy |
| User Re-engagement | `re-engage-user.ts` | Automated re-engagement messaging |
| Role Assignment | `set-user-role.ts` | AI-assisted role recommendation |
| Feed Summary | `summarize-feed-flow.ts` | Community feed summarization |
| Post Summary | `summarize-posts.ts` | Individual post summarization |
| Knowledge Base | `admin-uploads-knowledge-base.ts` | Admin content ingestion |

---

## 13. Real-Time Features

### Presence System
- **Location:** Dashboard layout + `src/hooks/use-presence.ts`
- **Tech:** Firebase Realtime Database (`/presence/{uid}`)
- **States:** `online` | `offline`
- **Mechanism:** `onDisconnect` handler sets offline state when connection drops
- **Companion:** `use-active-users.ts` listens to presence for member directory

### Live Streaming (`src/app/(dashboard)/live/`)
- Stream hosting and viewing
- In-stream chat (`streams/{streamId}/chat/`)
- Server-action managed lifecycle

### Audio Rooms (`src/app/(dashboard)/rooms/`)
- Clubhouse/Twitter Spaces-style audio rooms
- **All writes server-side** — Firestore rules deny client writes to `rooms/`
- Room chat via subcollection

### Video Consultations
- WebRTC signaling via Firestore (`calls/` collection with `offerCandidates`/`answerCandidates` subcollections)
- Booking system with availability management
- In-call chat
- Consultation reminders via email (Resend)

### Messaging / DMs
- `conversations/{conversationId}/messages/` — real-time via Firestore listeners
- Participant-scoped access (Firestore rules check `participantIds`)
- Floating chat widget (`FloatingChat` component)
- Unread count tracking (`use-total-unread-count.ts`)

---

## 14. Type System & Data Models

### Type Files (15, in `src/types/`):

| File | Domain |
|---|---|
| `subscription.ts` | Tiers, billing, features matrix (42+ features) |
| `branding.ts` | Brand config, themes, presets, login page |
| `payment-config.ts` | Gateway config (Stripe/NMI), payment settings |
| `credits.ts` | Credit system, packages, transactions |
| `video-consultation.ts` | Consultation sessions, scheduling |
| `consultation-packages.ts` | Pricing packages for consultations |
| `rooms.ts` | Audio room definitions |
| `live.ts` | Live streaming types |
| `messages.ts` | Chat/DM types |
| `library.ts` | Document library |
| `analytics.ts` | Analytics data structures |
| `creator-analytics.ts` | Creator-specific analytics |
| `notifications.ts` | Notification system |
| `member-directory.ts` | Member profiles and directory |
| `academy.ts` | Courses, enrollments, progress |

---

## 15. Deployment & CI/CD

### GitHub Actions (3 workflows in `.github/workflows/`):
- **`deploy-staging.yml`** — Auto-deploys on merge to `staging`
- **`deploy-production.yml`** — Auto-deploys on merge to `main`
- **`deploy-client.yml`** — Manual dispatch for client tenant deployments

### App Hosting (`apphosting.yaml`):
- `buildConfig.useframeworknpm: true` (uses Next.js native builder)
- `runConfig.maxInstances: 1`
- **Secrets:** `FIREBASE_SERVICE_ACCOUNT_JSON` from Firebase Secret Manager
- **Env vars:** All Firebase config injected here (per-branch for multi-tenancy)

### Firebase Config (`firebase.json`, `.firebaserc`):
- Default project: `beza-nexus`
- Hosting, Firestore, Storage, Database rules all configured
- Firestore indexes: `firestore.indexes.json` (pre-defined compound indexes)

### Multi-Tenant Strategy:
```
Branch = Tenant

main         → Production (beza-nexus)
staging      → Staging environment
client-b     → Client B's project (different apphosting.yaml values)
```

---

## 16. Known Issues & Technical Debt

### High Priority
1. **`src/app/actions.ts` (91KB monolith)** — Legacy server actions file still in use. Needs full migration to `src/app/actions/` modules. Risk: Merge conflicts, slow IDE performance.

2. **Duplicate `consultations` rules in Firestore** — The collection is defined twice (lines 159-176 and 410-442) with slightly different rules. The second definition overrides the first.

3. **Payment config not yet Firestore-backed** — `getPaymentConfig()` returns `DEFAULT_PAYMENT_CONFIG` with a TODO comment. Gateway selection is static.

### Medium Priority
4. **Rate limiting is in-memory** — `safe-action.ts` uses a `Map` for rate limits. Won't work across multiple instances. Comment says "use Redis in production."

5. **`build_errors.txt` is stale** — References 2 errors that no longer reproduce. Should be deleted.

6. **`dynamic = 'force-dynamic'`** — Dashboard layout exports this to prevent build-time Firebase errors. Consider per-page dynamic rendering instead.

7. **Hardcoded email in Firestore rules** — `site_config` write rule includes `zabdieljr2@gmail.com`. Should use Admin role check exclusively.

### Low Priority
8. **No `.agent/` directory** — No agent skills or workflows defined for this workspace.

9. **Stale progress/work-done markdown files** — Multiple `.md` files in `src/` (e.g., `nov10to22progress.md`) that should be archived to `docs/`.

10. **`upgradeTo` in SubscriptionContext deprecated** — The function logs a deprecation warning but still exists in the interface.
