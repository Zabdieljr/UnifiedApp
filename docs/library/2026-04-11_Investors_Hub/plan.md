# Goal

Implement the second requested component: the **Investors Hub**.
This is a secure, private corporate dashboard designed exclusively for project investors (stakeholders who are purchasing shares monthly). It will provide transparency into their investments, project development status, and terms of their shares.

## User Review Required

Please review the proposed architecture and UI/UX approach below before implementation begins.

## Proposed Changes

### 1. Role-Based Access Control (RBAC) Integration
- Create or utilize an `investor` role in the existing Firestore RBAC system.
- Implement strong route guards so that the `/investors` route is strictly accessible only to authenticated users with the `investor` role.
- Ensure the navigation link to the Investors Hub is conditionally rendered (hidden from regular users).

### 2. Investors Dashboard (`src/app/(dashboard)/investors/page.tsx`)
- **Investment Summary:** Display the total number of shares owned and the total investment value in Colombian Pesos (COP).
- **Share Certificate (Custom Interactive Component):** A highly detailed UI element mimicking the provided "TÍTULO DE ACCIÓN PARTICIPATIVA - MYKYWA SAS BIC" design.
    - **Front:** Will dynamically populate Nominal Value (e.g., $2.500.000 COP), Quantity, Issue Date, consecutive number, and the Investor's Name/NIT.
    - **Back:** Will feature a flip animation to show the "Derechos y Obligaciones del Accionista" terms on the reverse side.
- **Payment History:** A ledger/table component tracking their monthly share purchases and payments.
- **Project Status Tracker:** A timeline or progress dashboard showing the real-time development phases of the front-end and the mobile applications (so investors see what "you and me" are building).
- **Investment Rules & Terms:** A section detailing the corporate rules and agreements regarding their shares.

## Open Questions
1. **Data Source:** Do we have an existing Firestore collection for tracking "Payments" and "Shares" per user, or should I design the schema for this new data?

## Verification Plan
1. Launch the Next.js dev server.
2. Log in with a standard user account and ensure `/investors` is inaccessible (404 or redirect).
3. Update the user role to `investor`.
4. Navigate to `/investors` and verify access to the dashboard.
5. Verify the visual fidelity of the Share Certificate and ensure COP currency formatting is correct.
