# Task List: Security Sweep — Live Rooms & Streams

Stage 2, step 2 of the 2.0 roadmap. Same pattern as the money sweep
(`2026-09-29_Security_Money/`). Branch `sep29-security-rooms` (stacked on
`sep29-security-money` for the shared `getIdTokenOrThrow` helper).

Legend: `[x]` done · `[ ]` todo · `[?]` waiting on owner

## Finding
Every Live Rooms action took the acting user's id (`userId` or `hostId`) from the browser.
The host/moderator checks inside the actions compared against that forgeable id, so anyone
could likely:
- act as the host of any room: end it, kick/ban/mute people, promote/demote speakers, assign
  moderators, approve join requests
- post chat, polls, recommendations, and branding as someone else
- put anything on a room's stage (PDF, screen, whiteboard)
- read a room's moderation log and pending join requests

## Done
- [x] `live-actions.ts` (20 functions):
      - The actor (`userId` or `hostId`, same argument position) now comes from the ID token.
      - `sendReactionAction` requires sign-in.
      - `getRoomModerationLogsAction` / `getJoinRequestsAction` require the host, a co-host, or
        Admin (new private `isRoomManagerOrAdmin`).
      - Targets (`targetUserId`, the promoted/demoted `userId`, `inviteeId`, `requestUserId`)
        are unchanged.
- [x] `room-stage-actions.ts` (8), `room-polls-actions.ts` (4),
      `room-recommendations-actions.ts` (3 plus the click tracker requires sign-in),
      `room-branding-actions.ts` (3): actor from the token.
- [x] Callers updated: rooms list, room page (~35 calls), join-requests popover, moderation
      log sheet, present control, presenter recommendations.
      - Fire-and-forget calls use `getIdTokenOrThrow().then(...)`.
- [x] Unchanged public reads: room list, room by id, room chat, presenter roll-up
      (`getPresenterRecommendationsAction(presenterUserId)` names whose list to show).
- [x] Verified: typecheck 0, lint 0 errors, 47/47 tests, build 95/95, and the stale-uid sweep is
      clean.

## Manual test (two browsers, or a second account)
- [ ] Create a room, join as host, send chat, raise a hand, react.
- [ ] Second user: request to join → host approves in Join Requests.
- [ ] Host: promote/demote, mute, kick, assign a moderator, open the Moderation Log.
- [ ] Stage: share a PDF, change pages, whiteboard, screen share, camera on/off, clear the stage.
- [ ] Polls: create, vote, close, delete. Recommendations: pin, edit, unpin, click.
- [ ] Branding: set, save studio identity, clear.
- [ ] End the room.
