- [x] **Frontend: Setup Page & Access**
  - [x] Implement `src/app/(dashboard)/investors/page.tsx` with role guard (accessible only to `investor` role).

- [x] **Frontend: Core Components**
  - [x] Build Investment Summary component (Shares owned & Total investment in COP).
  - [x] Build interactive dynamic Share Certificate component (Front template & Back flip animation with terms).
  - [x] Build Payment History Ledger table to track purchases and payments.
  - [x] Build Project Status Tracker timeline for Web & Mobile app phases.
  - [x] Implement Investment Rules display section for corporate rules.

- [x] **Admin CMS: Setup & Page**
  - [x] Create `src/app/(dashboard)/admin/investors/page.tsx` for Investor Management Hub.

- [x] **Admin CMS: Core Management Tools**
  - [x] Implement Investor Profiles & Accounting (Search/List investors, Edit financial data, Manage Payment History).
  - [x] Implement Certificate Management (Update underlying details for dynamic certificates).
  - [x] Implement Project Status CMS (Update Web Platform & Mobile App timelines/percentages).
  - [x] Implement Rules & Terms CMS (Dynamic text editor for Investment terms).
  - [x] Integrate User Role Management (Ability to assign `investor` role to users).

- [x] **Firestore Configuration**
  - [x] Setup/Document `investorProfiles` collection (payments stored as array on profile doc).
  - [x] Setup/Document `settings/investors_hub` document strategy for global rules and timeline.

- [ ] **Verification**
  - [ ] Assign `investor` role to a test user via Admin.
  - [ ] Issue shares & record payments, update CMS project progress.
  - [ ] Login as test user and verify frontend `/investors` renders data and Share Certificate accurately.
