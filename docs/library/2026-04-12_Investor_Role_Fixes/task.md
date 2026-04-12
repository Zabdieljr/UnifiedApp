- [x] **Fix 1 · Seed missing Investor role in Firestore**
  - [x] Update `getRolesAction` in `role-actions.ts` to upsert system roles missing from Firestore
  - [x] Add `Investor` to hardcoded fallback SelectItem list in `edit-user-dialog.tsx`
  - [x] Add `'Investor'` to `UserData` role union type in `users-table.tsx`

- [x] **Fix 2 · Hide Upgrade / My Plan nav items for Investor role**
  - [x] Add Investor exclusion before `alwaysShow` guard in `shouldShowLink` in `dashboard-nav.tsx`

- [x] **Fix 3 · Auto-redirect Investor to `/investors` on login**
  - [x] Import `usePathname` in `layout.tsx`
  - [x] Add `useEffect` that redirects `userRole === 'Investor'` to `/investors`
