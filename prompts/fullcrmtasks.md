
# Task List: Full CRM Integration

This document breaks down the CRM integration into a series of actionable tasks, based on the plan outlined in `oct17fullcrmplan.md`.

---

### Phase 1: Enhance the Data Foundation

-   [x] **Task 1.1: Update `UserProfile` Entity**
    -   [x] Modify `docs/backend.json` to add `farmName`, `farmLocation`, `mainCrops`, `assignedAdvisorId`, and `lastContactDate` to the `UserProfile` entity.

-   [x] **Task 1.2: Create `Interaction` Entity & Collection**
    -   [x] Define a new `Interaction` entity in `docs/backend.json`.
    -   [x] Add the corresponding collection path `/users/{userId}/interactions/{interactionId}` to the `firestore` structure in `docs/backend.json`.

-   [x] **Task 1.3: Create `Task` Entity & Collection**
    -   [x] Define a new `Task` entity in `docs/backend.json`.
    -   [x] Add the corresponding collection path `/advisors/{advisorId}/tasks/{taskId}` to the `firestore` structure in `docs/backend.json`.

---

### Phase 2: Build the Client Management Dashboard

-   [x] **Task 2.1: Create the CRM Dashboard Page**
    -   [x] Create the new route and page file at `/src/app/(dashboard)/crm/page.tsx`.
    -   [x] Implement a basic table component, `ClientsTable`, to list all users.
    -   [x] Add filters to the page to toggle between "My Clients" and "All Clients".

-   [x] **Task 2.2: Implement the Client Details View**
    -   [x] Create the dynamic route and page file at `/src/app/(dashboard)/crm/[userId]/page.tsx`.
    -   [x] Build the client header component showing profile and farm details.
    -   [x] Create the tabbed interface for "Interactions", "Consultations", and "Tasks".
    -   [x] Implement the "Interactions" tab to fetch and display data from the `/users/{userId}/interactions` sub-collection.

-   [x] **Task 2.3: Implement Interaction Logging**
    -   [x] Create a new component: `src/components/crm/log-interaction-dialog.tsx`.
    -   [x] Create the server action `createInteractionAction` to save interaction data.
    -   [x] Add a button on the Client Details View to open the `LogInteractionDialog`.

---

### Phase 3: Integrate with Existing Modules

-   [x] **Task 3.1: Enhance the Users Module**
    -   [x] Update the `EditUserDialog` component to include form fields for the new CRM properties (`farmName`, `farmLocation`, etc.).
    -   [x] Add a dropdown to the `EditUserDialog` to assign an advisor (`assignedAdvisorId`) to a user.

-   [x] **Task 3.2: Enhance the Consultations Module**
    -   [x] Modify the "Assign Advisor" logic in the `/consultations` page to automatically create an `Interaction` entry for the user.
    -   [x] Add a "Create Follow-up Task" button to each consultation item.

-   [x] **Task 3.3: Add "My Tasks" Widget to Main Dashboard**
    -   [x] Create a new component: `src/components/dashboard/my-tasks-widget.tsx`.
    -   [x] This component will fetch tasks for the logged-in advisor from `/advisors/{advisorId}/tasks`.
    -   [x] Add the new widget to the main dashboard page at `/src/app/(dashboard)/dashboard/page.tsx`.

    

    
