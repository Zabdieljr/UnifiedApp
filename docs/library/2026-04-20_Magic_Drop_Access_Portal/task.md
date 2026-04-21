# Task List: Magic Drop Access Portal

## Phase 1: Planning & Architecture
- [x] Create `plan.md` outlining the CRM portal architecture.
- [x] Define Firestore Entitlement model (User Subcollection vs. Roles).

## Phase 2: UI/UX Construction
- [x] Create `/access-ops` route in the Admin Dashboard.
- [x] Build the `CSVUploader` component with drag-and-drop.
- [x] Build the `AccessPreviewTable` component to handle visual user feedback.
- [x] Build the Document Selection dropdown.

## Phase 3: Firebase Integration
- [x] Implement `papaparse` logic to extract emails.
- [x] Implement query logic to cross-reference emails with existing Auth/Firestore users.
- [x] Implement Firebase Batch Writes for chunking (handling 500+ records).

## Phase 4: Testing & Security
- [x] Update `firestore.rules` to secure documents based on `purchases` subcollection.
- [ ] Test uploading 1 email.
- [ ] Test uploading 1,000+ emails (verify chunking logic doesn't crash).
