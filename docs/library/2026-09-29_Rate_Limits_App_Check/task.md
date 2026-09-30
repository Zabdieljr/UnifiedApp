# Rate Limits + App Check — Tasks

Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on the owner

## Part 1: shared rate limits
- [x] Inventory: public, AI and email server actions (all private-data actions are already guarded)
- [x] `src/lib/security/action-limits.ts`: Firestore-backed fixed window, fail-open
- [x] Wired: 4 member AI features, posts, comments, reports, contact form (IP + global), login-failure logging (IP)
- [x] Unit tests (`applyWindow`, `limitDocId`) + emulator test (`checkActionLimit`)
- [x] typecheck · lint (no new warnings) · unit 52/52 · emulator 47/47 · build · E2E 52/52
- [x] `server-action` skill: rate-limit costly/spammy actions
- [?] Owner: merge

## Part 2: App Check
- [?] Owner: register the web app for App Check with reCAPTCHA Enterprise (Firebase console)
- [?] Owner (hard gate): `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` in the App Hosting environment
- [ ] Client init (no-op without the key) + debug token for local/E2E
- [ ] Monitor verified vs unverified traffic for about a week
- [?] Owner (hard gate): enforce for Firestore, RTDB, Storage

## Follow-ups
- [?] Rate-limit `validatePromoCodeAction` (billing file, hard gate)
- [?] TTL policy on `rate_limits.expiresAt`
