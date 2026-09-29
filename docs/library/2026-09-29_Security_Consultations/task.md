# Task List: Security Sweep — Consultations, Bookings & Availability

Legend: `[x]` done · `[ ]` todo · `[?]` waiting on owner

## Done (branch `sep29-security-consultations`, stacked on `sep29-qa-agent`)
- [x] New private `requireParticipant(idToken, consultationId)`: the caller must be the
      consultation's `clientId` or `consultantId`, or Admin.
- [x] **Participant-only:** get by id, reschedule, cancel, start/end session, mark complete,
      update status, archive, delete, get notes, add note (the author is the caller), rating
      (the rater and the client/host role come from the consultation; rating bounded 1–5).
- [x] **Self (from token):** my credits, my consultations, my session history, my earnings,
      book a consultation (the client is the caller).
- [x] **Booking free-ride fixes:**
      - `paymentMethod` must be `credits` or `card`. Any other value used to skip payment
        entirely.
      - `duration` must be 15–240 min. A duration of 0 used to cost 0 credits.
- [x] **Self or Admin:** consultant profile edit, consultant analytics.
- [x] **Admin only:** promote to expert, bulk delete, booking confirmation email (sends to an
      arbitrary address; unused).
- [x] **InstantCall permission:** create instant call (the host is the caller), list users for
      calls.
- [x] Availability (12 functions): the expert is always the caller. The fake
      `if (!userId) return 'Unauthorized'` checks were replaced.
- [x] Support agent: global status requires the `Users` permission (agent = caller); own
      toggle is self-only.
- [x] `reminder-actions.ts` is no longer a `'use server'` module. It was a public endpoint set
      that could create or cancel reminders and **leaked clients' and experts' emails**. It's
      now server-internal only (used by booking).
- [x] Removed `scripts/seed-expert.ts`, a demo script that promoted the first user in the
      live DB to Advisor.
- [x] ~30 call sites updated. Typecheck 0, lint 0 errors, 47/47 tests, stale-uid sweep clean.

## Not covered by automated tests yet
- A real booking with credits or card, reschedule/cancel with refund, video session
  start/end/rating. These need an expert account plus a booked slot. Add an E2E flow once
  staging exists.
