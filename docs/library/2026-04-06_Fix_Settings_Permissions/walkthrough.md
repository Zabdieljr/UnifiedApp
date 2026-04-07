# Walkthrough: Fix Settings Profile Permissions Error

## Problem

The settings profile page was throwing Firestore permission errors when users tried to save their profile. The `isAllowedUserField()` security rule function was missing four fields that the form writes: `city`, `country`, `socialLinks`, and `shippingAddresses`. Any attempt to call `updateDoc` with these fields was rejected by Firestore rules.

Additionally, the settings forms had no UI-level permission enforcement — buttons were always enabled regardless of the user's role-based `canEdit` permission.

---

## Changes

### 1. `firestore.rules` — Expanded `allowedFields`

Added the four missing fields to the `isAllowedUserField()` allowlist:

```diff
  let allowedFields = [
    'displayName', 'photoURL', 'bio', 'location', 'website', 'phone',
    'onboardingComplete', 'notificationSettings', 'privacySettings',
    'following', 'followers', 'followingCount', 'followersCount',
-   'lastSeen', 'timezone', 'language'
+   'lastSeen', 'timezone', 'language',
+   'city', 'country', 'socialLinks', 'shippingAddresses'
  ];
```

These fields are written by `onProfileSubmit` (bio, city, country, socialLinks) and `onAddShippingAddress` / `setDefaultAddress` / `deleteShippingAddress` (shippingAddresses).

### 2. `src/app/(dashboard)/settings/page.tsx` — Permission-gated buttons

- Imported `useFeatureAccess` from `@/hooks/use-permissions`.
- Called `useFeatureAccess('Settings')` inside `SettingsPage` to derive `canEdit`.
- Applied `disabled={isSubmitting || !canEdit}` to three action buttons:
  - **Save Changes** (profile form submit)
  - **Add New** (open shipping address form)
  - **Save Address** (shipping address form submit)
  - **Update Password** (security tab submit)

Users whose role does not have `edit` permission on the `Settings` feature will see these buttons disabled, preventing unauthorized write attempts before they reach Firestore.
