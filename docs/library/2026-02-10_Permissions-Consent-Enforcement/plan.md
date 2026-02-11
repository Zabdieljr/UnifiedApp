# Permissions Lockdown, Consent Enforcement & Disclaimer Placement

## Goal
Close the enforcement gap where permissions were defined but never enforced at the UI/route level. Add mandatory consent flow for legal disclaimers.

## Files Changed

| File | Change |
|------|--------|
| `src/app/actions/role-constants.ts` | Added `LegalStudio` and `Billing` to `RolePermissions` + all 7 default roles |
| `src/components/dashboard-nav.tsx` | Sidebar uses new `LegalStudio`/`Billing` keys instead of `Users` |
| `src/components/auth/permission-gate.tsx` | **NEW** — Route-level permission enforcement via URL→PermissionKey mapping |
| `src/components/legal/consent-gate.tsx` | **NEW** — Sequential blocking modals for unconsented required disclaimers |
| `src/app/(dashboard)/layout.tsx` | Wired ConsentGate → PermissionGate around children; added legal links to header dropdown |
| `src/app/(dashboard)/settings/page.tsx` | Added 5th "Legal" tab with `LegalAgreementsSection` showing consent status |

## Architecture
```
Dashboard Layout
  └─ ConsentGate (checks ALL required disclaimers on load)
       └─ PermissionGate (maps current URL to PermissionKey)
            └─ Page Content
```

## Verification
- `next build` passed with exit code 0 (zero TypeScript errors)
