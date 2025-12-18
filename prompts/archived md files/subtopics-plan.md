
# Implementation Plan: Sub-Topics Module

This document outlines a non-disruptive plan to implement full CRUD functionality for the "Sub-Topics" page within the AgriAssist application. The goal is to build out the functionality for managing hierarchical sub-topics (e.g., "Descripción de la planta") that belong to a main topic (e.g., "Planta o cultivo").

---

## 1. Core Objectives

-   **Hierarchical CRUD:** Enable administrators to Create, Read, Update, and Delete nested sub-topics.
-   **Data Structure:** Sub-topics will be stored in a new Firestore sub-collection to maintain a clear relationship with their parent topic (e.g., `/topics/{topicId}/subtopics/{subtopicId}`). Each sub-topic will have a `name`, `level` for indentation, and potentially a `parentId` to manage nesting.
-   **UI/UX:** The existing page at `/topics/[topicId]` will be converted into a fully interactive client component. It will fetch and display sub-topics in a table, showing their hierarchy. All CRUD operations will be handled through dialogs/modals to maintain a consistent user experience.

---

## 2. New File Structure & Components

The functionality will be built upon the existing sub-topics page, adding new components as needed.

-   **Route Page:** `src/app/(dashboard)/topics/[topicId]/page.tsx`
    -   This page will be converted to a client component (`'use client'`) to manage state for fetching data, opening dialogs, and handling user interactions.
    -   It will use a new server action to fetch the list of sub-topics for the given `topicId`.

-   **Components Directory:** `src/components/subtopics/` (New Directory)
    -   `subtopics-table.tsx`: A new component to display the list of sub-topics. It will handle rendering the indentation for nested items and will include the action buttons (Edit, View, Image, Delete) for each row.
    -   `add-subtopic-dialog.tsx`: A dialog component containing a form to create a new sub-topic. This will be triggered by the "Agregar Tema" button on the sub-topics page.
    -   `edit-subtopic-dialog.tsx`: A dialog for editing an existing sub-topic's name.
    -   `delete-subtopic-dialog.tsx`: A standard confirmation dialog for deleting a sub-topic.

-   **Server Actions:** `src/app/actions/subtopic-actions.ts` (New File)
    -   A dedicated file for all sub-topic server actions (`createSubTopic`, `updateSubTopic`, `deleteSubTopic`, `getSubTopics`). This isolates the new logic from all other server actions.

---

## 3. Data Model & Firestore

A new sub-collection named `subtopics` will be added under each `topic` document.

**Path:** `/topics/{topicId}/subtopics/{subtopicId}`

**Schema for a `SubTopic` document:**

```json
{
  "id": "string",
  "name": "string",
  "level": "number", // e.g., 1 for top-level, 2 for nested
  "parentId": "string | null", // ID of the parent sub-topic, or null if it's top-level
  "order": "number", // To maintain sorting within the hierarchy
  "createdAt": "Timestamp"
}
```

This structure creates a clear, hierarchical relationship and will be added to `docs/backend.json` to keep our data model documentation up to date.

---

## 4. Integration Strategy (Non-Disruptive)

The implementation will be self-contained within the new sub-topics page and its associated components and actions.

-   **Data Flow:** The main sub-topics page will fetch its data using a new, dedicated server action. This avoids any changes to the existing `topic-actions.ts`.
-   **Component Isolation:** All new UI components for managing sub-topics will reside in the `src/components/subtopics/` directory, preventing any naming conflicts or modifications to existing topic components.
-   **Styling:** The new components will use the existing ShadCN UI library and Tailwind CSS classes, ensuring they automatically conform to the application's theme without any changes to `globals.css`.
-   **No Impact on Other Modules:** Since this functionality is isolated to a dynamic route (`/topics/[topicId]`) and its own set of components and actions, there will be no impact on any other modules like Contents, Pests, or the main Topics page.

By following this plan, we can fully implement the sub-topics management functionality without altering any of the previously completed work, ensuring a stable and predictable development process.
