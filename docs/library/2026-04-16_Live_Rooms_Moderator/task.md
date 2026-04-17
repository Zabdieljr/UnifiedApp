# Tasks: Live Room Moderator System

**Date:** 2026-04-16

---

## Tasks

- [ ] 1. Add `'assigned_moderator' | 'removed_moderator'` to `ModerationAction` in `types/rooms.ts`
- [ ] 2. Add `assignModeratorAction` to `live-actions.ts`
- [ ] 3. Add `removeModeratorAction` to `live-actions.ts`
- [ ] 4. Update `muteParticipantAction` to allow moderators (not just host)
- [ ] 5. Update `demoteToListenerAction` to allow moderators
- [ ] 6. Update `kickParticipantAction` to allow moderators (no ban for moderators)
- [ ] 7. Update `promoteToSpeakerAction` to allow moderators
- [ ] 8. Update `respondToJoinRequestAction` to allow moderators
- [ ] 9. Update `participant-grid.tsx` — moderator badge, host context menu for assign/remove, moderator context menu
- [ ] 10. Update `join-requests-popover.tsx` — show to moderators
- [ ] 11. Update `moderation-log-sheet.tsx` — handle new action types
- [ ] 12. Update `rooms/[roomId]/page.tsx` — derive `isModerator`, wire handlers, pass props
