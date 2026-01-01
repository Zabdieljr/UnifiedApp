# Deployment Guide

This guide explains how to deploy the UnifiedApp to different Firebase instances.

## Prerequisites

- Node.js 20+ installed
- Firebase CLI installed (`npm install -g firebase-tools`)
- Access to the Firebase project
- GitHub repository access for CI/CD

## Environment Variables

All Firebase configuration is loaded from environment variables. This allows deploying the same codebase to multiple Firebase projects.

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase Web API Key | `AIzaSy...` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain | `project.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase Project ID | `my-project` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Cloud Storage bucket | `project.firebasestorage.app` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase Web App ID | `1:123:web:abc` |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Full service account JSON | `{"type":"service_account",...}` |
| `FIREBASE_PROJECT_ID` | Project ID (server-side) | `my-project` |

### Optional Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_FIREBASE_DATABASE_URL` | Realtime Database URL |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | FCM Sender ID |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe public key |
| `STRIPE_SECRET_KEY` | Stripe secret key |
| `NEXT_PUBLIC_APP_URL` | Public application URL |

## Local Development

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Fill in your Firebase project credentials in `.env`

3. Start the development server:
   ```bash
   npm run dev
   ```

## CI/CD Deployment

### GitHub Actions Setup

The repository includes three deployment workflows:

1. **deploy-staging.yml** - Deploys to staging on `develop`/`staging` branch pushes
2. **deploy-production.yml** - Deploys to production on `main` branch pushes or releases
3. **deploy-client.yml** - Manual workflow for deploying to specific client instances

### Setting Up GitHub Secrets

1. Go to your repository → Settings → Secrets and variables → Actions

2. For each deployment environment, create an Environment (e.g., `staging`, `production`, `client-a-staging`)

3. Add the following secrets to each environment:

   | Secret Name | Value |
   |-------------|-------|
   | `FIREBASE_API_KEY` | Your Firebase API key |
   | `FIREBASE_AUTH_DOMAIN` | auth domain |
   | `FIREBASE_PROJECT_ID` | Project ID |
   | `FIREBASE_STORAGE_BUCKET` | Storage bucket |
   | `FIREBASE_MESSAGING_SENDER_ID` | FCM sender ID |
   | `FIREBASE_APP_ID` | Web app ID |
   | `FIREBASE_DATABASE_URL` | RTDB URL |
   | `FIREBASE_SERVICE_ACCOUNT` | Full service account JSON |
   | `STRIPE_PUBLISHABLE_KEY` | Stripe public key |
   | `STRIPE_SECRET_KEY` | Stripe secret key |
   | `APP_URL` | Production app URL |

### Multi-Client Deployment

To deploy to multiple client Firebase projects:

1. Create GitHub Environments for each client:
   - `client-a-staging`
   - `client-a-production`
   - `client-b-staging`
   - `client-b-production`

2. Configure secrets for each environment with that client's Firebase credentials

3. Use the "Deploy to Client Instance" workflow:
   - Go to Actions → Deploy to Client Instance
   - Click "Run workflow"
   - Select the client and environment
   - Click "Run workflow"

## Manual Deployment

### Deploy to Firebase Hosting

```bash
# Build the application
npm run build

# Deploy to Firebase
firebase deploy --only hosting
```

### Deploy with Specific Project

```bash
# Use a specific Firebase project
firebase use my-project-id

# Or deploy directly to a project
firebase deploy --only hosting --project my-project-id
```

## Getting Firebase Credentials

### Web SDK Config (Client-Side)

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project
3. Click the gear icon → Project settings
4. Scroll to "Your apps" section
5. Select your web app (or create one)
6. Copy the `firebaseConfig` values

### Service Account (Server-Side)

1. Go to Firebase Console → Project settings
2. Select "Service accounts" tab
3. Click "Generate new private key"
4. Download the JSON file
5. Use the contents as `FIREBASE_SERVICE_ACCOUNT_JSON`

> ⚠️ **Security Warning**: Never commit service account keys to version control!

## Troubleshooting

### "Missing NEXT_PUBLIC_FIREBASE_API_KEY"

This error appears when environment variables aren't loaded:
- Ensure your `.env` file exists and has the correct values
- Restart the development server after changing `.env`
- In CI/CD, verify secrets are configured correctly

### Firebase Auth Errors

If authentication fails:
- Verify `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` is correct
- Check that the domain is authorized in Firebase Console → Authentication → Settings

### Firestore Permission Errors

- Ensure the service account has appropriate IAM roles
- Check Firestore security rules are deployed
- Verify `FIREBASE_PROJECT_ID` matches your Firestore instance
