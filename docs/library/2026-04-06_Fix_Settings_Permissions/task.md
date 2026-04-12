# Task: Fix Settings Profile Permissions Error

- [x] Update `firestore.rules` 
  - [x] Add `'city'` to `allowedFields`
  - [x] Add `'country'` to `allowedFields`
  - [x] Add `'socialLinks'` to `allowedFields`
  - [x] Add `'shippingAddresses'` to `allowedFields`
- [x] Update `src/app/(dashboard)/settings/page.tsx`
  - [x] Import `useFeatureAccess` from `@/hooks/use-permissions`
  - [x] Fetch `canEdit` for the 'Settings' feature
  - [x] Enforce UI restrictions (disable buttons/forms) based on `canEdit` status
- [x] Create Walkthrough Document
  - [x] Generate summary of changes in `walkthrough.md`
