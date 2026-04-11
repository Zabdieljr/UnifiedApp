# Walkthrough: Follow Members Fix

## Problem

Users received a "Failed to update follow status" error when clicking Follow/Unfollow from:
- The Members directory (`/members`)
- The Author Profile hover card (`AuthorProfileCard`)

## Root Cause

Both components were calling `updateDoc` from the Firebase **Client SDK** to write to another user's Firestore document (their `followers` array and `followersCount`). Firestore Security Rules correctly block this — users are only allowed to update their own document's allowlisted fields.

## Solution

Replaced the direct `updateDoc` calls in both `handleFollow` handlers with the existing Next.js Server Actions `followUserAction` and `unfollowUserAction` from `@/app/actions/user-actions`. These run on the server using the Firebase **Admin SDK**, which bypasses security rules and atomically updates both sides of the relationship in a single Firestore batch.

### Server Action Signature

```ts
followUserAction(currentUserId: string, targetUserId: string): Promise<{ error?: string }>
unfollowUserAction(currentUserId: string, targetUserId: string): Promise<{ error?: string }>
```

## Files Changed

### `src/components/community/author-profile-card.tsx`
- Removed `useFirestore` and `firebase/firestore` imports (`doc`, `updateDoc`, `arrayUnion`, `arrayRemove`, `increment`)
- Added `followUserAction` / `unfollowUserAction` import
- `handleFollow` now calls the server actions; checks `result?.error` and throws on failure
- Optimistic UI (`useOptimistic` + `startTransition`) and error rollback preserved

### `src/app/(dashboard)/members/page.tsx`
- Removed `useFirestore` and the `firebase/firestore` imports
- Added `followUserAction` / `unfollowUserAction` import
- `handleFollow` now calls the server actions; notification trigger preserved
- Optimistic `setFollowingIds` state and error rollback preserved

## Verification

1. Navigate to `/members`, click Follow on a member card → success toast, no error
2. Hover over an author name in any community post → click Follow in the hover card → success toast
3. Confirm in Firestore that `followers`/`following` arrays and counts update for both users
