# Step-by-Step Deployment Guide

This guide walks you through setting up CI/CD deployment to Firebase for your UnifiedApp.

---

## Prerequisites

Before starting, make sure you have:
- [ ] A GitHub repository with this code pushed
- [ ] Access to your Firebase Console
- [ ] Admin access to your GitHub repository settings

---

## Step 1: Get Your Firebase Credentials

### 1.1 Get Web SDK Config (Client-Side)

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project (e.g., `beza-nexus`)
3. Click the **gear icon** ⚙️ next to "Project Overview"
4. Select **Project settings**
5. Scroll down to **"Your apps"** section
6. Click on your web app (or click "Add app" → Web if none exists)
7. You'll see a config object like this:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",            // FIREBASE_API_KEY
  authDomain: "xxx.firebaseapp.com",  // FIREBASE_AUTH_DOMAIN
  projectId: "your-project",      // FIREBASE_PROJECT_ID
  storageBucket: "xxx.appspot.com",   // FIREBASE_STORAGE_BUCKET
  messagingSenderId: "123456789", // FIREBASE_MESSAGING_SENDER_ID
  appId: "1:123:web:abc123"       // FIREBASE_APP_ID
};
```

8. **Copy each value** - you'll need them for GitHub secrets

### 1.2 Get Service Account Key (Server-Side)

1. In Firebase Console → **Project settings**
2. Click **"Service accounts"** tab
3. Click **"Generate new private key"** button
4. Click **"Generate key"** in the confirmation popup
5. A JSON file will download - **keep this safe and private!**
6. Open the JSON file and copy its **entire contents** - this is your `FIREBASE_SERVICE_ACCOUNT`

> ⚠️ **SECURITY WARNING**: Never share or commit this file! It grants full access to your Firebase project.

### 1.3 Get Database URL (if using Realtime Database)

Your Realtime Database URL follows this pattern:
```
https://YOUR-PROJECT-ID-default-rtdb.firebaseio.com
```

For example: `https://beza-nexus-default-rtdb.firebaseio.com`

---

## Step 2: Create GitHub Environments

### 2.1 Navigate to Repository Settings

1. Go to your GitHub repository
2. Click **Settings** tab (top right)
3. In the left sidebar, click **Environments**

### 2.2 Create Staging Environment

1. Click **"New environment"** button
2. Enter name: `staging`
3. Click **"Configure environment"**
4. (Optional) Add protection rules:
   - Check "Required reviewers" if you want approval before staging deploys
5. Click **"Save protection rules"** (or just proceed if no rules)

### 2.3 Create Production Environment

1. Click **"New environment"** button
2. Enter name: `production`
3. Click **"Configure environment"**
4. **Recommended protection rules**:
   - ✅ Check **"Required reviewers"** and add yourself or your team
   - ✅ Check **"Wait timer"** - set to 5 minutes (gives time to cancel)
5. Click **"Save protection rules"**

### 2.4 Create Client Environments (Optional - For Multi-Tenant)

If deploying to multiple client Firebase projects, repeat for each:
- `client-a-staging`
- `client-a-production`
- `client-b-staging`
- `client-b-production`

---

## Step 3: Add Secrets to Each Environment

### 3.1 Add Secrets to Staging Environment

1. Go to **Settings** → **Environments** → Click **"staging"**
2. Scroll to **"Environment secrets"** section
3. Click **"Add secret"** for each of the following:

| Secret Name | Value to Enter |
|-------------|----------------|
| `FIREBASE_API_KEY` | Your `apiKey` from Step 1.1 |
| `FIREBASE_AUTH_DOMAIN` | Your `authDomain` (e.g., `beza-nexus.firebaseapp.com`) |
| `FIREBASE_PROJECT_ID` | Your `projectId` (e.g., `beza-nexus`) |
| `FIREBASE_STORAGE_BUCKET` | Your `storageBucket` (e.g., `beza-nexus.firebasestorage.app`) |
| `FIREBASE_MESSAGING_SENDER_ID` | Your `messagingSenderId` |
| `FIREBASE_APP_ID` | Your `appId` |
| `FIREBASE_DATABASE_URL` | Your RTDB URL from Step 1.3 |
| `FIREBASE_SERVICE_ACCOUNT` | **Entire JSON content** from Step 1.2 |
| `STRIPE_PUBLISHABLE_KEY` | Your Stripe public key (pk_test_xxx or pk_live_xxx) |
| `STRIPE_SECRET_KEY` | Your Stripe secret key (sk_test_xxx or sk_live_xxx) |
| `APP_URL` | Your staging app URL (e.g., `https://staging.yourapp.com`) |

