# Fix Content Spelling UI

## Goal
Correct the misspelled word "Contents" to "Content" in the application UI, specifically within the Creator Studio sidebar navigation and the main module header.

## Problem Statement
The word "Contents" is currently used in the sidebar menu and the header of the corresponding page. It is grammatically incorrect in this context and needs to be singular ("Content") to improve UI correctness and terminology.

## Proposed Changes

### Navigation (`src/components/dashboard-nav.tsx`)
- Locate the item for the `/contents` route inside the `Creator Studio` group.
- Update the `label` property from `'Contents'` to `'Content'`.
- **Note:** Do not change the `permission` key or the `href`, as those are tied to backend RBAC roles and routing.

### Page Header (`src/app/(dashboard)/contents/page.tsx`)
- Locate the page header element: `<CardTitle className="text-2xl">CONTENTS</CardTitle>`.
- Change the text to `CONTENT`.

## Verification Plan
1. Check the Dashboard Sidebar under "Creator Studio" to verify the link text says "Content".
2. Click on the "Content" link and verify the page header titled "CONTENT".
3. Provide a screenshot of both changes in the walkthrough.
