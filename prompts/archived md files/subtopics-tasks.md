
# Implementation Task List: Sub-Topics Module

This document breaks down the implementation of the "Sub-Topics" module into a series of actionable tasks, based on the plan outlined in `subtopics-plan.md`.

---

### Phase 1: Foundational Setup

-   [x] **Task 1.1: Firestore Collection & Data Model**
    -   Update `docs/backend.json` to define the new sub-collection `topics/{topicId}/subtopics` with the `SubTopic` entity schema.

-   [x] **Task 1.2: Server Actions Foundation**
    -   Create a new file: `src/app/actions/subtopic-actions.ts`.
    -   Implement the `getSubTopics` server action to fetch all documents from a specific `subtopics` sub-collection based on the parent `topicId`.

-   [x] **Task 1.3: Convert Page and Display Data**
    -   Convert `src/app/(dashboard)/topics/[topicId]/page.tsx` to a client component (`'use client'`).
    -   Create the table component: `src/components/subtopics/subtopics-table.tsx`.
    -   Update the page to call the `getSubTopics` action and pass the data to `subtopics-table.tsx` to display the sub-topics. For now, the table will just list the names.

### Phase 2: Create & Read Functionality

-   [x] **Task 2.1: Create Sub-Topic Action**
    -   Implement the `createSubTopic` server action in `subtopic-actions.ts` to save a new sub-topic document to Firestore, including handling `parentId` and `level` for hierarchy.

-   [x] **Task 2.2: Add Sub-Topic Dialog**
    -   Create the `src/components/subtopics/add-subtopic-dialog.tsx` component.
    -   Build the form with fields for `name` and a hidden field for `parentId` to allow for creating nested sub-topics.
    -   Wire the form to call the `createSubTopic` server action.
    -   Integrate this dialog into `src/app/(dashboard)/topics/[topicId]/page.tsx`, triggered by the "Agregar Tema" button.

### Phase 3: Update & Delete Functionality

-   [x] **Task 3.1: Update & Delete Actions**
    -   Implement the `updateSubTopic` server action in `subtopic-actions.ts` to modify a sub-topic's name.
    -   Implement the `deleteSubTopic` server action in `subtopic-actions.ts`.

-   [x] **Task 3.2: Edit Sub-Topic Dialog**
    -   Create the `src/components/subtopics/edit-subtopic-dialog.tsx` component.
    -   Build a simple form to edit the sub-topic's name.
    -   Add an "Edit" button (`FilePenLine` icon) to each row in `subtopics-table.tsx` to open this dialog.

-   [x] **Task 3.3: Delete Sub-Topic Confirmation**
    -   Create the `src/components/subtopics/delete-subtopic-dialog.tsx` component.
    -   This component will be a confirmation modal.
    -   Add a "Delete" button (`Trash2` icon) to `subtopics-table.tsx` that opens this dialog before calling the delete action.

### Phase 4: Final Polish

-   [x] **Task 4.1: Implement Hierarchical View**
    -   Update `subtopics-table.tsx` to render the indentation based on the `level` property of each sub-topic, creating the visual hierarchy shown in the design.

-   [x] **Task 4.2: Placeholder Actions**
    -   Ensure the "View" (`Eye`) and "Image" (`ImageIcon`) buttons are present on each row in the `subtopics-table.tsx` as placeholders for future functionality.
