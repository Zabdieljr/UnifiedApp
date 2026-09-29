# Secrets Rotation & Untracking — Plan

> **What this is:** `.env` has been **committed to the (private) GitHub repo since 2025-12-20**,
> and `docs/RAW_SERVICE_ACCOUNT.json` since 2026-01-01. Their git history contains
> service-account private keys (full admin access to Firebase/Google Cloud), a Stripe secret
> key, a Gemini API key, and a RapidAPI key. Anyone who has, or ever had, access to the repo
> (collaborators, integrations, a leaked GitHub token) can read them. **Hard gate (secrets):
> the owner does the rotation steps.**

## Why it can't just be deleted
The live site gets its settings from `apphosting.yaml`, which only lists the public Firebase
config and one secret. **Stripe, Gemini and RapidAPI keys are not in it, so production is
almost certainly reading them from the committed `.env`.** Untracking `.env` first would break
payments and AI on the live site. Order matters:

## Steps
| # | Who | Step |
|---|---|---|
| 1 | Owner | **Stripe:** Dashboard → Developers → API keys → *Roll* the secret key. Copy the new key. |
| 2 | Owner | **Gemini:** Google AI Studio → API keys → create a new key, then delete the old one. |
| 3 | Owner | **RapidAPI:** regenerate the application key. |
| 4 | Owner | Store the new values as App Hosting secrets (the values never go through the AI), in a terminal in the project folder: `firebase apphosting:secrets:set STRIPE_SECRET_KEY`, then the same for `GEMINI_API_KEY` and `X_RAPIDAPI_KEY`. Answer "yes" when asked to grant the `unifiedapp` backend access. |
| 5 | AI | Add those three secrets (and the public `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` / `NEXT_PUBLIC_APP_URL` values) to `apphosting.yaml`, stop tracking `.env` and `docs/RAW_SERVICE_ACCOUNT.json`, and fix `.gitignore` (its `.env` line is commented out). Open a PR. |
| 6 | Owner | Merge. The AI verifies the live site, checkout (test mode), and AI features. |
| 7 | Owner | **Google Cloud → IAM → Service accounts:** delete the **keys** (not the accounts) that were in the files. The app uses Application Default Credentials and doesn't need key files. Then delete the `firebase-service-account-json` secret and its line in `apphosting.yaml` (AI does the yaml). |
| 8 | Owner | Update your local `.env` with the new keys (for local testing). |
| 9 | Optional | Rewrite git history to purge the old values (force-push, a hard gate). Once rotated, the old values are useless, so this is cosmetic. |

## Also check (owner)
- `docs/GITHUB_SECRETS_TO_COPY.md` is tracked and, by its name, may contain secrets. Review it,
  and if it does, include it in step 5 and rotate anything in it.
