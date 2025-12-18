# Pre-Publication Task List (Oct 12, v2)

This document breaks down the implementation of the pre-publication fixes into a series of actionable tasks, based on the plan outlined in `12v2-prepublish-plan.md`.

---

### Phase 1: Fix Pests Module

-   [ ] **Task 1.1: Implement Update Pest Action**
    -   Create an `updatePestAction` in `src/app/actions.ts`.

-   [ ] **Task 1.2: Create Edit Pest Dialog**
    -   Create a new component: `src/components/edit-pest-dialog.tsx`.
    -   This dialog will show a form pre-filled with the pest's data to allow for editing.

-   [ ] **Task 1.3: Integrate into Pests Table**
    -   Update `src/app/(dashboard)/pests/page.tsx` to use the new `EditPestDialog`, connecting it to the "Edit" button.

### Phase 2: Refactor Consultations Module

-   [ ] **Task 2.1: Convert to Client Component & Use Real-time Data**
    -   Modify `src/app/(dashboard)/consultations/page.tsx` by adding the `'use client'` directive.
    -   Remove the server-side `getConsultations` function and replace it with the `useCollection` hook to fetch data in real-time.

### Phase 3: Fix Contents Module

-   [ ] **Task 3.1: Convert to Client Component & Activate Filters**
    -   Modify `src/app/(dashboard)/contents/page.tsx` by adding the `'use client'` directive.
    -   Connect the `useState` variables for filters to the `Input` and `Select` components.
    -   Ensure the `useMemo` filtering logic correctly updates the displayed content.

### Phase 4: Code Cleanup

-   [ ] **Task 4.1: Remove Unused Data Files**
    -   Delete the file `src/lib/consultations-data.ts`.
    -   Delete the file `src/lib/pests-data.ts`.
    -   Delete the file `src/lib/contents-data.ts`.

---
