---
name: server-action
description: Write a new Next.js server action, or harden an existing one, in UnifiedApp so it verifies the caller with an ID token, validates input, uses the Admin SDK correctly, has matching Firestore rules, and has its client callers updated. Use whenever creating or editing anything in src/app/actions/.
---

# Server action recipe

Server actions are **public HTTP endpoints**: every argument can be forged. Identity comes only
from a verified ID token.

## New action
1. File: `src/app/actions/<domain>-actions.ts`, starting with `'use server'`. **Never add to the
   legacy `src/app/actions.ts`.**
2. First parameter is `idToken: string`. Resolve the caller:
   ```ts
   import { requireUser, requireRole, requirePermission } from '@/lib/security/require-auth';
   const caller = await requirePermission(idToken, '<FeatureKey>', 'edit'); // or requireRole(idToken, ['Admin'])
   if ('error' in caller) return { success: false, error: caller.error };
   ```
   Use `caller.uid` for ownership, "created by", and audit fields. **Never** use a `userId`
   parameter for that.
   - For resource-level rules (e.g. "host or co-host of this room"), check them against
     `caller.uid` after loading the doc.
3. Validate input: zod for objects, explicit checks for strings (length, hex, URL). Build a
   clean object and write only that. Don't spread client input into Firestore.
4. Admin SDK: `import { adminDb, adminStorage, adminAuth } from '@/firebase/admin'`, and
   `FieldValue` from `firebase-admin/firestore`.
5. Return `{ success: boolean; error?: string; ...data }`. Wrap the body in try/catch and log
   `console.error('[actionName] Error:', error)`.
6. Serialize Timestamps (`.toDate().toISOString()`) before returning them to the client.
7. Call `revalidatePath(...)` for any server-rendered page that shows the data.
8. If the action costs money (Gemini, email) or creates user content, rate-limit it right after
   auth: `const limited = await checkActionLimit('ai', caller.uid); if (limited) return { success: false, error: limited };`
   (`@/lib/security/action-limits`). Public actions limit by `await getClientIp()`, plus a
   `'global'` cap if they send email. Add a new entry to `ACTION_LIMITS` if none fits.

## `'use server'` constraints
- Export only async functions (types are fine). Put constants in a non-`'use server'` module.
- Don't call functions from `'use client'` modules (e.g. `src/types/rooms.ts`). Import types
  only, and inline small helpers.

## Firestore rules
New collection or subcollection: add a block to `firestore.rules`, for example
`allow get, list: if request.auth != null; allow write: if false;`. Rules are a sensitive area
(AGENTS.md section 8), so keep the change minimal and call it out in the PR. **Deploying** rules
is a hard gate: never run `firebase deploy` yourself. Add composite indexes to
`firestore.indexes.json` if you query on multiple fields.

## Client caller
```ts
import { getIdTokenOrThrow } from '@/firebase/id-token';   // works anywhere in client code
const result = await doThingAction(await getIdTokenOrThrow(), input);
```
(Inside a component that already has `const { user } = useUser()`, `await user.getIdToken()`
is fine too.)

Find **every** caller with grep before changing a signature. ⚠️ **Typecheck does NOT catch
`userId: string` → `idToken: string` swaps**, because both are strings, so `action(user.uid)`
still compiles and then fails at runtime. After the change, grep for the function name
followed by `(user.uid` / `(userId` and fix each one.

## Hardening an existing action
Change the signature so `userId` becomes `idToken` and derive the uid from it. Keep the rest of
the behavior identical. Update all callers. Note the module as hardened in the active
`docs/library/.../task.md`. One module per commit.

Finish with the `verify-change` skill.
