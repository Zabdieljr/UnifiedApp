# Security Sweep: Money Modules — Plan

> **What this is:** Stage 2, step 1 of the 2.0 roadmap. Every server action that touches
> subscriptions, credits, packages, plans, or paid library documents must verify **who is
> calling** from a Firebase ID token, never from a `userId` the browser sends.

## Findings (2026-09-29)
| Severity | Where | Problem |
|---|---|---|
| 🔴 Critical | `api/library/purchase` route | **Unauthenticated.** Anyone can POST fake "payment details" for any `userId` and unlock a paid document. No app code calls it. |
| 🔴 Critical | `changeSubscriptionTierAction`, `cancelSubscriptionAction`, `changeBillingCycleAction`, `pause`/`resume` | Take `userId` from the client and change **real Stripe/NMI billing** for that user. Any signed-in user could likely cancel or upgrade someone else's subscription. |
| 🔴 Critical | `purchasePackageAction(userId, …)`, `purchaseCreditsAction({userId, …})` | Spend or charge **another user's** credits or saved card. |
| 🟠 High | Studio actions: gateway switch, upgrades toggle, promotions, plan CRUD, seeding | No caller check. Anyone could switch the payment gateway, create promo codes, or edit prices. |
| 🟠 High | Admin analytics (revenue, subscribers, funnel, all subscriptions) | Leak business and customer data to any caller. |
| 🟠 High | Self data reads (`getBillingHistory`, `getPaymentMethod(s)`, `getWallet`, `getTransactions`, …) | Read any user's billing data. |
| 🟠 High | `checkDocumentAccess(docId, userId, userRole)` | The **role comes from the client**, so passing `'Admin'` unlocks restricted documents. |
| 🟡 Medium | `api/library/pdf-proxy` | Hostname check uses `includes()`, so `https://evil/?firebasestorage.googleapis.com` passes (open proxy / SSRF). |

## Decisions (technical, per the autonomy policy)
- **Self-service actions:** the first parameter becomes `idToken`. The uid comes from
  `requireUser`, and client-supplied ids are ignored. Payload-style actions get `idToken` in the
  payload, and `userId` is removed from the payload type, so the compiler finds every caller.
- **Studio, config, and analytics actions:** `requireRole(idToken, ['Admin'])`. The Sub Studio
  is only reachable by Admin today.
- **Library document create/update/delete:** `requirePermission('Library', 'edit' | 'delete')`.
  `checkDocumentAccess` derives both uid and role from the token.
- **`api/library/purchase`:** deleted (unused). `recordDocumentPurchase` becomes Admin-only, so a
  manual grant is still possible. **No payment logic changes** (payments are a hard gate).
- **`pdf-proxy`:** parse the URL, require `https:`, and match the hostname exactly.
- Internal/unused exports (`trackReferralAction`, `convertReferralAction`,
  `usePackageSessionAction`, `canUsePackageAction`, …) are gated too. Exported = public.
- Public reads stay public: `getPaymentConfigAction`, `getPlansAction`, `getPlanAction`,
  `validatePromoCodeAction`, `getAvailablePackagesAction`, `getCreditPackagesAction`, library
  listing and reading.

## Out of scope
Gateway/charging logic, webhooks, pricing. Those are untouched.
