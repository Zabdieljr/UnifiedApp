
# Issues to Fix in MYKYWA Application (v2)

This document lists the critical errors, bugs, and inconsistencies identified during the second application audit. These issues should be prioritized to ensure stability and correct functionality.

---

### 1. **Broken Edit Functionality on Pests Page**

-   **File:** `src/app/(dashboard)/pests/page.tsx`
-   **Issue:** The "Edit" button (`FilePenLine` icon) next to each pest in the table is not functional. It is currently a simple button with no action attached.
-   **Suggested Fix:**
    -   Create a new server action, `updatePestAction`, in `src/app/actions.ts` to handle the update logic in Firestore.
    -   Create a new `EditPestDialog` component, similar to `EditUserDialog`.
    -   This dialog should be a form pre-filled with the selected pest's data.
    -   Wire the "Edit" button to open this new dialog and handle the update.

### 2. **Inconsistent Data Handling in Consultations**

-   **Files:** `src/app/(dashboard)/consultations/page.tsx`, `src/app/(dashboard)/consultations/create/page.tsx`
-   **Issue:** The main consultations page uses client-side state but does not fetch data in real-time. After creating a new consultation, the list on the main page does not update automatically, requiring a manual page refresh. This provides a poor user experience.
-   **Suggested Fix:**
    -   Refactor `src/app/(dashboard)/consultations/page.tsx` to use the `useCollection` hook for real-time data fetching from Firestore, similar to how the `advisors/page.tsx` now works. This will ensure the data is always up-to-date without needing page reloads.

### 3. **Non-Functional Filters on Contents Page**

-   **File:** `src/app/(dashboard)/contents/page.tsx`
-   **Issue:** The filter section at the top of the "Contents" page (Búsqueda, Categoría, Tipo de contenido) is purely cosmetic. The `Select` components and the `Input` are not wired to any state, and the list does not update when their values change.
-   **Suggested Fix:**
    -   The page is already a client component (`'use client'`).
    -   The state variables (`searchQuery`, `categoryFilter`, `typeFilter`) are already defined.
    -   The final step is to correctly connect the `onChange` or `onValueChange` handlers of the `Input` and `Select` components to their respective state setters (`setSearchQuery`, etc.).

### 4. **Unused Code and Potential for Cleanup**

-   **Files:** `src/lib/consultations-data.ts`, `src/lib/pests-data.ts`, `src/lib/contents-data.ts`
-   **Issue:** These files contain hardcoded data arrays (`consultations`, `pests`, `contents`) that are no longer used, as the application now correctly fetches this data from Firestore. They are effectively dead code.
-   **Suggested Fix:**
    -   Delete these three unused data files to clean up the codebase and prevent future confusion.
