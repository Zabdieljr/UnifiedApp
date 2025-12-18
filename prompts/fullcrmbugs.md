# CRM Bug Fix and Enhancement Plan

This document lists identified bugs, inconsistencies, and missing functionality from the initial CRM implementation. Each item includes a suggested fix and will be tracked in the task list below.

---

## 1. Identified Issues

1.  **"My Clients" Filter is Non-Functional:**
    -   **Location:** `/crm`
    -   **Problem:** The "My Clients" tab on the main CRM dashboard shows all clients, identical to the "All Clients" tab. It does not filter the list to show only clients assigned to the currently logged-in advisor.
    -   **Suggested Fix:** Implement client-side filtering logic on the `/crm` page to correctly display only the clients where `assignedAdvisorId` matches the current user's ID.

2.  **"Edit Client" Button is a Placeholder:**
    -   **Location:** `/crm/[userId]`
    -   **Problem:** The "Edit Client" button on the client details page is not wired to any action.
    -   **Suggested Fix:** Connect this button to the existing `EditUserDialog` component, pre-populating it with the client's data to allow for seamless editing of their CRM and profile information.

3.  **Client Details Tabs are Incomplete:**
    -   **Location:** `/crm/[userId]`
    -   **Problem:** The "Consultations" and "Tasks" tabs on the client details page show placeholder "coming soon" text and do not display any data.
    -   **Suggested Fix:** Implement components for each tab (`ClientConsultationsList`, `ClientTasksList`) that fetch and display the relevant data from Firestore based on the user's ID.

4.  **Fragile User Linking in Consultations:**
    -   **Location:** `src/app/(dashboard)/consultations/create/page.tsx` and `src/app/actions.ts`.
    -   **Problem:** New consultations are created with just a user's name (string), not their unique `userId`. This makes it impossible to reliably link a consultation back to a specific user for viewing on the CRM page. The follow-up task creation also depends on this broken link.
    -   **Suggested Fix:**
        -   Update the "Create Consultation" form to include a user selection dropdown that populates from the main user list.
        -   Save the selected user's `uid` in the `userId` field of the new consultation document.

---

## 2. Task List

-   [x] **Task 1: Fix "My Clients" Filter**
    -   [x] Add logic to `src/app/(dashboard)/crm/page.tsx` to get the current user's ID.
    -   [x] Implement a `useMemo` hook to filter the `users` prop for the "My Clients" `ClientsTable`, showing only users where `assignedAdvisorId` matches the logged-in user's ID.

-   [x] **Task 2: Implement "Edit Client" Button**
    -   [x] Import the `EditUserDialog` component into `src/app/(dashboard)/crm/[userId]/page.tsx`.
    -   [x] Wire the "Edit Client" button to open the `EditUserDialog`, passing the correct `user` object to it.

-   [x] **Task 3: Implement Client-Specific Data Tabs**
    -   [x] Create a new component `src/components/crm/client-consultations-list.tsx` to fetch and display consultations where `userId` matches the client's ID.
    -   [x] Create a new component `src/components/crm/client-tasks-list.tsx` to fetch and display tasks where `relatedUserId` matches the client's ID.
    -   [x] Replace the placeholder content in `src/app/(dashboard)/crm/[userId]/page.tsx` with these new components.

-   [x] **Task 4: Fix User Linking in Consultations**
    -   [x] Modify the `createConsultationAction` in `src/app/actions.ts` to accept a `userId`.
    -   [x] Update the `src/app/(dashboard)/consultations/create/page.tsx` form. Replace the text input for "User" with a `Select` dropdown that lists all users from the database.
    -   [x] Ensure the selected user's `uid` is saved as `userId` in the Firestore document for the consultation.

    