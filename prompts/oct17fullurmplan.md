# Plan: MYKYWA Full User Role Management (URM) - Oct 17

**Objective:** To implement a comprehensive User Role Management (URM) system that controls access to different parts of the application based on a user's assigned role. This will enhance security, improve user experience by hiding irrelevant sections, and create a clear distinction between public content and the private administrative dashboard.

---

## Phase 1: Define a Public-Facing Experience

The first step is to separate the content library from the admin-only dashboard, allowing non-authenticated users to view published content. This creates a public "front-end" for the application.

1.  **Task 1.1: Create a Public Library Route**
    -   **Action:** Create a new top-level route at `/library`. This page will be publicly accessible.
    -   **Functionality:** It will display all content and topics that have a "Published" status. It will be a read-only version of the content, accessible to anyone, including search engines.
    -   **Data Fetching:** A new server action will be created to fetch only published content, which can be used by both the new public page and eventually a mobile app.
    -   **Benefit:** Increases the application's value by making knowledge accessible without requiring a login, boosting engagement and SEO.

2.  **Task 1.2: Adapt the Existing UI**
    -   **Action:** The existing `/library` page (inside the dashboard) will be refactored or repurposed to clearly be the "preview" or management version, while the new `/library` becomes the public view. The existing UI component for displaying content can be reused.

---

## Phase 2: Refine the User Lifecycle & Registration

We need to formalize the process for new users joining the platform, ensuring administrators have control over who gains access to the dashboard.

1.  **Task 2.1: Implement a "Pending" User Workflow**
    -   **Action:** All new user registrations will default to the `pending` role.
    -   **User Experience:** A user with the `pending` role will have a restricted experience. They will be able to log in but will not see the admin dashboard sidebar. Instead, they will see a simple page informing them that their account is awaiting approval.
    -   **Benefit:** Prevents unauthorized users from accessing sensitive admin panels.

2.  **Task 2.2: Create an Admin Approval UI**
    -   **Action:** Enhance the `/users` page.
    -   **Functionality:** Add a filter or a separate tab to the users table to quickly view all users with the `pending` role. An administrator can then use the existing "Edit User" functionality to change their role from `pending` to `Farmer` (or another appropriate role), thereby granting them access.
    -   **Benefit:** Gives administrators a clear and simple workflow for managing new user sign-ups.

---

## Phase 3: Implement Role-Based Access Control (RBAC)

This is the core of the URM system, where we will restrict access to specific dashboard pages based on the logged-in user's role.

1.  **Task 3.1: Create an Access Control Hook**
    -   **Action:** Create a new React hook, for example `useRoleCheck`, that takes a user's role and a list of permitted roles for a given page.
    -   **Functionality:** This hook will be used at the top of each dashboard page. If the current user's role is not in the allowed list, it will redirect them to a "Not Authorized" page or back to the main dashboard.
    -   **Benefit:** Centralizes access control logic, making it easy to apply and manage permissions across the application.

2.  **Task 3.2: Secure Dashboard Pages**
    -   **Action:** Apply the new `useRoleCheck` hook to all relevant pages within the `(dashboard)` group.
    -   **Permissions Breakdown (Initial):**
        -   **Admin:** Access to all pages.
        -   **Advisor:** Access to `/dashboard`, `/crm`, `/consultations`, `/library`, and `/settings`.
        -   **Farmer:** Access to `/dashboard` (with limited widgets), `/library`, `/consultations` (to see their own), and `/settings`. They should **not** see `/users`, `/crm`, `/advisors`, etc.
    -   **Benefit:** Enforces the principle of least privilege, ensuring users only see the tools and data relevant to their function.

3.  **Task 3.3: Dynamically Render Sidebar Navigation**
    -   **Action:** Modify the `DashboardNav` component.
    -   **Functionality:** The navigation links in the sidebar will now render conditionally based on the user's role. For example, a `Farmer` will not see the "Users" or "CRM" links.
    -   **Benefit:** Creates a cleaner, more intuitive user interface tailored to each role, reducing clutter and confusion.
