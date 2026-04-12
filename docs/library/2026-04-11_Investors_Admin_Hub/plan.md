# Goal

Build the comprehensive **Admin Backend** for the Investors Hub. The goal is to allow administrators with "Full Access" or appropriate privileges to dynamically manage all the data injected into the Investors Hub front-end. This involves accounting operations (ledger/payments), content management (terms, rules, project status), and access control (assigning investor roles).

## User Review Required

Please review the proposed architecture and UI/UX approach below before implementation begins.

## Proposed Changes

### 1. Admin Investors Panel (`src/app/(dashboard)/admin/investors/page.tsx`)
Create a dedicated Admin interface specifically for managing the Investors Hub, potentially segmented into the following Tabs:

- **Accounting & Ledger:**
  - Search and select from a list of users with the `investor` role.
  - Form to record new payments (Date, Description, Shares Bought, Amount COP, Status).
  - Automatically calculate and update the total "Shares Owned" and "Total Invested" for that user.
  
- **Project Status Management:**
  - Forms to edit the current progress of the "Web Platform" and "Mobile App" stages.
  - Ability to update milestone statuses (e.g., change from "ETA May 2026" to "Completed").
  - Changes here will immediately reflect on the investors' front-end dashboards.

- **Investment Rules & Terms CMS:**
  - A text editor or dynamic form allowing the Admin to edit the contents of the Corporate Agreement.
  - Ensure any changes to terms are broadcasted dynamically.

### 2. User Role Assignment
- Integrate "Investor" toggles into the existing User Manager (`src/app/(dashboard)/users/page.tsx` or `roles`).
- Allow the Admin to simply select a client/user from the directory and securely flag their account role as `investor`, immediately granting them access to the Investors Hub.

### 3. Firestore Schema Additions
- **`investors` collection & subcollections:** Track individual ledgers, total shares, and payment history.
- **`settings/investors_hub` document:** Store the global rules, terms, and current project status data.

## Open Questions
1. **Notifications:** When you enter a new monthly payment into the accounting ledger, should the system automatically trigger an email or push notification to the investor that their payment was received?
2. **Access Control:** Should any secondary admin roles (like 'Financial Admin') be able to edit this, or ONLY users with the top level `admin` (Full Access) role?

## Verification Plan
1. Launch the Next.js dev server.
2. Log in as a Full Access Admin and navigate to `/admin/investors` (or similar configured route).
3. Update specific Project Status metrics and verify they change on the frontend Investors Hub.
4. Go to the Users directory, select a user, and grant them the `investor` role. Log in as that user to verify access.
5. Create a payment record in the Admin accounting ledger and ensure the front-end dynamically scales down to the user.
