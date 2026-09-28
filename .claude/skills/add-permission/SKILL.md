---
name: add-permission
description: Add a new permission-gated feature (RBAC key) to UnifiedApp and wire it through all five required places so no role gets silently locked out. Use when adding a new sidebar section, admin page, or feature that needs role-based access.
---

# Add an RBAC feature key

Missing any one of these causes a silent lockout or a hidden menu. Do all five.

1. `src/app/actions/role-constants.ts`: add `NewKey: Permission;` to `interface RolePermissions`
   (group it with related keys and add a short comment).
2. The same file: set `NewKey` in **every** role in `DEFAULT_ROLES`:
   Admin, Investor, Advisor, Moderator, Farmer, Regular, Sponsor, pending.
   - Use the helpers `noAccess` / `viewOnly` / `viewEdit` / `fullAccess`.
   - Admin always gets `fullAccess`; `pending` always gets `noAccess`.
   - **Ask the user** what every other role should get.
3. The same file: add `'NewKey'` to `FEATURES_LIST` in the right group. Otherwise the Roles UI
   won't show a row for it.
4. `src/components/auth/permission-gate.tsx`: add `{ prefix: '/new-route', permission: 'NewKey' }`
   to `ROUTE_PERMISSION_MAP`. **Put more specific prefixes before broader ones**, because the
   first match wins.
5. `src/components/dashboard-nav.tsx`: add the nav item `{ href, label, icon, permission: 'NewKey' }`
   in the right section.

## Existing roles in Firestore
`roles/{name}` docs in production won't have the new key. `getRolesAction` merges them with the
`pending` baseline, so the key shows up as no-access until an Admin sets it in Users → Roles.
Tell the user they must grant it there after deploy, or the feature is invisible to everyone
except Admin.

## Server side
Gate the feature's server actions with `requirePermission(idToken, 'NewKey', action)` (see the
`server-action` skill).

Verify with `npm run typecheck`. Because `RolePermissions` is an interface, any role that's
missing the key fails to compile. That's the safety net for step 2.
