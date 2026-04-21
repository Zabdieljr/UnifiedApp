# Tasks: Live Room Moderator System

**Date:** 2026-04-16

---

## Tasks

- [x] 1. Add `'assigned_moderator' | 'removed_moderator'` to `ModerationAction` in `types/rooms.ts`
- [x] 2. Add `assignModeratorAction` to `live-actions.ts`
- [x] 3. Add `removeModeratorAction` to `live-actions.ts`
- [x] 4. Update `muteParticipantAction` to allow moderators (not just host)
- [x] 5. Update `demoteToListenerAction` to allow moderators
- [x] 6. Update `kickParticipantAction` to allow moderators (no ban for moderators)
- [x] 7. Update `promoteToSpeakerAction` to allow moderators
- [x] 8. Update `respondToJoinRequestAction` to allow moderators
- [x] 9. Update `participant-grid.tsx` — moderator badge, host context menu for assign/remove, moderator context menu
- [x] 10. Update `join-requests-popover.tsx` — show to moderators
- [x] 11. Update `moderation-log-sheet.tsx` — handle new action types
- [x] 12. Update `rooms/[roomId]/page.tsx` — derive `isModerator`, wire handlers, pass props
