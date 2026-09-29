# Rate Limits + App Check — Plan

> **What this is:** the last Stage 2 guardrails. Rate limits stop floods against costly or
> spam-prone server actions. App Check (a later step) makes Firebase accept requests only from
> the real app.

## Part 1: shared rate limits (done in this PR)
The old limiter (`rate-limiter.ts`) counted in memory per server instance, so on App Hosting
(several instances) a limit was really "N per instance". Only one money action used it. That
module is **left untouched** (money = hard gate).

New: `src/lib/security/action-limits.ts`
- Fixed-window counters in Firestore `rate_limits` (already server-only in the rules), in a
  transaction, so limits hold across instances. Each counter doc has `expiresAt` for a future TTL
  policy.
- **Fails open:** if Firestore errors, the request is allowed. A limiter problem never takes a
  feature down.
- `applyWindow()` is pure and unit-tested. `checkActionLimit()` is tested against the Firestore
  emulator (`rules-tests/action-limits.test.ts`).

| Limit | Applied to | Allowance |
|---|---|---|
| `ai` | shop chatbot, AI feed summary, AI consultant, pest ID | 10 / min per user |
| `post` | create post | 10 / min per user |
| `comment` | create/edit comment | 30 / min per user |
| `report` | both report actions | 10 / 10 min per user |
| `contactFormIp` + `contactFormGlobal` | public contact form (sends 2 emails) | 3 / 10 min per IP, 30 / 10 min total |
| `loginFailureIp` | public login-failure logging | 30 / min per IP; over it, logging is skipped and the UI shows "verify your credentials" |

Admin-only AI tools (user analysis, security scan, product descriptions, knowledge base) aren't
limited. They're behind Admin permissions.

**Known limits of this approach:** public actions key on the first `X-Forwarded-For` hop, which
a client can fake. That's why the contact form also has a global cap. App Check (Part 2) is the
real fix for anonymous abuse.

## Part 2: App Check (next; needs the owner)
App Check attaches a token proving the request came from the real app on a real device. Steps:
1. **Owner (console):** Firebase console → App Check → register the web app with
   **reCAPTCHA Enterprise**. That creates a site key (not a secret).
2. **Hard gate (env):** add `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` to `apphosting.yaml` / the App
   Hosting environment.
3. **Code (AI):** initialize App Check in the Firebase client provider when the key is present
   (no-op otherwise), plus a debug token for local dev and E2E.
4. **Monitor ~1 week** in the console (verified vs unverified requests). Nothing is blocked.
5. **Hard gate:** turn on enforcement for Firestore, RTDB and Storage, then optionally verify App
   Check tokens in public server actions.

Enforcing too early would lock out real users on old cached app versions, so monitor first.

## Follow-ups
- `validatePromoCodeAction` (public) can be brute-forced. It lives in `subscription-actions.ts`
  (billing, a hard gate), so add a limit there only with the owner's OK.
- Firestore TTL policy on `rate_limits.expiresAt` (console or gcloud; a live config change).
