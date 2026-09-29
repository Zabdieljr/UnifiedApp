# Multi-Client & Daily Workflow Strategy

> ⚠️ **Outdated (2026-09-29):** the GitHub Actions deploy workflows described below were removed.
> Each client runs on its own Firebase project with an **App Hosting backend that deploys a branch**
> directly from GitHub. The only workflow left is `pr-check.yml` (checks, no deploys). See `AGENTS.md`.

This guide explains how to manage multiple white-label clients using a single codebase and how to structure your daily development work.

---

## 1. How to Handle a New Client (White Labeling)

You do **not** need to copy code or create separate repositories. You reuse the same code and just change the configuration secrets.

### Process for Onboarding "Client B":

1.  **Create Firebase Project**:
    *   Go to Firebase Console.
    *   Create a new project (e.g., `client-b-project`).
    *   Generate a new Service Account and get the defined configuration values.

2.  **Configure GitHub**:
    *   Go to your Repo __Settings__ → __Environments__.
    *   Create a new environment named **`client-b-production`**.
    *   Add the specific secrets for Client B (API Key, Service Account, etc.) into this environment.

3.  **Deploy**:
    *   Go to __Actions__ → __"Deploy to Client Instance"__.
    *   Run the workflow.
    *   **Client**: Select `client-b` (or type the name).
    *   **Environment**: Select `client-b-production`.
    *   **Result**: The generic code is built using Client B's secrets and deployed to their specific Firebase project.

**Key Concept**: One Codebase + Many Configurations = Many Apps.

---

## 2. Daily Coding Workflow (Git Strategy)

Stick to a standard Git flow to keep things organized.

### Step 1: Feature Development
*   **Create a Branch**: Always start work on a new branch.
    ```bash
    git checkout -b feature/new-chat-ui
    ```
*   **Code & Test Locally**: Run `npm run dev` and test your changes.

### Step 2: Internal Testing (Staging)
*   **Merge to Staging**: When the feature is ready to be shared or tested online.
    ```bash
    git checkout staging
    git merge feature/new-chat-ui
    git push origin staging
    ```
*   **Auto-Deployment**: This triggers the **"Deploy to Staging"** workflow.
*   **Verify**: Check your staging URL (e.g., `staging.yourapp.com`) to ensure it works.

### Step 3: Production Release (The "Golden" Code)
*   **Merge to Main**: When the feature is verified and stable.
    ```bash
    git checkout main
    git merge staging
    git push origin main
    ```
*   **Auto-Deployment**: This automatically deploys to **YOUR** main production site.
*   **Status**: The `main` branch now represents the stable release version.

---

## 3. Updating Clients

Clients do not get updates automatically when you push to main. You control when they get updated.

**When you are ready to roll out updates to clients:**

1.  Go to GitHub __Actions__ tab.
2.  Select **"Deploy to Client Instance"**.
3.  Click **Run workflow**.
4.  **Use workflow from**: `main` (Always deploy the stable code).
5.  **Client to deploy to**: e.g., `client-a`.
6.  **Deployment environment**: e.g., `production` (maps to `client-a-production` secrets).
7.  **Click Run**.

Repeat this for each client you want to update. This allows you to upgrade "Client A" today and "Client B" next week if needed.

---

## Summary Checklist

- [ ] **Don't** create separate workspaces/repos for clients.
- [ ] **Do** create separate **GitHub Environments** for each client.
- [ ] **Code** on `feature` branches → push to `staging` to test → merge to `main` for release.
- [ ] **Deploy** to clients manually using the "Deploy to Client Instance" workflow.
