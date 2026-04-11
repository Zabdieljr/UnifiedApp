proceed# Goal

Fix the "Failed to update follow status" error encountered by users when trying to follow or unfollow other members across the application, specifically from the Members directory (`members/page.tsx`) and the Author Profile Card (`author-profile-card.tsx`).

The underlying cause of the bug is that the client-side code in these components uses `updateDoc` from the Firebase Client SDK to modify another user's document (`followers` and `followersCount`). Firestore Security Rules correctly block users from editing documents belonging to other users, leading to a permission denied error. Instead, these components must use the secure Next.js Server Actions `followUserAction` and `unfollowUserAction` (which run on the server using Firebase Admin SDK) for mutating the data, just as the individual profile page already does.

## User Review Required

Please review the proposed change of updating all client-side follow/unfollow operations to use the existing server actions `followUserAction` and `unfollowUserAction`. This correctly respects application security by delegating two-sided document updates (the follower array and followee array) to the backend.

## Proposed Changes

---

### Components: Community

#### [MODIFY] [author-profile-card.tsx](file:///c:/Users/zabga/.gemini/antigravity/scratch/UnifiedApp/src/components/community/author-profile-card.tsx)
- Import `followUserAction` and `unfollowUserAction` from `@/app/actions/user-actions`.
- Replace direct `updateDoc` calls for following/unfollowing in `handleFollow` with these Server Actions.
- Ensure the optimistic UI sequence continues to behave properly and revert on error.

---

### App: Members

#### [MODIFY] [page.tsx](file:///c:/Users/zabga/.gemini/antigravity/scratch/UnifiedApp/src/app/(dashboard)/members/page.tsx)
- Import `followUserAction` and `unfollowUserAction` from `@/app/actions/user-actions`.
- Replace direct `updateDoc` calls in `handleFollow` with the Server Actions.
- Keep the existing `setFollowingIds` optimistic state management and error rollbacks.
- Note: Keep the existing notification trigger in `handleFollow` logic.

## Open Questions

None currently. The root cause is a straightforward permissions error due to doing role/user mutations client-side. The existing `user-actions` in the repository handles this case successfully as verified by its usage in the complete Profile page.

## Verification Plan

### Manual Verification
1. Open the internal `UnifiedApp` local server and authenticate.
2. Navigate to the Members directory view (`/members`).
3. Click "Follow" on a list view of a Member; expect success, UI change, and no error toast.
4. Interact with an Author profile card (hover card) and click "Follow"/"Unfollow".
5. Verify in Firestore that `followers` & `following` arrays increment correctly for both sides using standard roles.
