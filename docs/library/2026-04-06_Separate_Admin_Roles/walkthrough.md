# Walkthrough: Separate Admin Modules in Roles Matrix

## Problem

`User Analysis`, `Security Center`, and `Engagement` sidebar routes were all tied to the single `Users` permission key. Admins had no way to grant access to one without granting all four. The Roles matrix had only one generic `Users` row for all of them.

---

## Changes

### 1. `src/app/actions/role-constants.ts`

**Interface:** Added three new `Permission` keys to `RolePermissions`:
```ts
UserAnalysis: Permission;   // User analytics & behaviour insights
SecurityCenter: Permission; // Security audit log & alerts
Engagement: Permission;     // Engagement & campaign tools
```

**DEFAULT_ROLES:** All seven roles updated:
- **Admin** → `fullAccess` for all three
- **Advisor, Moderator, Farmer, Regular, Sponsor, pending** → `noAccess` (same as their `Users` level)

**New export:**
```ts
export const FEATURES_LIST: (keyof Omit<RolePermissions, 'communityActions'>)[] = [...]
```
This is the single source of truth for which features appear in the role UI matrix. All 43 permission keys are listed in UI display order, including the three new ones under the Admin section.

### 2. `src/components/create-role-dialog.tsx`

- Removed the local `FEATURES` array (was stale and missing many keys).
- Imports and uses `FEATURES_LIST` from `role-constants.ts` instead.

### 3. `src/app/(dashboard)/users/roles/page.tsx`

Replaced the `Object.keys(role.permissions).filter(...)` loop with:
```ts
{FEATURES_LIST.map(permKey => {
    const perm = (role.permissions[permKey] as ...) ?? { view: false, edit: false, delete: false };
```
This ensures all features always render as rows, even for legacy Firestore role documents that predate the new keys (they get `false/false/false` instead of crashing).

### 4. `src/components/dashboard-nav.tsx`

| Route | Before | After |
|-------|--------|-------|
| `/users/analysis` | `permission: 'Users'` | `permission: 'UserAnalysis'` |
| `/users/security` | `permission: 'Users'` | `permission: 'SecurityCenter'` |
| `/users/engagement` | `permission: 'Users'` | `permission: 'Engagement'` |

---

## Post-Deploy Action Required

Custom roles created before this change will not have `UserAnalysis`, `SecurityCenter`, or `Engagement` keys in Firestore. They will show as unchecked in the matrix. To fix: open each custom role in `/users/roles`, check the desired boxes, and save — or click "Reset to Defaults" for system roles.
