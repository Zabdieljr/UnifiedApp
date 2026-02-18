# Subscriptions, Plans & Roles — Deep Audit Report

> **Date:** 2026-02-16  
> **Scope:** Full audit of the subscription tiers, payment integration, role permissions, and feature-gating systems.

---

## Executive Summary

The platform has a **well-architected but fragmented** access-control system split across two independent axes:

| Axis | Purpose | Data Source | Enforcement |
|------|---------|-------------|-------------|
| **Roles** | Who can do what (RBAC) | Firestore `roles` + Auth custom claims | `PermissionGate`, `RoleBasedGuard`, `AccessGuard` |
| **Subscriptions** | Who has paid for what (Paywall) | Firestore `subscriptions` + hardcoded constants | `SubscriptionContext`, `FeatureGate`, `AccessGuard` |

**Verdict:** Roles → ✅ Solid. Subscriptions → ⚠️ Has critical fragmentation between hardcoded constants and Firestore.

---

## 1. ROLES SYSTEM — ✅ Well Implemented

### Architecture

```
role-constants.ts (7 DEFAULT_ROLES)
        ↓ seed on first access
Firestore `roles` collection (doc per role)
        ↓ read by
use-permissions.ts hook
        ↓ consumed by
PermissionGate (route-level) + RoleBasedGuard (component-level) + AccessGuard (unified)
        ↓ also
role-actions.ts → assignRoleAction() sets Auth custom claims + Firestore
```

### Findings

| # | Item | Status | Notes |
|---|------|--------|-------|
| 1 | 7 default roles defined | ✅ | Admin, Advisor, Moderator, Farmer, Regular, Sponsor, pending |
| 2 | Permissions cover all features | ✅ | 25+ feature keys including community actions |
| 3 | Firestore-first with hardcoded fallback | ✅ | `getRolesAction()` seeds defaults if empty |
| 4 | Auth custom claims synced | ✅ | `assignRoleAction()` sets `role`, `isAdmin`, `isAdvisor` |
| 5 | Migration utility exists | ✅ | `migrateRolesToCustomClaimsAction()` for one-time sync |
| 6 | Route-level enforcement | ✅ | `PermissionGate` maps 30+ routes to permission keys |
| 7 | Security logging | ✅ | Role changes logged to audit trail + privilege escalation detection |
| 8 | Session revocation on role change | ✅ | Forces re-login with new claims |
| 9 | Custom role CRUD | ✅ | Create, update, delete (system roles protected) |
| 10 | Firestore not yet seeded | ⚠️ | No `roles` collection in current project — will auto-seed on first access |

### No Issues Found

The role system is production-ready. The fallback-to-defaults pattern and Auth custom claims synchronization are correctly implemented.

---

## 2. SUBSCRIPTIONS SYSTEM — ⚠️ Critical Fragmentation

### Architecture (Current — Problematic)

```
subscription.ts → SUBSCRIPTION_TIERS (4 tiers, hardcoded)
                → PLATFORM_FEATURES (36 features, hardcoded)
                      ↓ used by
subscription-actions.ts → createSubscriptionAction(), changeSubscriptionTierAction()
subscription-context.tsx → canUseFeature(), hasAccess()
feature-gate.tsx → FeatureGate component
payment-config.ts → GATEWAY_PRICING (hardcoded with placeholder Stripe IDs)

plan-actions.ts → CRUD from Firestore `subscriptionPlans` collection
                → Reads/writes dynamic plan data
                → Falls back to SUBSCRIPTION_TIERS if collection empty
                      ↓ used by
Sub Studio admin UI (create, edit, delete, reorder plans)
```

### The Core Problem

> **The admin can edit plans in Firestore via Sub Studio, but the checkout, billing, and feature-gating logic ignores Firestore and reads the hardcoded `SUBSCRIPTION_TIERS` constant.**

This means:
1. Admin changes a plan price in Sub Studio → Firestore updates ✅
2. User tries to subscribe → Code reads `SUBSCRIPTION_TIERS` constant → **old price** ❌
3. Admin adds a new feature to a tier → Firestore updates ✅
4. Feature gate checks `PLATFORM_FEATURES` constant → **feature still locked** ❌

### All Findings

| # | Item | Severity | Description |
|---|------|----------|-------------|
| 1 | **Dual data source** | 🔴 CRITICAL | `subscription-actions.ts` uses `SUBSCRIPTION_TIERS` (hardcoded), `plan-actions.ts` uses Firestore `subscriptionPlans`. Changes in one are invisible to the other. |
| 2 | **Hardcoded feature matrix** | 🔴 CRITICAL | 36 `PLATFORM_FEATURES` in `subscription.ts` are TypeScript constants. No Firestore backing. Feature access checks all use these constants. Admin cannot modify which features are in which tier. |
| 3 | **Placeholder Stripe price IDs** | 🟡 MEDIUM | `payment-config.ts` has `price_sprout_monthly`, `price_bloom_yearly`, etc. — all placeholder strings. Will fail if Stripe is enabled. |
| 4 | **Hardcoded tier limits** | 🟡 MEDIUM | `getUserUsageAction()` in `subscription-actions.ts` has `TIER_LIMITS` hardcoded inline (credits, streams, courses per tier). Not configurable. |
| 5 | **Legacy `plans.ts` dead code** | 🟡 LOW | `src/lib/shop/constants/plans.ts` defines `MEMBERSHIP_PLANS` (free + premium). Not imported anywhere else. Dead code. |
| 6 | **No Firestore collections exist** | ℹ️ INFO | Current project has no `subscriptions`, `subscriptionPlans`, `promoCodes`, or `roles` collections. Will auto-create on first use. |
| 7 | **Auto-create free subscription** | ✅ GOOD | `SubscriptionContext` calls `ensureFreeSubscriptionAction()` when no sub doc exists. Sets 10-year expiry for the Seed (free) tier. |
| 8 | **Dual gateway architecture** | ✅ GOOD | Stripe + NMI support with admin-switchable active gateway via Firestore `settings/payment-config`. |
| 9 | **Security logging** | ✅ GOOD | Subscription creation/failure logged to audit trail. |
| 10 | **Promo code system** | ✅ GOOD | Full promo code validation, usage tracking, and per-user deduplication. |
| 11 | **Billing history & invoices** | ✅ GOOD | Stored in `users/{uid}/invoices` subcollection. |

