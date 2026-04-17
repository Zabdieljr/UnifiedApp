# Plan: Live Room Moderator System

**Date:** 2026-04-16
**Branch:** `april15-post-button`

---

## Goal

Allow a room host to assign one or more moderators from the current speaker pool. Moderators get a subset of host moderation powers — enough to keep the room orderly — while the host retains full control.

---

## Data Model

The `LiveRoom` type already has a `coHosts: string[]` field. We repurpose it as the **moderator list** and expose it through the UI as "Moderators". No Firestore migration needed — the field defaults to `[]`.

Each `RoomParticipant` already has a `role` field (`host | speaker | listener`). We do NOT change the participant role to "moderator" — moderators remain speakers who happen to be in the `coHosts` array. This keeps audio (speaker vs listener) decoupled from moderation privilege.

---

## Permission Matrix

| Action | Host | Moderator | Speaker | Listener |
|--------|:----:|:---------:|:-------:|:--------:|
| Assign / remove moderator | ✓ | ✗ | ✗ | ✗ |
| Promote listener → speaker | ✓ | ✓ | ✗ | ✗ |
| Demote speaker → listener (non-host) | ✓ | ✓ | ✗ | ✗ |
| Mute any speaker (non-host) | ✓ | ✓ | ✗ | ✗ |
| Kick participant (non-host) | ✓ | ✓ (no ban) | ✗ | ✗ |
| Permanently ban | ✓ | ✗ | ✗ | ✗ |
| Approve / deny join requests | ✓ | ✓ | ✗ | ✗ |
| View moderation log | ✓ | ✓ | ✗ | ✗ |
| End room | ✓ | ✗ | ✗ | ✗ |

---

## Architecture

### Server-Side Changes (`live-actions.ts`)

1. **`assignModeratorAction(roomId, hostId, targetUserId)`**
   - Verifies caller is the host (`roomData.hostId === hostId`)
   - Verifies target is a current speaker
   - Adds `targetUserId` to `coHosts` array via `arrayUnion`
   - Logs to `moderationLogs` with action `'assigned_moderator'`

2. **`removeModeratorAction(roomId, hostId, targetUserId)`**
   - Verifies caller is the host
   - Removes `targetUserId` from `coHosts` via `arrayRemove`
   - Logs to `moderationLogs` with action `'removed_moderator'`

3. **Update authorization in existing actions**
   - `muteParticipantAction` — allow if `callerIsHost || callerIsModerator`; moderator cannot mute the host
   - `demoteToListenerAction` — same guard; target cannot be the host
   - `kickParticipantAction` — same guard; moderator cannot ban (pass `ban=false` forcefully if caller is moderator)
   - `promoteToSpeakerAction` — allow if `callerIsHost || callerIsModerator`
   - `respondToJoinRequestAction` — allow if `callerIsHost || callerIsModerator`

   Helper used across all updated actions:
   ```ts
   function isAuthorized(roomData, callerId): boolean {
     return roomData.hostId === callerId || (roomData.coHosts ?? []).includes(callerId);
   }
   ```

### Type Changes (`types/rooms.ts`)

- Add `'assigned_moderator' | 'removed_moderator'` to `ModerationAction` union (for log display).
- The `coHosts: string[]` field is already declared.

### UI Changes

#### `participant-grid.tsx`
- Add `moderatorIds: string[]` and `isModerator: boolean` props.
- Show a **shield icon** badge on speakers who are moderators (alongside crown for host).
- Host context menu on speaker: add **"Make Moderator"** / **"Remove Moderator"** toggle.
- Moderator context menu on non-host speakers: **Mute**, **Demote**, **Remove** (no ban option).
- Moderator can see and approve **hand raises** (not just the host).

#### `join-requests-popover.tsx`
- Add `isModerator: boolean` prop.
- Show popover to moderators as well (currently host-only).

#### `moderation-log-sheet.tsx`
- Display new log actions (`assigned_moderator`, `removed_moderator`) with appropriate colors.

#### `room-controls.tsx` (maybe)
- Add a **Moderation** button for moderators to open the moderation log (currently host-only in page.tsx).

#### `rooms/[roomId]/page.tsx`
- Derive: `const isModerator = room?.coHosts?.includes(currentUserId) ?? false;`
- Derive: `const canModerate = isHost || isModerator;`
- Add `moderatorIds={room?.coHosts ?? []}` and `isModerator={isModerator}` to `ParticipantGrid`
- Pass `isModerator` to `JoinRequestsPopover`
- Wire up two new handlers: `handleAssignModerator` and `handleRemoveModerator`
- Expose moderation log button to moderators

---

## Out of Scope

- Moderators cannot mute the **host** (host is immune)
- Moderators cannot assign other moderators (host-only privilege)
- Permanent bans are host-only
- Moderator state does not persist when they leave and rejoin (they must be re-assigned)
- No email/push notification for moderator assignment (just a toast in-room)
