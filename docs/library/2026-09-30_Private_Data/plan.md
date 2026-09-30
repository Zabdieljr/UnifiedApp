# Private Data Fixes — Plan

> **What this is:** the last "private data" items from the security foundation (2.0 roadmap,
> Phase A). The database rules are locked down, but two things were still readable by members.

## 1. Library files (done in this PR)
**Problem:** the public server functions that list library documents returned each file's
permanent download link, paid ones included, even to visitors who weren't signed in. The rules
also let any member read `library_documents` and list or read every PDF in Storage. Download
links carry their own token, so anyone holding one could read the file forever.

**Fix:**
- `serializeDocument` never returns `url` (it returns `hasFile` instead).
- New `getLibraryDocumentFileUrl(idToken, documentId)` runs the existing `checkDocumentAccess`
  (free / role / purchase / subscription / granted), then returns a **15-minute signed URL**.
  If signing fails (e.g. local ADC), it falls back to the stored URL, and only for an entitled
  caller.
- The reader page asks for the link when "Start Reading" is pressed.
- `pdf-proxy` responses are `private` (no shared or CDN caching).
- Rules: `library_documents` readable only by `Library` editors. Storage `library/**` is
  Admin-only except `library/images/**` (covers). The catch-all read excludes `library/`.

**Data check (2026-09-30):** all 66 documents are `free`, so nothing paid leaked and no link
rotation is needed.

**Deploy:** rules need a separate, owner-approved `firebase deploy --only firestore:rules,storage`.
The app doesn't read these documents from the browser, so rules and app can go live in either
order.

## 2. Member records (next, its own PR series)
**Problem:** any signed-in member can read every `users/{uid}` document, including **email,
credits, subscription status and tier, referral code, assigned advisor, and last sign-in**.
Firestore rules can't hide single fields; they allow or deny whole documents.

**Plan: split public profile from private account**
- New `profiles/{uid}` holds only what other members may see (the owner decides the list; see
  below). Readable by members; written by the owner (allowlisted fields) and by server actions.
- `users/{uid}` becomes owner + staff only.
- Keep the two in sync. Every writer of a public field also updates `profiles/{uid}`; there are
  few writers (settings, profile and follow actions, role changes, sign-up). A one-time backfill
  copies the current users.
- Switch the member-facing readers (community authors, profile page, member search, active
  users, dashboard widgets) to `profiles`. Staff screens (users, CRM, consultations/create) keep
  reading `users`.
- 18 client files read `users` today. The change is phased, with E2E coverage per screen.

**Owner decision needed:** which fields appear on a member's public profile.
