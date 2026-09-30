# Rate Limits + App Check — Tasks

Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on the owner

## Part 1: shared rate limits
- [x] Inventory: public, AI and email server actions (all private-data actions are already guarded)
- [x] `src/lib/security/action-limits.ts`: Firestore-backed fixed window, fail-open
- [x] Wired: 4 member AI features, posts, comments, reports, contact form (IP + global), login-failure logging (IP)
- [x] Unit tests (`applyWindow`, `limitDocId`) + emulator test (`checkActionLimit`)
- [x] typecheck · lint (no new warnings) · unit 52/52 · emulator 47/47 · build · E2E 52/52
- [x] `server-action` skill: rate-limit costly/spammy actions
- [x] Merged #158; rollout b322d4e SUCCEEDED

## Part 2: App Check
- [x] Owner created Fraud Defense key `beza-web` (6LfCiNYtAAAAAFI-WqfTivsuZgWX1nXHT7MCD8mB, score-based; domains: hosted.app, localhost, currenthire.us, currenthire.net)
- [x] Key registered for App Check on "Unified App Web" (1:300510548806:web:67a7c76ac724843d210b47); enforcement UNENFORCED on all services
- [~] `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` in `apphosting.yaml` + client init in `src/firebase/index.ts` (PR; owner merges)
- [x] Verified on a local production build: reCAPTCHA loads under the CSP, token exchange returns 200
- [ ] Monitor verified vs unverified traffic for about a week (Firebase console → App Check → APIs)
- [?] Owner (hard gate): enforce for Firestore, RTDB, Storage

## Follow-ups
- [?] Rate-limit `validatePromoCodeAction` (billing file, hard gate)
- [?] TTL policy on `rate_limits.expiresAt`
