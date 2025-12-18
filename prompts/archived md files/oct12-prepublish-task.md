
# Pre-Publication Task List (Oct 12)

This document breaks down the implementation of the pre-publication fixes into a series of actionable tasks, based on the plan outlined in `oct12-prepublish-plan.md`.

---

### Phase 1: Fix User Management Module

-   [x] **Task 1.1: Implement Delete User Action**
    -   Create a `deleteUserAction` in `src/app/actions.ts` to handle the deletion of a user from both Firebase Authentication and Firestore.

-   [x] **Task 1.2: Create Delete Confirmation Dialog**
    -   Create a new component: `src/components/delete-user-dialog.tsx`.
    -   This component will show a confirmation modal before proceeding with the user deletion.

-   [x] **Task 1.3: Integrate into Users Table**
    -   Update `src/components/user-actions-menu.tsx` to replace the non-functional "Delete" menu item with the new `DeleteUserDialog`.
    -   Ensure the user list automatically updates after a successful deletion.

### Phase 2: Fix Topic Management Module

-   [x] **Task 2.1: Implement Update Status Action**
    -   Create an `updateTopicStatusAction` in `src/app/actions/topic-actions.ts` to handle updating the `status` field of a topic document in Firestore.

-   [x] **Task 2.2: Convert Topics Table to Client Component**
    -   Modify `src/components/topics/topics-table.tsx` by adding the `'use client'` directive at the top.

-   [x] **Task 2.3: Wire Up the Status Switch**
    -   In `topics-table.tsx`, add an `onCheckedChange` handler to the `Switch` component.
    -   This handler will call the new `updateTopicStatusAction`, passing the topic ID and the new status (`Published` or `Draft`).
    -   Use `useState` to manage the optimistic state of the switch while the server action is in progress.
    -   Ensure the UI provides feedback on success or failure.

---
