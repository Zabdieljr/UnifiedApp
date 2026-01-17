Configure this Next.js project for a secure, white-label ready CI/CD deployment to Firebase.

Here are the specific requirements:

1.  **Secure Credentials**:
    -   Refactor `src/firebase/index.ts` (and any other config files) to remove all hardcoded API keys.
    -   Use `process.env.NEXT_PUBLIC_*` for all client-side Firebase config.
    -   Create a `.env.example` template with all required keys.
    -   Update `.gitignore` to strictly exclude `.env` files.
    -   Add a runtime environment validator (`env-validator.ts`) to fail fast if keys are missing.

2.  **GitHub Actions CI/CD**:
    -   Create `.github/workflows/deploy-staging.yml`: Deploys to a staging channel on push to `staging`/`develop` branches.
    -   Create `.github/workflows/deploy-production.yml`: Deploys to production on push to `main` branch.
    -   **Crucial**: Create `.github/workflows/deploy-client.yml`: A manual workflow (`workflow_dispatch`) that takes a `client` input (e.g., "client-a") and an `environment` input (staging/prod) to deploy the code to a specific client's Firebase project using GitHub Environments.

3.  **Documentation**:
    -   Create `docs/DEPLOYMENT_STEPS.md` explaining how to get the Firebase Service Account JSON, set up GitHub Environments, and add secrets.
    -   Create `docs/MULTI_CLIENT_WORKFLOW.md` explaining the white-label strategy (one repo, multiple environments) and the Git flow (feature -> staging -> main).

4.  **Helper Tools**:
    -   Generate a `docs/GITHUB_SECRETS_TO_COPY.md` template that I can fill in and copy-paste into GitHub Secrets.

Please implement this entire setup so I can just add my secrets and start deploying.
