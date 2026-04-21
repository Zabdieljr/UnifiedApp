# Magic Drop Access Portal (External Sales Sync)

## 1. Goal
Implement a dynamic CRM-style "Access Ops" dashboard for the UnifiedApp. This dashboard allows App Admins to easily drop a list of emails (buyers from an external shop) and safely grant them access to specific secure documents within the app's Library. It must gracefully handle varying volumes (from 1 to 1,000+ buyers) without overwhelming the system or the Admin.

## 2. Technical Architecture & Firestore Strategy
**Avoiding Roles:** We will **not** modify core user roles (like Admin vs. User). Roles dictate what a person can *do*. Instead, we use an **Entitlement Model**, which dictates what a person can *see*.

**The Entitlement Model:** 
We will use a subcollection inside the user's profile: `users/{uid}/purchases/{documentId}`. 
This is infinitely scalable. Whether they buy 1 document or 5,000 documents over 10 years, Firestore handles it instantly without hitting document size limits.

**Handling High Volumes (Batch Processing):** 
Firebase limits single transactions to 500 writes. If 1,000 users buy a file and the Admin uploads their emails, our front-end code will intelligently "chunk" the data into arrays of 500. It will process 500 users, take a microsecond breath, and process the next 500. It's incredibly fast and won't crash.

## 3. Proposed Changes

### Admin Dashboard
#### [NEW] `src/app/(admin)/access-ops/page.tsx`
- The executive CRM drag-and-drop dashboard.

#### [NEW] `src/components/admin/access/CSVUploader.tsx`
- Parses the dropped CSV directly in the browser using the `papaparse` library. No server needed.

#### [NEW] `src/components/admin/access/AccessPreviewTable.tsx`
- A sleek table showing the parsed emails divided into "Existing App Users" (ready to unlock instantly) and "New Emails" (users who need an invite link).

### Backend / Firebase
#### [MODIFY] `firestore.rules`
- Update rules so a user can only read a specific secure library file if `exists(/databases/$(database)/documents/users/$(request.auth.uid)/purchases/$(fileId))` is true.

#### [NEW] `src/lib/firebase/access.ts`
- Secure logic to verify which emails already have accounts in the app.
- The pagination/chunking logic for Firebase Batch Writes.

## 4. The Admin Workflow
1. Admin opens the Magic Drop portal.
2. They select the target Library Document from a clean dropdown (e.g., "April 2026 Strategy Guide").
3. They drag in their `buyers.csv` exported from their external shop.
4. The UI instantly visualizes the list without modifying the database yet.
5. Admin clicks **"Execute Airdrop"**.
6. The system chunk-writes the access keys to the users in Firestore.

## 5. Verification Plan
- **Verification 1:** Upload a test CSV of 1,200 mock emails to ensure the 500-limit chunking works flawlessly.
- **Verification 2:** Attempt to view a locked file as a standard user (should fail).
- **Verification 3:** Run the Airdrop script for that standard user, refresh, and attempt to view the file (should succeed).