4. Click **"Add secret"** after entering each one

### 3.2 Add Secrets to Production Environment

1. Go to **Settings** → **Environments** → Click **"production"**
2. Repeat the same process as staging with your **production** credentials
3. Make sure `APP_URL` is your production URL (e.g., `https://yourapp.com`)

> 💡 **Tip**: You can use the same Firebase project for both staging and production, but it's recommended to use separate projects for true isolation.

---

## Step 4: Verify Your Setup

### 4.1 Check Workflow Files Exist

Confirm these files are in your repository:
```
.github/
└── workflows/
    ├── deploy-staging.yml
    ├── deploy-production.yml
    └── deploy-client.yml
```

### 4.2 Push Changes to GitHub

If not already done, commit and push all changes:

```bash
git add .
git commit -m "Add CI/CD workflows and environment configuration"
git push origin main
```

---

## Step 5: Trigger Your First Deployment

### Option A: Automatic Deployment

**For Staging:**
1. Create and push to a `staging` or `develop` branch:
```bash
git checkout -b staging
git push origin staging
```

**For Production:**
1. Push to `main` branch:
```bash
git push origin main
```

### Option B: Manual Deployment

1. Go to your GitHub repository
2. Click **Actions** tab
3. In the left sidebar, click the workflow you want to run:
   - "Deploy to Staging"
   - "Deploy to Production"
   - "Deploy to Client Instance"
4. Click **"Run workflow"** button (right side)
5. Select the branch and click **"Run workflow"**

---

## Step 6: Monitor Deployment

### 6.1 Watch the Workflow Run

1. Go to **Actions** tab in GitHub
2. Click on the running workflow
3. You'll see each step executing:
   - ✅ Checkout repository
   - ✅ Setup Node.js
   - ✅ Install dependencies
   - ✅ Build application
   - ✅ Deploy to Firebase

### 6.2 Check for Errors

If any step fails:
1. Click on the failed step to see the error log
2. Common issues:
   - **Missing secrets**: Check that all secrets are added correctly
   - **Invalid JSON**: Ensure `FIREBASE_SERVICE_ACCOUNT` is the complete JSON
   - **Build errors**: Check your code for TypeScript or syntax errors

---

## Step 7: Verify Deployment

### 7.1 Check Firebase Console

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project
3. Click **Hosting** in the left sidebar
4. You should see your deployment listed

### 7.2 Test Your Application

1. Click the hosting URL in Firebase Console
2. Or for staging channels: `https://YOUR-PROJECT--staging-RANDOM.web.app`
3. Test:
   - ✅ Page loads without errors
   - ✅ Authentication works (sign in/out)
   - ✅ Database operations work (creating/reading data)

---

## Troubleshooting

### "Missing NEXT_PUBLIC_FIREBASE_API_KEY"

**Cause**: Environment secrets not loading during build

**Fix**: 
1. Verify the secret name is exactly `FIREBASE_API_KEY` (the workflow adds `NEXT_PUBLIC_` prefix)
2. Check the secret is in the correct environment (staging vs production)

### "Invalid service account"

**Cause**: Malformed JSON in `FIREBASE_SERVICE_ACCOUNT`

**Fix**:
1. Make sure you copied the **entire** JSON file contents
2. Don't add extra quotes around the JSON
3. The value should start with `{` and end with `}`

### "Permission denied" during deploy

**Cause**: Service account doesn't have required permissions

**Fix**:
1. Go to Google Cloud Console → IAM
2. Find your service account email
3. Add roles: "Firebase Hosting Admin", "Cloud Build Service Account"

### Build fails with TypeScript errors

**Cause**: Code errors not caught locally

**Fix**:
1. Run `npm run build` locally first
2. Fix any errors before pushing

---

## Quick Reference Card

| Action | Trigger |
|--------|---------|
| Deploy to Staging | Push to `develop` or `staging` branch |
| Deploy to Production | Push to `main` or create a release |
| Deploy to Specific Client | Run "Deploy to Client Instance" workflow manually |

| Environment | Secrets Location |
|-------------|------------------|
| Staging | Settings → Environments → staging → Environment secrets |
| Production | Settings → Environments → production → Environment secrets |

---

## Need Help?

If you encounter issues:
1. Check the workflow logs in GitHub Actions
2. Verify all secrets are correctly configured
3. Test the build locally with `npm run build`
4. Check Firebase Console for hosting status
