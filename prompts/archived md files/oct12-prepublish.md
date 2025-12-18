# Pre-Publication Audit (Oct 12)

This document lists the critical bugs and inconsistencies identified during the application audit on October 12th. These issues should be prioritized to ensure all core user and content management functionalities are stable and complete.

---

### 1. **Broken Delete Functionality on Users Page**

-   **File:** `src/components/user-actions-menu.tsx`
-   **Issue:** In the "Actions" dropdown menu for each user on the `/users` page, the "Delete" option is not functional. It is a static menu item with no associated action.
-   **Suggested Fix:**
    -   Create a new server action, `deleteUserAction`, in `src/app/actions.ts` to handle the deletion of a user from both Firebase Authentication and their corresponding document in the `users` collection in Firestore.
    -   Create a new `DeleteUserDialog` component to provide a confirmation step before executing the deletion.
    -   Integrate this dialog into the `user-actions-menu.tsx` to replace the non-functional "Delete" item.

### 2. **Non-Functional Status Toggle on Topics Page**

-   **File:** `src/components/topics/topics-table.tsx`
-   **Issue:** The "enable/disable" `Switch` component next to each topic on the main `/topics` page is purely cosmetic. It does not change the topic's status between "Published" and "Draft" in the database.
-   **Suggested Fix:**
    -   Create a new server action, `updateTopicStatusAction`, in `src/app/actions/topic-actions.ts`.
    -   Convert the `topics-table.tsx` component into a client component (`'use client'`) to manage the state of the switch and handle user interactions.
    -   Wire the `onCheckedChange` event of the `Switch` component to call the new server action, passing the topic's ID and the new status.
    -   Ensure the table automatically reflects the change upon a successful update.

### 3. **Static Data in Dashboard Widgets**

-   **File:** `src/app/(dashboard)/dashboard/page.tsx`
-   **Issue:** Several widgets on the main dashboard (e.g., "Active Users," "Activities Today," "Total Contents," "Plagas Reports") display hardcoded, static numbers. They are not connected to the live data in Firestore.
-   **Suggested Fix (Enhancement):**
    -   This is more of an enhancement than a critical bug, but it's an important inconsistency.
    -   The `dashboard/page.tsx` server component should be updated to fetch real-time counts from the relevant Firestore collections (e.g., `contents`, `pests`, `topics`) instead of using static values. This would provide an accurate, at-a-glance overview of application activity.
