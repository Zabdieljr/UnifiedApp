# Pre-Publication Fix & Debug Plan (Oct 12)

This document outlines the high-level strategy for fixing the critical bugs identified in the `oct12-prepublish.md` audit. The primary goal is to ensure all core CRUD functionalities are working as expected for user management and topic management.

---

## 1. Core Objectives

-   **Enable Full User CRUD:** Implement the missing "Delete" functionality on the users page to complete the user management lifecycle.
-   **Activate Topic Status Toggling:** Implement the "Published/Draft" status switch on the main topics page to allow for content moderation.
-   **Standardize Data Handling:** Ensure a consistent pattern of using client-side components for interactivity and server actions for data mutations.

---

## 2. Strategic Approach

The fixes will be implemented module by module to ensure changes are isolated and easy to test.

### **Module 1: User Management (`/users`)**

-   **Strategy:** The "Delete" functionality will be added by creating a new `deleteUserAction` in `src/app/actions.ts` and a corresponding `DeleteUserDialog` component. This encapsulates the logic and provides a safe confirmation step for a destructive action. The `UserActionsMenu` will be updated to use this new dialog.

### **Module 2: Topic Management (`/topics`)**

-   **Strategy:** The `topics-table.tsx` component will be converted to a client component (`'use client'`) to handle user interaction with the status `Switch`. A new `updateTopicStatusAction` will be created in `topic-actions.ts` to persist the status change to Firestore. This approach isolates the change to the table and its corresponding action file.

---

## 3. Non-Disruptive Implementation

-   **Component-Based Fixes:** Each fix will be encapsulated within its own new components (e.g., `delete-user-dialog.tsx`) or will involve converting a single, isolated component (`topics-table.tsx`) to a client component, which is a standard Next.js pattern.
-   **Isolated Server Actions:** All new backend logic will be added to the appropriate `actions.ts` files, keeping the data mutation logic organized.
-   **No Impact on Other Modules:** The fixes are targeted at specific pages and components (`/users`, `/topics`) and will not affect unrelated modules like Sub-Topics, Media, or Settings. The changes are designed to be surgical and will not introduce breaking changes elsewhere.

By following this plan, we can systematically address all the identified issues, leading to a more robust and functional application.
