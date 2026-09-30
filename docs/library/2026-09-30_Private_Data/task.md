# Private Data Fixes — Tasks

Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on the owner

## 1. Library files
- [x] Listings never return the file URL (`serializeDocument` → `hasFile`)
- [x] `getLibraryDocumentFileUrl`: access check → 15-min signed URL (fallback: stored URL, entitled callers only)
- [x] Reader page fetches the link on "Start Reading"
- [x] `pdf-proxy` responses are `private`
- [x] Rules: `library_documents` editors only; Storage `library/**` Admin-only except `library/images/**`
- [x] Tests: unit (URL parser), rules (+4), E2E: member opens a document in the reader
- [x] Data check: all 66 documents are free, so nothing paid leaked
- [x] typecheck · lint · unit 55/55 · rules 51/51 · build · E2E 53/53
- [?] Owner: merge, then approve `firebase deploy --only firestore:rules,storage`

## 2. Member records (next)
- [?] Owner: choose the public profile fields
- [ ] `profiles/{uid}` + rules + backfill
- [ ] Writers keep profiles in sync
- [ ] Member-facing readers switch to `profiles`; `users` becomes owner + staff only