---

## 3. FEATURE GATING — ✅ Well Designed, ⚠️ Hardcoded Source

### Enforcement Layers

| Layer | Component | Controls |
|-------|-----------|----------|
| Route-level | `PermissionGate` | Blocks URL access by role permissions |
| Component-level | `RoleBasedGuard` | Hides UI sections by role |
| Feature-level | `FeatureGate` | Blurs content with upgrade CTA by subscription tier |
| Unified | `AccessGuard` | Checks BOTH role + subscription in one component |
| Hook | `useAccess()` | Programmatic check without UI |

### Usage Points Found

| File | Gate Type | Feature Checked |
|------|-----------|-----------------|
| `academy/page.tsx` | `canUseFeature` | Academy features |
| `community/page.tsx` | `canUseFeature` | Community features |
| `consultations/page.tsx` | `canUseFeature` | Consultation access |
| `live/page.tsx` | `canUseFeature` | Live streaming access |
| `bookmark-button.tsx` | `canUseFeature` | Bookmark feature |
| `featured-academy-spotlight.tsx` | `canUseFeature` | Academy spotlight |
| `library/[documentId]/page.tsx` | `hasAccess` | Library document access |
| `feature-matrix.tsx` | `hasAccess` | Feature comparison display |

**All of these read from the hardcoded `PLATFORM_FEATURES` / `SUBSCRIPTION_TIERS` constants.**

---

## 4. OVERLAP ANALYSIS — Three "Plan" Systems

| System | File | Collection | Used By |
|--------|------|------------|---------|
| **Subscription Tiers** (Primary) | `subscription.ts` | N/A (hardcoded) | Everything: context, actions, gates |
| **Plan Management** (Admin) | `plan-actions.ts` | `subscriptionPlans` | Sub Studio UI only |
| **Shop Membership Plans** (Dead) | `lib/shop/constants/plans.ts` | N/A (hardcoded) | **Nothing** — orphaned |

> [!CAUTION]
> The "Plan Management" system and the "Subscription Tiers" system are **supposed to be the same thing** but they read from different data sources. This is the #1 architectural issue.

---

## 5. RECOMMENDATIONS

### Priority 1: Unify Plan Data Source (CRITICAL)
Modify `subscription-actions.ts` to read plan/tier data from Firestore `subscriptionPlans` instead of the hardcoded `SUBSCRIPTION_TIERS` constant. Keep `SUBSCRIPTION_TIERS` only as the seed/fallback.

### Priority 2: Move Features to Firestore (HIGH)
Create a `subscriptionFeatures` collection or store features within each plan document. Update `SubscriptionContext` to fetch features dynamically.

### Priority 3: Replace Placeholder Stripe IDs (MEDIUM)
Set up real Stripe Price IDs or move the pricing configuration to Firestore `settings/gateway-pricing`.

### Priority 4: Delete Dead Code (LOW)
Remove `src/lib/shop/constants/plans.ts` (`MEMBERSHIP_PLANS`).

### Priority 5: Move Tier Limits to Firestore (LOW)
Extract the inline `TIER_LIMITS` from `getUserUsageAction()` into the plan documents.

---

## Files Audited

| File | Lines | Role |
|------|-------|------|
| `src/types/subscription.ts` | 323 | Tier & feature type definitions + hardcoded constants |
| `src/types/payment-config.ts` | 225 | Payment gateway types + hardcoded pricing |
| `src/app/actions/role-constants.ts` | 403 | Default role definitions |
| `src/app/actions/role-actions.ts` | 331 | Role CRUD + Auth claims sync |
| `src/app/actions/subscription-actions.ts` | 2282 | Subscription lifecycle + billing |
| `src/app/actions/plan-actions.ts` | 350 | Admin plan management CRUD |
| `src/context/subscription-context.tsx` | 181 | Client-side subscription state |
| `src/context/role-provider.tsx` | 79 | Client-side role state |
| `src/hooks/use-permissions.ts` | 211 | Permission checking hook |
| `src/components/auth/role-based-guard.tsx` | 130 | Component-level role guard |
| `src/components/auth/permission-gate.tsx` | 151 | Route-level permission enforcement |
| `src/components/auth/access-guard.tsx` | 196 | Unified role + subscription guard |
| `src/components/subscription/feature-gate.tsx` | 151 | Subscription-tier feature gate |
| `src/lib/shop/constants/plans.ts` | 41 | Legacy dead code |
