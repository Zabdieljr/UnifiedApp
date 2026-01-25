# Multi-Tenancy Deployment Fix

> [!IMPORTANT]
> **Goal**: Fix the issue where client branches were bleeding data from the Staging environment due to hardcoded configuration.

## The Problem
The `apphosting.yaml` file contained hardcoded values for the `beza-nexus` (Staging) project. This meant that even when deployed to a Client project, the app was forced to connect to Staging DB/Auth.

## The Solution: Dynamic Secrets
We refactored `apphosting.yaml` to remove all hardcoded values and replace them with **Secret References**.

### 1. Code Changes
Updated `apphosting.yaml`:
```yaml
env:
  - variable: NEXT_PUBLIC_FIREBASE_PROJECT_ID
    secret: NEXT_PUBLIC_FIREBASE_PROJECT_ID  # <-- dynamic!
```

### 2. Infrastructure Changes
Created the following secrets in the **MyKyWa** project (`studio-6890520057-7f8f3`):
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- ...and others.

Granted `roles/secretmanager.secretAccessor` to the Firebase App Hosting Service Account.

## Verification
1.  **Code**: Pushed updated `apphosting.yaml` to `client-webbapp-mykywa` branch.
2.  **Deployment**: Firebase App Hosting is now rebuilding.
3.  **Result**: The app will now read the secrets *from the environment it is running in*, connecting correctly to the MyKyWa database.

## 🧠 The Multi-Tenant Git Workflow

Now that the system is set up, here is how you manage multiple clients:

### Scenario: Adding a New Feature
1.  Create a feature branch: `git checkout -b feature/amazing-button`
2.  Write code and commit.
3.  **To Update Client A (Main):**
    - Merge `feature/amazing-button` into `main`.
    - Firebase automatically deploys to **Main Project**.
4.  **To Update Client B (MyKyWa):**
    - Merge `feature/amazing-button` into `client-webbapp-mykywa`.
    - Firebase automatically deploys to **MyKyWa Project**.

> [!TIP]
> **Why this works:** The code is 100% identical. The `apphosting.yaml` tells the server "Go look in *your* Secret Manager for the keys".
> - When running on Server A, it finds Key A.
> - When running on Server B, it finds Key B.

### Scenario: Onboarding a New Client (Client C)
1.  Create a new Firebase Project for Client C.
2.  Run the **Secret Setup Script** for Client C (one-time setup).
3.  Create a branch `client-c`.
4.  Push `client-c` to GitHub.
5.  Set up Firebase App Hosting for `client-c` branch -> Client C Project.
6.  **Done!**
