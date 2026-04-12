# Subscriptions Audit v2 — Walkthrough

**Date:** 2026-03-10

## Changes Made
- `feature-gate.tsx`: Added `requiredTierData`/`tierData` props for Firestore data passthrough
- `subscription/page.tsx`: Removed unused `getTierById` import (already using context)
- `change-billing-cycle-dialog.tsx`: Removed unused `getTierById` import
- `feature-assignment-editor.tsx`: Replaced `SUBSCRIPTION_TIERS` with `plans` prop from Firestore
- `studio/page.tsx`: Wired `plans={tiers}` to the editor

## Build: ✅ Exit code 0

## Still Hardcoded (By Design)
- `PLATFORM_FEATURES`: Feature catalog (what features exist). Future: move to Firestore.
- `GATEWAY_PRICING`: Payment IDs/amounts. Needs real Stripe IDs when enabled.
