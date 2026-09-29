# Security Sweep: Consultations, Bookings & Availability — Plan

Stage 2, step 3 of the 2.0 roadmap. Same pattern as the money and Live Rooms sweeps.

## Findings (2026-09-29): none of these ~50 actions verify the caller
| Severity | Action(s) | Problem |
|---|---|---|
| 🔴 | `promoteToExpertAction(userId, profile)` | Anyone can make themselves (or anyone) a paid expert. |
| 🔴 | `sendBookingConfirmationEmailAction(params)` | Sends email to any address with any names, so the app's mail sender can be used for spam or phishing. |
| 🔴 | `deleteConsultationAction`, `bulkDeleteConsultationsAction`, `archiveConsultationAction` | Anyone can delete or archive any booking. |
| 🔴 | `processAllPendingRemindersAction`, `sendReminderEmailAction`, `markReminderSentAction`, `getPendingRemindersAction`, `scheduleConsultationRemindersAction` | Mass email triggering and a reminder data leak. These should be server/cron or Admin only. |
| 🟠 | `bookConsultationAction({userId, userName, …})`, `reschedule…`, `cancel…(…, processRefund)` | Book, reschedule, or cancel (with refund) as anyone. |
| 🟠 | `startSession`, `endSession`, `markConsultationComplete`, `updateConsultationStatus` | Manipulate session state and billing duration for any consultation. |
| 🟠 | `submitSessionRatingAction({raterUserId})`, `addConsultationNoteAction({userId, userName})` | Post ratings and notes as someone else. |
| 🟠 | `setExpertAvailabilityAction(expertId, …)` and the other 9 availability writes | Change any expert's calendar, vacation, or booking status. |
| 🟠 | `createInstantCallAction({hostId, guestId})` | Start calls as anyone (the InstantCall feature is Admin-only by permission). |
| 🟡 | `getUserCreditsAction(userId)`, `getUserConsultationsAction(userId)`, `getSessionHistoryAction(userId)`, `getExpertEarningsAction(expertId)`, `getConsultantAnalyticsAction(consultantId)`, `getConsultationNotesAction`, `getConsultationByIdAction` | Read anyone's credits, bookings, earnings, and private notes. |
| 🟡 | `setSupportAvailabilityAction({agentId})`, `toggleAgentAvailabilityAction(userId)` | Anyone can change the support agent status. |

## Rules
- **Self actions** (my credits, my bookings, my history, book as me): the user comes from the
  token.
- **Participant actions** (reschedule, cancel, start/end, complete, status, notes, rating,
  get by id): the caller must be the consultation's client or consultant, or Admin.
- **Expert actions** (availability, profile, earnings, analytics): the expert is the caller
  (Admin may act for any).
- **Admin only:** promote to expert, delete/bulk delete/archive, instant calls
  (InstantCall permission), reminders pipeline, support availability (`Users` permission, as
  on the support admin page).
- **Booking emails:** only send to the consultation's real client email, looked up server-side.
  Ignore client-sent addresses and names.
- Public reads stay public: `getExpertsAction`, `getExpertAvailabilityAction` (needed to book),
  `getSupportAvailabilityAction`.
