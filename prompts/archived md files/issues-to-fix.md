# Issues to Fix in MYKYWA Application

This document lists the critical errors, bugs, and inconsistencies identified during the application audit. These issues should be prioritized to ensure stability and correct functionality.

---

### 1. **Broken Edit Functionality on Pests Page**

-   **File:** `src/app/(dashboard)/pests/page.tsx`
-   **Issue:** The "Edit" button (`FilePenLine` icon) next to each pest in the table is not functional. It is currently a simple button with no action attached.
-   **Suggested Fix:**
    -   Create a new `EditPestDialog` component, similar to `EditUserDialog`.
    -   This dialog should be a form pre-filled with the selected pest's data.
    -   Create a new server action, `updatePestAction`, to handle the update logic in Firestore.
    -   Wire the "Edit" button to open this new dialog.

### 2. **Inconsistent Data Handling in Consultations**

-   **Files:** `src/app/(dashboard)/consultations/page.tsx`, `src/app/(dashboard)/consultations/create/page.tsx`
-   **Issue:** The `getConsultations` function fetches data from Firestore, but the creation page (`create/page.tsx`) uses a client-side form without a clear link to the same data source. Most critically, the main consultations page uses server-side rendering (`'use server'`), which is inefficient for data that changes frequently. It should use client-side data fetching for a better user experience.
-   **Suggested Fix:**
    -   Convert `src/app/(dashboard)/consultations/page.tsx` to a client component (`'use client'`).
    -   Use the `useCollection` hook to fetch consultations in real-time, similar to how the `advisors/page.tsx` now works. This will improve performance and ensure the data is always up-to-date without needing page reloads.

### 3. **Non-Functional Filters on Contents Page**

-   **File:** `src/app/(dashboard)/contents/page.tsx`
-   **Issue:** The filter section at the top of the "Contents" page (Búsqueda, Categoría, Tipo de contenido) is purely cosmetic. The `Select` components are not wired to any state, and the "Filtrar" button has no associated action.
-   **Suggested Fix:**
    -   Convert the page to a client component (`'use client'`).
    -   Use `useState` to manage the values of the filter dropdowns and the search input.
    -   Implement a filtering logic (e.g., using `useMemo`) on the client to filter the displayed content based on the selected criteria.

### 4. **API Key Dependency for Moon Phase Feature**

-   **File:** `src/app/actions.ts` (function: `getMoonPhaseAction`)
-   **Issue:** The Moon Phase feature is entirely dependent on a third-party RapidAPI key (`X_RAPIDAPI_KEY`) which may not be configured in the environment. While there is error handling, the feature will be completely broken without it.
-   **Suggested Fix:**
    -   Ensure the `.env` file includes a placeholder for `X_RAPIDAPI_KEY` with a comment explaining where to get the key.
    -   Improve the UI on the `moon-phase/page.tsx` to more gracefully handle the specific error message when the API key is missing, guiding the user on how to configure it.

### 5. **Unused Code and Potential for Cleanup**

-   **Files:** `src/lib/consultations-data.ts`, `src/lib/pests-data.ts`, `src/lib/contents-data.ts`
-   **Issue:** These files contain hardcoded data arrays (`consultations`, `pests`, `contents`) that are no longer used, as the application now correctly fetches this data from Firestore. They are marked as "fallbacks" but are effectively dead code.
-   **Suggested Fix:**
    -   Remove these unused data files to clean up the codebase and prevent future confusion. All data fetching should rely on the Firestore actions and hooks.
