# Pre-Publication Fix and Debug Plan (Oct 14)

This document outlines the high-level strategy for resolving the critical bugs identified in the `oct14-prefix.md` audit. The primary goal is to ensure all core features are fully functional and the codebase is clean.

---

## 1. Core Objectives

-   **Enable Full CRUD on Pests:** Implement the missing "Edit" functionality.
-   **Refactor Consultations Module:** Convert the page to use real-time, client-side data fetching for a modern user experience.
-   **Activate Content Filters:** Make the filters on the contents page fully interactive and functional.
-   **Code Cleanup:** Remove dead code related to old, hardcoded data arrays.

---

## 2. Strategic Approach

The fixes will be implemented on a module-by-module basis to ensure changes are isolated, targeted, and easy to test.

### **Module 1: Pests (`/pests`)**

-   **Strategy:** The "Edit" functionality will be implemented by creating a new `updatePestAction` server action and a corresponding `EditPestDialog` component. This follows the established pattern in the app, encapsulating the logic and providing a safe way to update pest data.

### **Module 2: Consultations (`/consultations`)**

-   **Strategy:** This page will be refactored to use the `useCollection` hook for real-time data fetching from Firestore. This will automatically solve the issue of the list not updating after creation and will improve UI responsiveness by loading data on the client side.

### **Module 3: Contents (`/contents`)**

-   **Strategy:** The page is already a client component, but the state is not connected. The `Input` and `Select` components will be wired up to state variables, and the client-side filtering logic will be used to dynamically update the list of displayed content.

### **Module 4: Code Cleanup**

-   **Strategy:** The three unused data files (`consultations-data.ts`, `pests-data.ts`, `contents-data.ts`) will be safely deleted from the project to reduce clutter and prevent future confusion.

---

## 3. Non-Disruptive Implementation

-   **Component-Based Fixes:** Each fix will be encapsulated within its own new components (e.g., `edit-pest-dialog.tsx`) or will refactor a single page (`/consultations`) to use standard data-fetching hooks.
-   **No Impact on Other Modules:** These fixes are surgical and targeted at specific pages (`/pests`, `/consultations`, `/contents`) and will not affect unrelated modules like Topics, Media, or Settings.