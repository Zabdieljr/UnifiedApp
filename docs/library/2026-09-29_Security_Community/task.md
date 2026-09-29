# Task List: Security Sweep — Community, Chat, Notifications, Bookmarks, Support, Email

Stage 2, step 4 of the 2.0 roadmap. Branch `sep29-security-community`.

Legend: `[x]` done · `[ ]` todo

## Findings & fixes
| Severity | Was | Now |
|---|---|---|
| 🔴 | `sendEmailAction` and the support email helpers were public server actions: an **open email relay** through the app's Resend account | `email-actions.ts` is no longer `'use server'`. Server-internal only (support-actions) |
| 🔴 | `createNotificationAction(input)` public: anyone could send any notification to any user (phishing) | Moved to `src/lib/notifications/create-notification.ts` (server-only). 5 server importers repointed |
| 🔴 | Chat actions took `userId` / `currentUserId` from the client: send, delete, and react as anyone; clear anyone's chat | New `requireChatParticipant` (the caller must be in `chatRooms/{id}/participantIds`, or Admin). Actor from token. Reaction strings validated (they're DB path segments) |
| 🟠 | Duplicate legacy `getOrCreateChat` in `src/app/actions.ts` (public) | Removed. The single hardened copy is in `chat-actions.ts`. Staff can open advisor↔client chats with `CRM.edit` |
| 🟠 | Browser-side "new follower" / "new message" notifications (forgeable) | `followUserAction` sends the follow notification server-side. New `notifyChatMessageAction` (sender = caller, recipients = chat participants) |
| 🟠 | Follow/unfollow took `currentUserId` from the client, and counts could be inflated by repeating | Actor from token. Idempotent (no double counting) |
| 🟠 | Bookmarks (8) and notifications (6) took `userId`: read/modify anyone's | Self from token. Test notification is Admin-only |
| 🟠 | Support inbox reads (private messages + emails), status changes, and replies (`adminId` from client) were public | `Users.view` / `Users.edit`. Replies are signed by the verified staff member |
| 🟡 | Analytics dashboard data public | `Analytics.view` |

Kept public on purpose: contact form submission, guided-tour counter, support availability status.

## Verification
- typecheck 0 · lint 0 errors · 47/47 unit tests · stale-uid sweep clean · no client code
  creates notifications
- E2E extended with `/admin/support` (admin) and `/messages` + `/video-consultations` (member)
