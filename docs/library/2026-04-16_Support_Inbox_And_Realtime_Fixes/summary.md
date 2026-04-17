# Summary: Support Inbox, Real-time Fixes & Community Post Enhancements

**Date:** 2026-04-16
**Branch:** `april15-post-button`

---

## Overview

This session covered five separate areas of work: community post UI enhancements, a bug fix for the Active Now user links, real-time data fixes for Live Rooms, a real-time notification system overhaul, and a new admin-only Support Inbox integrated into the Messages page.

---

## 1. Community Post Media Enhancements

### What changed
- **Character limit raised**: `new-post-form.tsx` — Zod schema max increased from 1000 → 2000 characters.
- **Spotlight toggle**: `community/page.tsx` — Added a Hide/Show Spotlights button that persists preference to `localStorage` (`community_show_spotlights`). The spotlight grid animates in/out with CSS `max-h` + `opacity` transitions.
- **Scrollable long posts**: `post-card.tsx` — Posts over 1000 characters render inside a `max-h-[300px] overflow-y-auto scrollbar-thin` container.
- **Top media indicator**: `post-card.tsx` — Added a row above post content showing small image thumbnails (with `HoverCard` preview on hover) and a PDF icon for each attached file.
- **Image lightbox**: `post-card.tsx` — Clicking any image opens a full-screen `Dialog` with `object-contain` display, X close button, prev/next arrow navigation, and dot pagination.

### Files modified
- `src/components/community/new-post-form.tsx`
- `src/app/(dashboard)/community/page.tsx`
- `src/components/community/post-card.tsx`

---

## 2. Active Now "User not found" Bug Fix

### Problem
Clicking a user in the Active Now / trending sidebar navigated to `/profile/<raw-firebase-uid>`. The profile page expects a base64-encoded user ID, so all links 404'd.

### Fix
Imported `getProfileUrl` from `@/lib/user-id-encoder` in `trending-sidebar.tsx` and replaced the raw UID interpolation with `href={getProfileUrl(user.id)}`.

### Files modified
- `src/components/community/trending-sidebar.tsx`

---

## 3. Live Rooms — Real-time Data

### Problems
- New participants didn't appear without a page refresh.
- Chat messages didn't load or update in real time.
- Share button did nothing.
- Hand raises from other participants were invisible.

### Root cause
The room page used a one-shot `getRoomByIdAction` fetch on mount with no ongoing subscription.

### Fix
Replaced the fetch with two parallel `onSnapshot` subscriptions:
1. **Room document** — subscribes to `rooms/{roomId}`, converts all Firestore timestamps via an inline `ts()` helper, and sets `room` state + `handRaises` derived state.
2. **Chat subcollection** — subscribes to `rooms/{roomId}/chat` ordered by timestamp, maps docs to `ChatMessage[]`, and sets `chatMessages` state.

Also:
- Removed manual re-fetches after every promote/demote/mute/kick action (the snapshot handles it).
- Removed optimistic update in `handleSendMessage` (server action + snapshot is sufficient).
- Implemented `handleShare`: copies `${window.location.origin}/rooms/${roomId}` to clipboard and wired it to the Share button in `RoomControls`.

### Files modified
- `src/app/(dashboard)/rooms/[roomId]/page.tsx`
- `src/components/rooms/room-controls.tsx` — added `onShare?: () => void` prop

---

## 4. Notifications — Real-time Overhaul

### Problems
- Users had to refresh to see new notifications (30-second polling interval).
- Room invite notifications were never created.
- The bell icon in the layout was a separate dumb component; the `NotificationCenter` popover was already built but not wired up.

### Fix

**`notification-center.tsx`** — Replaced the `getNotificationsAction` fetch + interval with a Firestore `onSnapshot` on `users/{uid}/notifications` (filtered by `isArchived == false`, ordered by `timestamp desc`, limit 50). Used an `initialLoadDoneRef` ref to suppress toasts on the initial load batch; subsequent `'added'` changes with `priority: 'urgent' | 'high'` show a toast with a Join Now / View action button.

**`layout.tsx`** — Removed the 30-second polling `useEffect`, the `getUnreadNotificationCountAction` import, and the dumb bell link. Replaced with `<NotificationCenter />`.

**`live-actions.ts` / `inviteUserToRoomAction`** — After writing the room invite to Firestore, now also calls `createNotificationAction` with type `room_invite`, priority `high`, and an `actionUrl` pointing to the room.

**`types/notifications.ts`** — Added `'room_invite'` to `NotificationType` and its config entry to `NOTIFICATION_CONFIG`.

### Files modified
- `src/components/notifications/notification-center.tsx`
- `src/app/(dashboard)/layout.tsx`
- `src/app/actions/live-actions.ts`
- `src/types/notifications.ts`

---

## 5. Admin Support Inbox (new feature)

### What was built
An admin-only Support tab inside the Messages page that provides a full support request management UI backed by Firestore real-time subscriptions.

### Architecture

**Left panel — Request list**
- Real-time `onSnapshot` on `support_requests` collection (ordered by `createdAt desc`).
- Search input filtering by name, email, or subject.
- Status filter dropdown (All / Pending / In Progress / Resolved / Closed).
- Pending count badge in the tab and panel header.
- Color-coded `StatusBadge` component for each status.

**Right panel — Request detail**
- Displays original message with sender metadata (name, email, subject, timestamp).
- Real-time `onSnapshot` on `support_requests/{id}/replies` subcollection.
- Admin replies rendered as a threaded conversation with avatar initials and timestamps.
- Status dropdown that immediately calls `updateSupportRequestStatusAction`.
- Textarea reply input with Ctrl+Enter shortcut; sends via `addSupportReplyAction`.
- Closed requests disable the reply input with an explanatory message.

**Tab bar**
- Shown only when `userRole === 'Admin'`.
- Switches between the existing Messages view and the Support inbox without any re-mount of the outer layout.
- Mobile-responsive: request list hides when a request is selected; back button returns to list.

### New server action: `addSupportReplyAction`
Added to `support-actions.ts`:
- Writes to `support_requests/{id}/replies/{autoId}` with `adminId`, `adminName`, `content`, `timestamp`.
- Updates the parent document: `updatedAt`, `lastReplyAt`, `lastReplyBy`, and auto-promotes status to `in_progress`.

### Files created / modified
- `src/app/actions/support-actions.ts` — added `addSupportReplyAction`
- `src/components/chat/support-inbox.tsx` — new component (created)
- `src/app/(dashboard)/messages/page.tsx` — added tab bar and Support tab rendering

---

## Pending / Not Done

- Email notification to user when admin replies (not implemented — could be added to `addSupportReplyAction` via `sendSupportConfirmationToUserAction` or a dedicated reply-notification email).
- Firestore security rules for the `support_requests/{id}/replies` subcollection (ensure only admins can write).
- Local dev environment verification (UI testing not performed in this session).
