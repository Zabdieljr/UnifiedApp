# Architecture & Code Patterns (reference)

Detailed reference that was moved out of `AGENTS.md` so it only loads when needed. Read it before
your first change to an area you haven't seen. `AGENTS.md` sections 4–5 hold the short version.

## Folder layout
```
src/
  app/
    page.tsx                 ← login page (brand-aware)
    (auth)/, register/       ← onboarding & sign-up
    (dashboard)/<feature>/   ← all signed-in features (layout = sidebar, presence, gates)
    actions/<domain>-actions.ts  ← server actions (write path)
    actions.ts               ← LEGACY 2.5k-line monolith of actions: add nothing new here
    api/                     ← webhooks (stripe, nmi), library pdf-proxy/purchase, user search
  components/ui/             ← shadcn primitives (use these; don't hand-roll)
  components/<feature>/      ← feature components
  firebase/                  ← client SDK + hooks (useUser, useRole, useCollection, useDoc…)
  firebase/admin.ts          ← Admin SDK (lazy Proxy, ADC only)
  lib/security/              ← require-auth, rate-limiter, security-logger, threat-response
  lib/payments/              ← gateway-router, stripe-handler, nmi-handler
  ai/flows/                  ← Genkit flows
  types/                     ← shared types (some files are 'use client'!)
  context/                   ← brand, role, subscription providers
```
Where each feature lives: `docs/ai/module-map.md`.

**Provider chain:** `ThemeProvider → FirebaseClientProvider → BrandProvider` (root), then
`Cart → Favorites → Subscription → DashboardMain` in the `(dashboard)` layout.

**Data flow, the house pattern:**
- **Reads:** client subscribes in real time: `useCollection` / `useDoc` / `onSnapshot`.
- **Writes:** client calls a **server action**, which uses the Admin SDK. Firestore rules deny
  client writes for server-owned collections (`allow write: if false`).

**Roles & permissions (RBAC):**
- Roles: Admin, Advisor, Moderator, Farmer, Regular, Sponsor, Investor, `pending`, plus custom
  roles.
- Defaults are in `src/app/actions/role-constants.ts` (`DEFAULT_ROLES`, `FEATURES_LIST`). Live
  copies are in Firestore `roles/{name}`, mirrored to Auth custom claims (`role`, `isAdmin`,
  `isAdvisor`).
- Client checks: `usePermissions().hasPermission(feature, 'view'|'edit'|'delete')`.
- Route gates: `src/components/auth/permission-gate.tsx` (`ROUTE_PERMISSION_MAP`).
- Sidebar: `src/components/dashboard-nav.tsx`.

## Server action template
In `src/app/actions/<domain>-actions.ts` (full recipe: `.claude/skills/server-action/SKILL.md`):
```ts
'use server';
import { adminDb } from '@/firebase/admin';
import { requirePermission } from '@/lib/security/require-auth';
import { revalidatePath } from 'next/cache';

export async function doThingAction(idToken: string, input: Input): Promise<{ success: boolean; error?: string }> {
    const caller = await requirePermission(idToken, 'Rooms', 'edit');
    if ('error' in caller) return { success: false, error: caller.error };
    try {
        // validate input (zod for anything non-trivial), then use caller.uid, never a passed-in uid
        await adminDb.collection('things').doc(input.id).update({ ... });
        revalidatePath('/things');
        return { success: true };
    } catch (error: any) {
        console.error('[doThingAction] Error:', error);
        return { success: false, error: error.message };
    }
}
```
Caller: `const idToken = await user?.getIdToken();` where `const { user } = useUser();` comes
from `@/firebase`.

## `'use server'` file rules
- It may only export **async functions**. No constants, no re-exported values (types are OK).
- It cannot call functions from a `'use client'` module. `src/types/rooms.ts`, `live.ts`,
  `messages.ts`, `notifications.ts`, `analytics.ts`, `creator-analytics.ts` and
  `video-consultation.ts` are `'use client'`. Import **types** from them, but inline any helper
  logic you need.

## Admin SDK
Import `adminDb` / `adminAuth` / `adminStorage` / `adminRtdb` from `@/firebase/admin`. For
`FieldValue`, import from `firebase-admin/firestore`. Avoid the legacy `admin` namespace default
export from `@/lib/firebase/admin-app` in new code.

## Client reads
`useCollection(query)` / `useDoc(ref)` **require** the ref or query to be wrapped in
`useMemoFirebase(() => …, [deps])`, otherwise they throw.

## UI
- shadcn from `@/components/ui/*`, icons from `lucide-react`, toasts via `useToast()`
  (`@/hooks/use-toast`), forms with `react-hook-form` + `zod`.
- Use the path alias `@/…`, not deep relative imports.
- Design direction: `prompts/AI_SYSTEM_ROLE.md` (intentional minimalism, library-first).

## Permission-gated features
They touch 5 places, and missing one causes silent lockouts. See
`.claude/skills/add-permission/SKILL.md`.
1. The `RolePermissions` interface
2. **Every** role in `DEFAULT_ROLES`
3. `FEATURES_LIST`, all three in `role-constants.ts`
4. `ROUTE_PERMISSION_MAP` in `permission-gate.tsx`
5. The nav item in `dashboard-nav.tsx`

## New Firestore collection
Add a matching block to `firestore.rules` (read rule, plus `allow write: if false` if writes go
through server actions) and any composite index to `firestore.indexes.json`. A collection
without rules is denied in production.
