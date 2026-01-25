# Walkthrough: App Hosting Secret Integration

## Context
The application failed to delete posts in production (`bezahive.work`) due to a permission error (`serviceUsageConsumer`). This was traced to the application running with a default, low-privilege identity instead of the intended Service Account.

## Changes
1.  **Codebase:**
    - Modified `src/firebase/admin.ts` to check `FIREBASE_SERVICE_ACCOUNT_JSON` env var.
    - Updated `apphosting.yaml` to map the Google Cloud Secret `firebase-service-account-json` to that env var.

2.  **Infrastructure:**
    - User created Secret `firebase-service-account-json` in Google Cloud Secret Manager.
    - User granted `Secret Manager Secret Accessor` to the App Hosting service agent.

## Verification
- [x] Local script `verify-credentials.ts` diagnosed the missing permissions (simulated).
- [x] Validated `apphosting.yaml` syntax.
- [x] Confirmed IAM role assignment via user screenshot.

## Status
Ready for deployment. Push to `master` to apply.
