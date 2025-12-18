# Actionable Task List for Oct 14 Fixes

This document breaks down the implementation of the pre-publication fixes into a series of concrete tasks, based on the plan outlined in `oct14-prepublish-plan.md`.

---

### Phase 1: Fix Pests Module

-   [ ] **Task 1.1: Implement Update Pest Action**
    -   Create an `updatePestAction` in `src/app/actions.ts` to handle updating a pest document in Firestore.

-   [ ] **Task 1.2: Create Edit Pest Dialog**
    -   Create a new component: `src/components/edit-pest-dialog.tsx`.
    -   The dialog will contain a form, pre-filled with the selected pest's data, to allow for editing.

-   [ ] **Task 1.3: Integrate into Pests Table**
    -   Update `src/app/(dashboard)/pests/page.tsx` to use the new `EditPestDialog`, connecting it to the "Edit" button in each row.

### Phase 2: Refactor Consultations Module

-   [ ] **Task 2.1: Convert to Real-time Data**
    -   Modify `src/app/(dashboard)/consultations/page.tsx` to use the `useCollection` hook for fetching data in real-time.
    -   This involves removing the old `getConsultations` function and ensuring the page updates automatically.

### Phase 3: Fix Contents Module

-   [ ] **Task 3.1: Activate Filters**
    -   Modify `src/app/(dashboard)/contents/page.tsx`.
    -   Connect the `onChange` and `onValueChange` event handlers of the `Input` and `Select` filter components to their respective `useState` setters (`setSearchQuery`, `setCategoryFilter`, `setTypeFilter`).

### Phase 4: Code Cleanup

-   [ ] **Task 4.1: Remove Unused Data Files**
    -   Delete the file `src/lib/consultations-data.ts`.
    -   Delete the file `src/lib/pests-data.ts`.
    -   Delete the file `src/lib/contents-data.ts`.