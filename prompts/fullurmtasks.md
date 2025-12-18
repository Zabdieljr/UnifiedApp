
# Task List: Full User Role Management (URM)

This document breaks down the URM implementation into a series of actionable tasks, based on the plan outlined in `oct17fullurmplan.md`.

---

### Phase 1: Define a Public-Facing Experience

-   [x] **Task 1.1: Create a Public Library Route**
    -   [x] Create a new top-level public route at `/src/app/library/page.tsx`.
    -   [x] Create a new server action `getAllTopicsWithSubtopicsAction` to fetch all published content, including topics and sub-topics marked as content.
    -   [x] The new page will use this action to display content in a read-only format.

### Phase 2: Refine the User Lifecycle & Registration

-   [x] **Task 2.1: Implement a "Pending" User Workflow**
    -   [x] Ensure new user registrations default to the `pending` role in all creation actions.
    -   [x] Create a component or page that is shown to logged-in users with the `pending` role, informing them that their account is awaiting approval.
    -   [x] Modify the main dashboard layout to conditionally hide the navigation and show the "pending" page.

### Phase 3: Implement Role-Based Access Control (RBAC)

-   [x] **Task 3.1: Create an Access Control Hook**
    -   [x] Create a new React hook `useRoleCheck` that takes a list of permitted roles for a page.
    -   [x] If the current user's role is not in the allowed list, the hook should handle redirection to an "unauthorized" page or the main dashboard.

-   [x] **Task 3.2: Secure Dashboard Pages**
    -   [x] Apply the `useRoleCheck` hook to all relevant pages inside the `(dashboard)` route group to restrict access based on the defined roles (Admin, Advisor, Farmer).

-   [x] **Task 3.3: Dynamically Render Sidebar Navigation**
    -   [x] Modify the `DashboardNav` component to conditionally render navigation links based on the current user's role.
    -   [x] For example, a `Farmer` role should not see links for `/users`, `/crm`, or `/advisors`.
