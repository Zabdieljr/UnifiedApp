# Summary: Magic Drop Access Portal

**Date:** 2026-04-20

---

## What Was Built

A CRM-style admin dashboard ("Magic Drop") that lets App Admins grant library document access to buyers from an external shop by dropping a CSV of emails. Uses a Firestore entitlement model instead of modifying user roles.

---

## How It Works

1. Admin selects a target Library Document from a dropdown.
2. Admin drops a `buyers.csv` exported from their external shop.
3. The UI parses the CSV client-side (papaparse) and immediately looks up which emails have existing app accounts.
4. A preview table splits results into **App Users** (ready to unlock) and **No Account** (need invite links).
5. Admin clicks **Execute Airdrop** — the server batch-writes `users/{uid}/purchases/{documentId}` for every matched user.

No page reload needed. The UI transitions through each step inline.

---

## Files Created / Modified

| File | Change |
|------|--------|
| `src/lib/firebase/access.ts` | `lookupEmailsAction` — looks up emails against Firebase Auth, chunks by 100. `airdropAccessAction` — writes purchase entitlements to `users/{uid}/purchases/{docId}`, chunks by 500 to stay within Firestore batch limits. |
| `src/components/admin/access/CSVUploader.tsx` | Drag-and-drop CSV parser. Detects `email` column header automatically; falls back to first column value. |
| `src/components/admin/access/AccessPreviewTable.tsx` | Two-panel preview: green "App Users" (matched) and amber "No Account" (unmatched). |
| `src/app/(dashboard)/admin/access-ops/page.tsx` | Main admin page. Three-step animated flow: select doc → drop CSV → preview + execute. |
| `firestore.rules` | Added `users/{uid}/purchases/{documentId}` rule — user can read their own entitlements; only admin SDK can write. |
| `src/components/dashboard-nav.tsx` | "Magic Drop" entry added to Admin nav group with `KeyRound` icon. |
| `package.json` | Added `papaparse` + `@types/papaparse`. |

---

## Data Model

```
users/{uid}/purchases/{documentId}
  documentId:    string   // library document ID
  documentTitle: string   // snapshot of title at grant time
  grantedAt:     string   // ISO timestamp
  grantedBy:     string   // 'airdrop'
```

Entitlements are written as subcollection documents so a user can hold unlimited purchases without hitting Firestore document size limits.

---

## Chunking Limits

| Operation | Chunk Size | Reason |
|-----------|-----------|--------|
| Firebase Auth `getUsers()` | 100 | Firebase Auth API limit |
| Firestore `batch.commit()` | 500 | Firestore batch write limit |

A list of 1,200 emails triggers 12 Auth lookups and 3 batch commits automatically.

---

## Pending

- Manual test: upload 1 email and verify access granted.
- Manual test: upload 1,000+ emails and verify chunking completes without errors.
