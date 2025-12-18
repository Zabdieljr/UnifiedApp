# Critical Issues Audit (Oct 14)

This document lists the highest-priority bugs and functional gaps that need to be addressed to stabilize the core features of the MYKYWA application.

---

### 1. **Broken "Edit" Functionality on Pests Page**

-   **Location:** `/pests`
-   **Problem:** The "Edit" button for each pest in the table is non-functional. It does not open a dialog or allow for data modification.
-   **Impact:** This breaks the core CRUD (Create, Read, Update, Delete) functionality for the Pests module.

### 2. **Inefficient & Stale Data on Consultations Page**

-   **Location:** `/consultations`
-   **Problem:** The page uses an outdated data fetching method. When a new consultation is created, the list on the main page does not update automatically, requiring a manual refresh.
-   **Impact:** Provides a poor and confusing user experience, making it seem like data is not being saved.

### 3. **Non-Functional Filters on Contents Page**

-   **Location:** `/contents`
-   **Problem:** The search input and the category/type dropdown filters at the top of the page are not connected to any logic. They are cosmetic and do not affect the displayed list of content.
-   **Impact:** Users cannot filter or search for specific content, severely limiting the usability of the page.

### 4. **Unused & Obsolete Data Files**

-   **Location:** `src/lib/`
-   **Problem:** The files `consultations-data.ts`, `pests-data.ts`, and `contents-data.ts` contain hardcoded data that is no longer used. The application now fetches all data from Firestore.
-   **Impact:** These files represent dead code, adding unnecessary clutter and potential confusion for future development.