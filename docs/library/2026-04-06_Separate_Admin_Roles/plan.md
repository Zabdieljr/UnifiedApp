# Separate Admin Modules in Roles Matrix

## Goal
The goal is to separate the "User Analysis", "Security Center", and "Engagement" modules from the generic "Users" permission, making them configurable as individual permissions in the Role Settings matrix. 

## Problem Statement
Currently, the Admin sidebar categorizes "Users", "User Analysis", "Security Center", and "Engagement" separately, but the `dashboard-nav.tsx` ties all four routes to the single `Users` permission. In the "Roles" administration screen, there is only a generic "Users" row. As a result, admins cannot grant a user access to the "Users" list without simultaneously giving them access to "Security Center", "User Analysis", etc.

## Proposed Changes

### 1. Update Core Role Constants and Interfaces
**Target:** `src/app/actions/role-constants.ts`
- **Interface Update:** Add `UserAnalysis`, `SecurityCenter`, and `Engagement` (type `Permission`) to the `RolePermissions` interface.
- **Default Roles Matrix:** Update the `DEFAULT_ROLES` array. Roles that currently have `fullAccess` to "Users" (like Admin and Community Admin) should receive `fullAccess` to these new categories to prevent losing access initially. Other roles should default to `noAccess` or inherit their existing "Users" tier.
- **Centralize feature array:** Export a constant `const FEATURES_LIST: (keyof RolePermissions)[] = [...]` that contains strings corresponding to all elements inside `RolePermissions`.

### 2. Update Role Permission UIs
**Target:** `src/app/(dashboard)/users/roles/page.tsx` & `src/components/create-role-dialog.tsx`
- Refactor the tables rendering the permissions grid to use the centralized `FEATURES_LIST`.
- *Why:* Currently, the edit/view page (`roles/page.tsx`) loops over `Object.keys(role.permissions)`. If an existing user created a role in Firestore before we added these three new keys, the loop will ignore them, and they will never appear in the table matrix to be edited. Using a static `FEATURES_LIST` mapping enforces that all features are always rendered as table rows even if the database record is missing the key.

### 3. Update Sidebar Navigation
**Target:** `src/components/dashboard-nav.tsx`
- Locate the "Admin" category array.
- Change the `permission:` attribute for `/users/analysis` from `'Users'` to `'UserAnalysis'`.
- Change the `permission:` attribute for `/users/security` from `'Users'` to `'SecurityCenter'`.
- Change the `permission:` attribute for `/users/engagement` from `'Users'` to `'Engagement'`.

## User Action Required Post-Implementation
Since these are new keys, they won't exist in custom-built roles immediately. If you have created custom roles previously, you will notice the checkboxes for these three new items will be blanks/off. You can either check them manually and hit "Save Changes" for your current roles or click the "Reset to Defaults" button on the roles screen to update the system roles from the new definitions.

## Verification
1. Open the "Roles" settings screen. Verify that rows for "UserAnalysis", "SecurityCenter", and "Engagement" are present and interactable.
2. Ensure you can check/uncheck these boxes, hit "Save Changes", and verify the data persists using Firebase tools.
3. Verify that a user lacking "SecurityCenter" permission effectively stops seeing it in the sidebar.
