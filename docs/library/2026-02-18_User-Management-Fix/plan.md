# User Management Fix — Plan

**Date:** 2026-02-18
**Goal:** Fix broken Delete, Enable/Disable, and Edit operations for users that exist only in Firestore (no Firebase Auth record).

## Problem
- 7 users in Firestore, only 3 in Firebase Auth
- `deleteUserAction` → calls `adminAuth.deleteUser()` first → throws for ghost users → Firestore doc never deleted
- `updateUserStatusAction` → calls `adminAuth.updateUser()` → throws for ghost users → error toast
- `updateUserAction` → same pattern

## Fix Strategy
Wrap all `adminAuth.*` calls in try-catch that handles `auth/user-not-found` gracefully, allowing Firestore operations to always proceed.

## Files Modified
- `src/app/actions.ts` — `deleteUserAction`, `updateUserStatusAction`, `updateUserAction`
- `src/app/(dashboard)/users/page.tsx` — add `hasAuthRecord` flag
- `src/components/users-table.tsx` — add `hasAuthRecord` to interface + indicator
- `src/components/delete-user-dialog.tsx` — fix premature dialog close
