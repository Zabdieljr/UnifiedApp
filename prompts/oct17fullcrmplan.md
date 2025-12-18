# Plan: MYKYWA Full CRM Integration (Oct 17)

**Objective:** To build a fully functional Customer Relationship Management (CRM) system within the MYKYWA application. This will empower agricultural advisors to manage their client relationships, track interactions, and handle consultations more effectively.

**Core Principle:** This plan is designed to be implemented in phases, building upon the existing User, Advisor, and Consultation modules. This ensures stability at each step and avoids a large, disruptive "big bang" integration. Each phase is a self-contained, testable unit of functionality.

---

## Phase 1: Enhance the Data Foundation

Before building any UI, we must enhance our data models in Firestore to support CRM features. This involves tracking more detailed information about clients and their interactions.

1.  **Task 1.1: Update the User Profile Entity**
    -   **Action:** Modify `docs/backend.json` to add new CRM-specific fields to the `UserProfile` entity.
    -   **New Fields:**
        -   `farmName`: The name of the user's farm.
        -   `farmLocation`: City/Region of the farm.
        -   `mainCrops`: An array of strings listing primary crops.
        -   `assignedAdvisorId`: The ID of the advisor assigned to this user.
        -   `lastContactDate`: A timestamp of the last recorded interaction.
    -   **Benefit:** This turns a simple user list into a rich client database.

2.  **Task 1.2: Create the `Interaction` Entity**
    -   **Action:** Define a new `Interaction` entity in `docs/backend.json`. This will be stored in a sub-collection under each user: `/users/{userId}/interactions/{interactionId}`.
    -   **Schema:**
        -   `type`: (e.g., 'Consultation', 'Call', 'Meeting', 'Note').
        -   `date`: Timestamp of the interaction.
        -   `summary`: A text field summarizing the interaction.
        -   `relatedConsultationId`: (Optional) Links the interaction to a specific entry in the `/consultations` collection.
    -   **Benefit:** Creates a historical log of all touchpoints with a client, providing valuable context for advisors.

3.  **Task 1.3: Create the `Task` Entity**
    -   **Action:** Define a new `Task` entity in `docs/backend.json`. This will be stored in a sub-collection under each advisor: `/advisors/{advisorId}/tasks/{taskId}`.
    -   **Schema:**
        -   `title`: A brief description of the task.
        -   `dueDate`: Timestamp for when the task should be completed.
        -   `isCompleted`: A boolean flag.
        -   `relatedUserId`: The ID of the client this task pertains to.
    -   **Benefit:** Provides advisors with a simple to-do list to manage follow-ups and responsibilities.

---

## Phase 2: Build the Client Management Dashboard

This phase focuses on creating a dedicated UI for advisors to view and manage their assigned clients.

1.  **Task 2.1: Create the CRM Dashboard Page**
    -   **Action:** Create a new route and page at `/crm`. This will be the central hub for the CRM.
    -   **Components:**
        -   A table listing all users (clients).
        -   Filters to show "My Clients" (where `assignedAdvisorId` matches the current advisor) vs. "All Clients."
        -   The table will display the new fields from the `UserProfile` entity (Farm Name, Location, etc.).
    -   **Benefit:** Gives advisors a single place to see all relevant client information at a glance.

2.  **Task 2.2: Implement the Client Details View**
    -   **Action:** Create a dynamic route at `/crm/[userId]`. This page will display a complete 360-degree view of a single client.
    -   **Components:**
        -   A header section showing the client's profile and farm details.
        -   A tabbed interface:
            -   **Tab 1: Interactions:** A real-time list of all interactions from the `/users/{userId}/interactions` sub-collection.
            -   **Tab 2: Consultations:** A list of all historical consultations submitted by this user.
            -   **Tab 3: Tasks:** A list of tasks related to this user.
    -   **Benefit:** Provides deep, contextual information about a client before an interaction.

3.  **Task 2.3: Implement Interaction Logging**
    -   **Action:** Create a new `LogInteractionDialog` component.
    -   **Functionality:** This dialog will be accessible from the Client Details View. It will contain a form for an advisor to quickly log a new interaction (e.g., a phone call or a simple note).
    -   **Backend:** A new `createInteractionAction` server action will save the data to `/users/{userId}/interactions`.
    -   **Benefit:** Makes it easy for advisors to keep the client history up-to-date.

---

## Phase 3: Integrate with Existing Modules

This final phase connects the new CRM features with the existing parts of the application to create a seamless workflow.

1.  **Task 3.1: Enhance the `Users` Page**
    -   **Action:** Update the main `/users` page and the `EditUserDialog`.
    -   **Changes:**
        -   Add the new CRM fields (Farm Name, Location, etc.) to the user editing form.
        -   Add a dropdown to assign an advisor (`assignedAdvisorId`) to a user.
    -   **Benefit:** Allows administrators to manage client data from the central user directory.

2.  **Task 3.2: Enhance the `Consultations` Page**
    -   **Action:** Modify the `/consultations` page.
    -   **Changes:**
        -   When an advisor is assigned to a consultation, automatically create a corresponding `Interaction` entry for that user.
        -   Add a "Create Follow-up Task" button to each consultation, which opens a pre-filled dialog to create a task for the assigned advisor.
    -   **Benefit:** Streamlines the workflow from a user query to an actionable task for an advisor.

3.  **Task 3.3: Add "My Tasks" to the Main Dashboard**
    -   **Action:** Add a new widget to the main `/dashboard` page.
    -   **Functionality:** The widget will display a summary of the currently logged-in advisor's upcoming and overdue tasks, with links to the relevant client pages.
    -   **Benefit:** Makes advisor responsibilities visible right from the main landing page, improving productivity.

---

This phased plan ensures we build a robust CRM feature set systematically, with clear, testable goals at each stage. It prioritizes data integrity first, followed by UI implementation and finally, full integration.