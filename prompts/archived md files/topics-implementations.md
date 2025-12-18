
# Implementation Plan: "Topics" (Temas) Module

This document outlines a non-disruptive plan to implement a new "Topics" management module within the AgriAssist application. The core principle is to add this functionality through new files and routes only, reusing existing components where possible and avoiding any modifications to the current codebase.

---

## 1. Core Objectives

-   **CRUD Functionality:** Enable administrators to Create, Read, Update, and Delete topics.
-   **Data Structure:** A topic will include a title, category, description, status, cover image, and links to related pests and content.
-   **UI/UX:** A dedicated page at `/topics` will list all topics in a table with filters. Modals will be used for creating, viewing, and editing topics to maintain a consistent user experience.
-   **Integration:** Seamlessly integrate with existing Pests, Contents, and Media modules without altering their code.

---

## 2. New File Structure & Routing

The new module will live under the `/topics` route within the existing dashboard layout.

-   **Route Page:** `src/app/(dashboard)/topics/page.tsx`
    -   This will be the main page for the Topics module. It will render the topics table and provide the entry point for creating new topics.
-   **Components Directory:** `src/components/topics/`
    -   `topics-table.tsx`: A new component to display the list of topics, including columns for title, category, status, and actions (Edit, Delete).
    -   `add-topic-dialog.tsx`: A dialog component containing the form to create a new topic. It will be triggered from the `topics/page.tsx`.
    -   `edit-topic-dialog.tsx`: A dialog for editing an existing topic, pre-filled with the topic's data.
    -   `topic-details-drawer.tsx`: An optional side-drawer or modal to show a read-only detailed view of a topic, including its image and associated pests/content.

-   **Server Actions:** `src/app/actions/topic-actions.ts` (New File)
    -   A dedicated file for all topic-related server actions (`createTopic`, `updateTopic`, `deleteTopic`, `getTopics`). This keeps logic organized and separate from existing actions.

---

## 3. Data Model & Firestore

A new collection named `topics` will be created in Firestore.

**Schema for a `Topic` document:**

```json
{
  "id": "string",
  "title": "string",
  "category": "string", // e.g., "Agrícola", "Pecuaria"
  "description": "string",
  "status": "string", // e.g., "Draft", "Published"
  "coverImageUrl": "string | null",
  "isContent": "boolean", // Flag to indicate if it should also be a stub in the 'contents' collection
  "pestIds": ["array", "of", "string"], // References to documents in the 'pests' collection
  "contentRefs": ["array", "of", "string"], // References to documents in the 'contents' or 'library' collection
  "createdAt": "Timestamp"
}
```

This structure is self-contained and does not require altering existing schemas.

---

## 4. Integration Strategy (No Existing File Changes)

This is the most critical part of the plan. We will use composition and reuse components without modification.

-   **Navigation:**
    -   To add a link to the new module, we will create a **new** navigation component, e.g., `dashboard-nav-extended.tsx`, which imports the original `DashboardNav` and adds the "Topics" link. We would then update `src/app/(dashboard)/layout.tsx` to use this new extended component. (This is the one place a change to an existing file would be needed, but for the sake of a 100% non-disruptive plan, we can defer this and access the page by typing the URL `/topics` directly). For a true non-disruptive approach, we will access it via URL first.

-   **Pest Integration (`Plagas` Tab in Dialog):**
    -   The `add-topic-dialog.tsx` and `edit-topic-dialog.tsx` will contain a "Pests" tab.
    -   This tab will fetch all pests using a server action.
    -   It will display a searchable list of available pests. Users can select pests to associate with the topic. The selected `pestIds` will be stored in the topic document. This reuses the *logic* of the pests page without touching its *code*.

-   **Media/Image Upload:**
    -   The `add-topic-dialog.tsx` will import and use the existing `MediaUploadForm` component *or* a simplified file input.
    -   When a user uploads an image for the topic, a new server action in `topic-actions.ts` will handle the upload to a dedicated `topics/` folder in Firebase Storage and save the URL to the `coverImageUrl` field in the topic document.

-   **Content Creation ("Es Contenido" Checkbox):**
    -   When the "Es Contenido" checkbox is checked in the `add-topic-dialog.tsx`, the `createTopic` server action will perform two steps:
        1.  Create the document in the `topics` collection as usual.
        2.  Create a corresponding "stub" document in the `contents` collection, pre-populating it with data from the topic (title, description, etc.).
    -   This creates the link between the two modules without `content-form.tsx` needing to know anything about topics.

-   **Error Handling:**
    -   The `FirebaseErrorListener` is a global component and will automatically catch any permission errors that arise from the new `topic-actions.ts` file, provided the actions follow the existing pattern of error handling.

---

## 5. Optional AI Feature (Genkit)

-   **New Flow File:** `src/ai/flows/suggest-topic-details.ts`
-   **Functionality:** Create a new Genkit flow that takes a topic `title` as input.
-   **Output:** The flow will use an LLM to return a suggested `description`, `category`, and a list of potential `keywords` for finding related pests.
-   **Integration:** A "Suggest with AI" button can be added to the `add-topic-dialog.tsx` to call this flow and pre-fill the form fields, speeding up content creation. This is a self-contained enhancement.

By following this plan, we can build the entire "Topics" module in isolation, ensuring that no existing functionality is broken.
