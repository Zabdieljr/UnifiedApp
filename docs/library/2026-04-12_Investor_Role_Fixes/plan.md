# Plan: Investor Role Fixes — 2026-04-12

## Problem Summary

Four issues identified from live screenshots after the Investors Hub v2 launch:

1. **"Investor" missing from role dropdown** — EditUserDialog loads roles from Firestore. The Investor role was added to `DEFAULT_ROLES` after the `roles` collection was first seeded, so it doesn't exist in Firestore. The hardcoded fallback also omits it.
2. **"Upgrade" and "My Plan" visible to Investors** — Both nav items carry `alwaysShow: true` which bypasses all permission checks. Investors see irrelevant billing nav.
3. **No auto-redirect on login** — `layout.tsx` only redirects unauthenticated users to `/`. Investor users land on `/dashboard` which may be empty or show denied content.
4. **Investors get "Access Denied" on `/investors`** — Root cause is Fix 1: because the admin couldn't assign the "Investor" role, the user still has "Regular" which has `InvestorsHub: noAccess`.

---

## Fix 1 · Ensure Investor Role Exists in Firestore (`role-actions.ts`)

`getRolesAction()` seeds default roles only when the collection is **empty**. Once the collection has any documents, newly added DEFAULT_ROLES system roles are silently skipped.

**Approach:** After fetching from Firestore, upsert any `DEFAULT_ROLES` that have `isSystem: true` but are absent from the Firestore result. This is an additive, non-destructive merge.

```
getRolesAction() → fetch all docs → compare to DEFAULT_ROLES system roles
  → batch.set (merge:true) any missing system roles → return merged list
```

Also add "Investor" to the **hardcoded fallback** list in `edit-user-dialog.tsx` (used when Firestore returns empty).

---

## Fix 2 · Hide "Upgrade" and "My Plan" for Investor role (`dashboard-nav.tsx`)

`shouldShowLink` checks `link.alwaysShow` first, short-circuiting all permission logic.

**Approach:** Before the `alwaysShow` guard, add an Investor exclusion for those two hrefs:

```ts
if (userRole === 'Investor' && (link.href === '/pricing' || link.href === '/subscription')) {
  return false;
}
if (link.alwaysShow) return true;
```

No permission-table changes needed. The `userRole` prop is already passed to `DashboardNav`.

---

## Fix 3 · Auto-redirect Investor to `/investors` (`layout.tsx`)

Add a `useEffect` inside `DashboardMain` that fires when `userRole` resolves:

```ts
useEffect(() => {
  if (!isRoleLoading && userRole === 'Investor' && pathname !== '/investors') {
    router.replace('/investors');
  }
}, [isRoleLoading, userRole, pathname, router]);
```

Requires importing `usePathname` from `next/navigation`. The redirect only fires once `isRoleLoading` settles, preventing a flash.

---

## Fix 4 · UserData type + users-table fallback

`UserData` in `users-table.tsx` has a union type for `role` that omits `'Investor'`. This could cause TypeScript errors after role assignment. Add `'Investor'` to the union.

---

## File Changelist

| File | Change |
|------|--------|
| `src/app/actions/role-actions.ts` | Upsert missing system roles after Firestore fetch |
| `src/components/edit-user-dialog.tsx` | Add Investor to hardcoded fallback SelectItem list |
| `src/components/dashboard-nav.tsx` | Exclude Upgrade/My Plan for Investor role in shouldShowLink |
| `src/app/(dashboard)/layout.tsx` | Add useEffect to redirect Investor → /investors |
| `src/components/users-table.tsx` | Add 'Investor' to UserData role union type |
