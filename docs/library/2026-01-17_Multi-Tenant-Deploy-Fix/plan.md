# Multi-Tenancy Deployment Fix Plan

## Goal
Fix the issue where client branches (`client-webbapp-mykywa`) are bleeding data from the Staging environment (`beza-nexus`) due to hardcoded configuration in `apphosting.yaml`.

## Problem
`apphosting.yaml` contains hardcoded `value: "beza-nexus"` for environment variables. Firebase App Hosting injects these values into *every* build, regardless of the target project.

## Proposed Solution: Dynamic Secrets
Refactor `apphosting.yaml` to use `secret: SECRET_NAME` instead of `value`.
This allows the variable to be resolved *at runtime* based on the environment's Secret Manager.

### Files to Modify
- [MODIFY] `apphosting.yaml`

### Infrastructure Changes
1. Create `NEXT_PUBLIC_` and `FIREBASE_` secrets in the **Client Project** (MyKyWa).
2. Grant `roles/secretmanager.secretAccessor` to the App Hosting Service Account.

## Verification
1. Push changes to client branch.
2. Verify build succeeds.
3. Verify deployed app connects to MyKyWa project.
