# Walkthrough: Fix Content Spelling UI

## Summary

Corrected the word "Contents" → "Content" across four UI locations in the module. The `href`, route, and `permission` key (`'Contents'`) were left untouched as they are tied to routing and RBAC.

## Files Changed

| File | Change |
|------|--------|
| `src/components/dashboard-nav.tsx` | Sidebar nav label: `'Contents'` → `'Content'` |
| `src/app/(dashboard)/contents/page.tsx` | Page `<CardTitle>`: `CONTENTS` → `CONTENT` |
| `src/app/(dashboard)/contents/types/page.tsx` | Back button: `← Back to Contents` → `← Back to Content` |
| `src/app/(dashboard)/contents/categories/page.tsx` | Back button: `← Back to Contents` → `← Back to Content` |

## Verification

- Sidebar under "Creator Studio" now reads **Content**.
- The `/contents` page header now reads **CONTENT**.
- Sub-pages (Types, Categories) back buttons now read **← Back to Content**.
- No other visible UI labels in this module retain the old "Contents" spelling.
