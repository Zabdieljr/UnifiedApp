# Pre-Publication Fix & Debug Plan (Oct 12, v2)

This document outlines the high-level strategy for fixing the critical bugs identified in the `oct12v2-prepublish.md` audit. The primary goal is to ensure all core CRUD functionalities are working as expected.

---

## 1. Core Objectives

-   **Enable Full CRUD on Pests:** Implement the missing "Edit" functionality on the pests page.
-   **Refactor Consultations Module:** Convert the consultations page to use real-time, client-side data fetching for better performance and consistency.
-   **Activate Content Filters:** Make the filters on the contents page fully interactive.
-   **Code Cleanup:** Remove dead code related to old, hardcoded data arrays.

---

## 2. Strategic Approach

The fixes will be implemented module by module to ensure changes are isolated and easy to test.

### **Module 1: Pests (`/pests`)**

-   **Strategy:** The "Edit" functionality will be added by creating a new `updatePestAction` and a corresponding `EditPestDialog`. This encapsulates the logic and provides a safe way to update pest data.

### **Module 2: Consultations (`/consultations`)**

-   **Strategy:** This page will be refactored from a server component to a client component (`'use client'`). The `useCollection` hook will be used to fetch data in real-time, which will automatically solve the issue of the list not updating after creation and improve UI responsiveness.

### **Module 3: Contents (`/contents`)**

-   **Strategy:** The page will be converted to a client component to handle state for the filters. The filter inputs will be connected to state variables (`useState`) and the displayed list will be updated dynamically using `useMemo`.

### **Module 4: Code Cleanup**

-   **Strategy:** The three unused data files (`consultations-data.ts`, `pests-data.ts`, `contents-data.ts`) will be removed from the project to reduce clutter and prevent confusion.

---

## 3. Non-Disruptive Implementation

-   **Component-Based Fixes:** Each fix will be encapsulated within its own new components (e.g., `edit-pest-dialog.tsx`) or will involve converting a single page to a client component, which is a standard Next.js pattern.
-   **Isolated Server Actions:** All new backend logic will be added to the appropriate `actions.ts` files, keeping data mutation logic organized.
-   **No Impact on Other Modules:** The fixes are targeted at specific pages (`/pests`, `/consultations`, `/contents`) and will not affect unrelated modules like Topics, Media, or Settings. The changes are designed to be surgical and will not introduce breaking changes elsewhere.

By following this plan, we can systematically address all the identified issues, leading to a more robust and functional application.
