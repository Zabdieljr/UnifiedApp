# GitHub CI/CD Setup Guide

To get your CI/CD pipelines working, you need to configure **Environments** and **Secrets** in your GitHub repository.

## 1. Create Environments
Go to **Settings** > **Environments** in your GitHub repository and create the following environments:
1. `production`
2. `staging`
3. (Optional) Client-specific environments if using `deploy-client.yml` (e.g., `client-a-production`)

## 2. Add Secrets
You can add secrets at the **Repository level** (Settings > Secrets and variables > Actions) for values shared across all environments, or at the **Environment level** (Settings > Environments > [Environment Name]) for environment-specific values.

### Required Secrets
Add these secrets for both `production` and `staging` environments:

| Secret Name | Description |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | **Crucial**: The full JSON content of your Firebase Service Account key. Remove newlines if possible or paste strictly. |
| `FIREBASE_PROJECT_ID` | Your Firebase Project ID (e.g., `indestructible-banana`) |
| `FIREBASE_API_KEY` | From Firebase Console > Project Settings > General |
| `FIREBASE_AUTH_DOMAIN` | `[project-id].firebaseapp.com` |
| `FIREBASE_STORAGE_BUCKET` | `[project-id].firebasestorage.app` |
| `FIREBASE_MESSAGING_SENDER_ID` | From Firebase Console |
| `FIREBASE_APP_ID` | From Firebase Console |
| `FIREBASE_DATABASE_URL` | `https://[project-id].firebaseio.com` |
| `STRIPE_PUBLISHABLE_KEY` | Stripe Public Key (pk_test_... or pk_live_...) |
| `STRIPE_SECRET_KEY` | Stripe Secret Key (sk_test_... or sk_live_...) |
| `NMI_PUBLIC_KEY` | Your NMI Public Key |
| `APP_URL` | The URL of your deployed app (e.g., `https://your-app.web.app`) |
| `GEMINI_API_KEY` | (Production only) Your Gemini AI API Key |

### How to get the `FIREBASE_SERVICE_ACCOUNT`
1. Go to [Google Cloud Console](https://console.cloud.google.com/iam-admin/serviceaccounts) for your project.
2. Select your project.
3. Find the service account used for GitHub Actions (or create one with "Firebase App Hosting Admin" and "Service Account User" roles).
4. Go to **Keys** > **Add Key** > **Create new key** > **JSON**.
5. Copy the entire content of the downloaded JSON file and paste it into the `FIREBASE_SERVICE_ACCOUNT` secret.

## 3. Branch Protection (Optional)
To prevent accidental deployments:
1. Go to **Settings** > **Branches**.
2. Add a rule for `main`.
3. Require pull request reviews before merging.

## 4. Triggering Deployments
- **Staging**: Pushing to `develop` or `staging` branches automatically deploys to the Staging environment.
- **Production**: Pushing to `main` (usually via Pull Request merge) automatically deploys to Production.
- **Manual**: You can also run workflows manually from the **Actions** tab.
