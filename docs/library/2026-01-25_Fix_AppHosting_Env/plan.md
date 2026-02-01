# Fix: App Hosting Environment Secrets

## Goal
Fix `PERMISSION_DENIED` errors on the live Firebase App Hosting deployment (`bezahive.work`) caused by missing Service Account credentials. App Hosting does not inherit GitHub Secrets, so we implemented Google Cloud Secret Manager integration.

## Problem
- **Symptom:** "Caller does not have required permission" when deleting posts on live site.
- **Root Cause:** The default App Hosting identity lacks `serviceUsageConsumer` roles. The app was failing to load the `FIREBASE_SERVICE_ACCOUNT` because it was stuck in GitHub Secrets and not accessible to the runtime.

## Solution Architecture
1.  **Secret Storage:** Created `firebase-service-account-json` in Google Cloud Secret Manager.
2.  **Access Control:** Granted `Secret Manager Secret Accessor` role to the App Hosting Service Account (`service-<project-id>@...`).
3.  **Configuration:** Updated `apphosting.yaml` to inject this secret as an environment variable (`FIREBASE_SERVICE_ACCOUNT_JSON`).
4.  **Code:** Updated `src/firebase/admin.ts` to prioritize this JSON variable over default credentials.

## Deployment Instructions
1.  **Commit & Push:**
    ```bash
    git add apphosting.yaml src/firebase/admin.ts
    git commit -m "fix(ops): wire up secret manager for admin credentials"
    git push origin master
    ```
2.  **Verify:**
    - Check Firebase App Hosting rollout logs (it should show "Secrets: 1").
    - Test deletion on `bezahive.work`.
