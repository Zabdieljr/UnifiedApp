# Task List: Security Sweep — Money Modules

Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on owner

## Code (branch `sep29-security-money`)
- [x] `subscription-actions.ts`: 31 functions gated.
      - Self-service actions derive the user from the ID token (cancel, change tier, change
        billing cycle, pause, resume, promo, billing history, usage, payment method, referral
        stats, purchases, free-tier setup).
      - Studio, config, and analytics actions are Admin-only (gateway, upgrades toggle, pause
        feature, promotions, revenue/funnel/growth stats, all subscriptions,
        `convertReferralAction`).
- [x] `createSubscriptionAction`: the buyer comes from the token (the payload's `userId` is
      replaced by `idToken`).
- [x] **`purchaseCourseAction`: price and name are read from `courses/{id}` on the server.**
      Before, the client-sent `price` was charged, and `price: 0` enrolled for free.
- [x] `trackReferralAction`: the referred user is the verified caller.
- [x] `credit-actions.ts`: wallet, transactions, stats, and payment methods are self-only.
      `purchaseCreditsAction` takes the buyer from the token and **ignores any client-sent
      `customerId`** (it could charge another user's saved card).
- [x] `package-actions.ts`: all actions are self-only. Internal logic moved to private helpers.
      `usePackageSessionAction` requires the package owner (or Admin).
- [x] `plan-actions.ts`: all writes plus subscriber counts are Admin-only. `updatePlanAction`
      logic is now a private helper.
- [x] `library-actions.ts`:
      - create/update require `Library.edit`, delete requires `Library.delete`.
      - `checkDocumentAccess` takes user + role from the token (before, the **role came from the
        client**).
      - `recordDocumentPurchase` is Admin-only (manual grant). `getUserPurchases` is self-only.
- [x] Deleted `api/library/purchase` (unauthenticated fake-purchase endpoint; no callers).
- [x] `api/library/pdf-proxy`: exact https hostname allowlist, with a test (the open-proxy / SSRF
      bypass is fixed).
- [x] New client helper `src/firebase/id-token.ts` → `getIdTokenOrThrow()`.
- [x] About 25 screens updated to pass ID tokens. A sweep confirms no stale `user.uid` calls.
- [x] Verified: typecheck 0, lint 0 errors, 47/47 tests, build 95/95 (was 96; the purchase route
      is gone).

## Owner approval needed
- [?] **Merge (hard gate: payment logic).** Course price is now server-side, and the credit
      purchase ignores client `customerId`. Neither changes what an honest user pays.
- [?] **Firestore rules deploy (hard gate, separate step):**
  - `courses` allows **any signed-in user to write** (marked "TEMPORARY"). Anyone can set a
    course price to 0 or edit content. Proposed: `allow write: if isAdmin();`.
    - Check first who creates courses (Course Studio creators?) so they aren't locked out.
  - `library_documents` is readable by any signed-in user **including the file `url`**, so paid
    PDFs can be fetched without paying. The fix needs a data move (url into a server-only
    subcollection) plus a rules change. Planned as its own task.
  - Also to review in the rules pass: `credit_transactions` create by any user, `orders` list by
    any user, `calls`/`webrtc_signals` open read/write, `consultations` defined twice.

## Manual test checklist (after deploy or on localhost)
- [ ] My Plan page loads (usage, billing history). Change billing cycle, pause/resume, apply a
      promo.
- [ ] Credits page loads. Buy a credit package (test mode).
- [ ] Package store: packages and stats load. Buy a package with credits.
- [ ] Academy course checkout: the price shown is charged. A free course still enrolls.
- [ ] Subscription Studio (Admin): stats, promotions, plans CRUD. Gateway settings. Admin
      settings "upgrades enabled" toggle.
- [ ] Library: Admin can create/edit/delete documents. A viewer opens a free document; a paid
      document shows the paywall.
