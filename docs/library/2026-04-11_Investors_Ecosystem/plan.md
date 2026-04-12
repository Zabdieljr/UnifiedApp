# Goal

Create a complete ecosystem for Investors. This consists of:
1. **The Investor Dashboard**: A secure, premium frontend for investors to view their shares, capital, project status, and corporate rules.
2. **The Investor Management Hub**: A dedicated, full-scale CMS and Ledger on the Admin side to manage all investor profiles, financial data, certificates, and content.

## User Review Required

Please review and approve this finalized plan. Once approved, I am ready to drop out of planning mode and start executing the code according to our tasks! 

*(Note: Based on standard practices, I've defaulted Access Control to `admin`-only for security, and deferred automated email notifications to a later phase to keep initial deployment focused).*

## Proposed Changes: Frontend Investor Dashboard (`src/app/(dashboard)/investors/page.tsx`)

- **Role-Based Access Control:** Strict guards; accessible only to users with the `investor` role (`admin` can assign this).
- **Investment Summary:** Total number of shares owned and total investment value in COP.
- **Dynamic Share Certificate:** A highly detailed, interactive UI element mirroring the provided "TÍTULO DE ACCIÓN PARTICIPATIVA - MYKYWA SAS BIC" reference.
  - **Front:** Ornate template dynamically populated with Nominal Value, Quantity, Issue Date, consecutive number, and Investor's Name/ID.
  - **Back:** Flip animation revealing the "Derechos y Obligaciones del Accionista" terms.
- **Payment History Ledger:** Table tracking monthly share purchases and payments.
- **Project Status Tracker:** Timeline indicating the current development phase of the Web and Mobile applications.
- **Investment Rules:** Detailed corporate structural rules.

## Proposed Changes: Investor Management Hub (Admin CMS & Ledger) (`src/app/(dashboard)/admin/investors/page.tsx`)

This will be a completely new administrative section acting as the "brain" for all investor data.

- **Investor Profiles & Accounting:**
  - Search/List all active investors.
  - Add/Edit their financial data (Total Shares, Total Invested).
  - Manage their Payment History (add a new payment record, which dynamically updates their share counts).
- **Certificate Management:**
  - Update any underlying details required for the generation of the Share Certificates.
- **Project Status CMS:**
  - Form controls to update the Web Platform and Mobile App completion percentages and ETA timelines. Changes instantly broadcast to the frontend.
- **Rules & Terms CMS:**
  - A dynamic text editor to modify the Investment Rules and Terms, ensuring legal agreements are always up-to-date.
- **User Role Management Integration:**
  - Ability to seamlessly assign the `investor` role to any client from the core Users directory.

## Firestore Schema Needs
- **`investors` collection & subcollections (`payments`):** Track individual ledgers, total shares, and history.
- **`settings/investors_hub` document:** Centralize global rules, terms, and project timeline/status metrics.

## Verification Plan
1. Launch Dev Server. Admin logs in and grants `investor` role to a test user.
2. Admin uses the **Investor Management Hub** to issue shares and record payments.
3. Admin uses the Hub's CMS to update the "Web Platform" progress to 60%.
4. Admin logs in as the test user.
5. Verifies the frontend `/investors` renders the data correctly, including the dynamic "TÍTULO DE ACCIÓN PARTICIPATIVA" share certificate.
