
# Implementation Task List: Topics Module

This document breaks down the implementation of the "Topics" module into a series of actionable tasks, based on the plan outlined in `topics-implementations.md`.

---

### Phase 1: Foundational Setup

-   [x] **Task 1.1: Firestore Collection Setup**
    -   Define and document the `topics` collection structure in `docs/backend.json`.

-   [x] **Task 1.2: Server Actions Foundation**
    -   Create a new file: `src/app/actions/topic-actions.ts`.
    -   Implement the `getTopics` server action to fetch all documents from the `topics` collection.

-   [x] **Task 1.3: Main Route and Table Display**
    -   Create the main page file: `src/app/(dashboard)/topics/page.tsx`.
    -   Create the table component: `src/components/topics/topics-table.tsx`.
    -   On the main page, call the `getTopics` action and pass the data to `topics-table.tsx` to display the topics.

### Phase 2: Create & Read Functionality

-   [x] **Task 2.1: Navigation Link**
    -   Update `src/components/dashboard-nav.tsx` to add a new "Topics" link to the sidebar navigation menu.

-   [x] **Task 2.2: Create Topic Action**
    -   Implement the `createTopic` server action in `topic-actions.ts` to save a new topic document to Firestore.

-   [x] **Task 2.3: Add Topic Dialog**
    -   Create the `src/components/topics/add-topic-dialog.tsx` component.
    -   Build the form with fields for `title`, `category`, `description`, and `status`.
    -   Wire the form to call the `createTopic` server action on submission.
    -   Add a "Create Topic" button on `topics/page.tsx` to open this dialog.

### Phase 3: Update & Delete Functionality

-   [x] **Task 3.1: Update Topic Action**
    -   Implement the `updateTopic` server action in `topic-actions.ts` to modify an existing topic document.

-   [x] **Task 3.2: Edit Topic Dialog**
    -   Create the `src/components/topics/edit-topic-dialog.tsx` component.
    -   Build a form similar to the "add" dialog, pre-filled with the selected topic's data.
    -   Wire the form to call the `updateTopic` action.
    -   Add an "Edit" button to each row in `topics-table.tsx` to open this dialog.

-   [x] **Task 3.3: Delete Topic Action & Confirmation**
    -   Implement the `deleteTopic` server action in `topic-actions.ts`.
    -   Add a "Delete" button to `topics-table.tsx` that opens a confirmation dialog before calling the delete action.

### Phase 4: Integration with Other Modules

-   [x] **Task 4.1: Media Integration (Image Upload)**
    -   Add a file input to `add-topic-dialog.tsx` and `edit-topic-dialog.tsx`.
    -   Update the `createTopic` and `updateTopic` server actions to handle image uploads to a `topics/` folder in Firebase Storage, saving the URL to the `coverImageUrl` field.

-   [x-️] **Task 4.2: Pest Integration (Linking)**
    -   Add a "Pests" tab to the `add-topic-dialog.tsx` and `edit-topic-dialog.tsx`.
    -   Inside the tab, fetch all available pests and display them in a searchable list.
    -   Allow the user to select/deselect pests and save the corresponding `pestIds` to the topic document.

-   [x] **Task 4.3: Content Integration ("Es Contenido" Flag)**
    -   Add an "Es Contenido" checkbox to the topic creation/edit forms.
    -   Modify the `createTopic` action: if the checkbox is true, create a corresponding stub document in the `contents` collection.
    -   Modify the `updateTopic` action to synchronize changes with the linked content stub if necessary.

### Phase 5: Optional AI Enhancement

-   [ ] **Task 5.1: Genkit Flow for Suggestions**
    -   Create a new file: `src/ai/flows/suggest-topic-details.ts`.
    -   Implement a Genkit flow that accepts a topic `title` and returns a suggested `description` and `category`.

-   [ ] **Task 5.2: AI Button in UI**
    -   Add a "Suggest with AI" button to the `add-topic-dialog.tsx`.
    -   When clicked, call the new Genkit flow and use the response to pre-fill the form fields, speeding up content creation.
