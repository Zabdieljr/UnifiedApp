# Realtime Database Security Rules Explained

This document explains the security rules defined in `database.rules.json` for the chat feature.

## Default Rules

```json
".read": "auth != null",
".write": "auth != null"
```
- **Description:** By default, only authenticated users can read or write any data in the Realtime Database. This is a secure default that prevents any unauthorized access.

---

## `/chats/{chatId}`

This path stores the actual conversation content.

```json
"messages": {
  ".read": "root.child('chatRooms').child($chatId).child('participantIds').child(auth.uid).exists()",
  ".write": "root.child('chatRooms').child($chatId).child('participantIds').child(auth.uid).exists()"
},
"metadata": {
   ".read": "root.child('chatRooms').child($chatId).child('participantIds').child(auth.uid).exists()",
   ".write": "root.child('chatRooms').child($chatId).child('participantIds').child(auth.uid).exists()"
}
```
- **Messages & Metadata:** A user can only read or write messages and metadata within a specific chat room (`$chatId`) if their `uid` is listed as a participant in that room's metadata located at `/chatRooms/$chatId/participantIds`. This is the core rule that ensures conversation privacy.
- **Validation:** When writing a new message, it must have a `senderId`, `content`, and `timestamp`, and the `senderId` must match the currently authenticated user.

---

## `/chatRooms/{chatId}`

This path stores the metadata about each chat room.

```json
".read": "data.child('participantIds').child(auth.uid).exists()",
".write": "!data.exists() && newData.child('participantIds').child(auth.uid).exists() || data.child('participantIds').child(auth.uid).exists()"
```
- **Read:** A user can read a chat room's metadata only if they are a participant.
- **Write:** A user can:
    1.  Create a new chat room (`!data.exists()`) only if they are including themselves as a participant.
    2.  Update an existing chat room (`data.exists()`) only if they are already a participant (e.g., to update the `lastMessage` field).

---

## `/userChats/{userId}`

This is an index to quickly find all the chats a user is part of.

```json
"$userId": {
  ".read": "auth.uid === $userId",
  ".write": "auth.uid === $userId"
}
```
- **Description:** A user can only read and write their own list of chat rooms. They cannot see which chats other users are in.

---

## `/presence/{userId}`

This path is used to track the online status of users.

```json
".read": "auth != null",
"$userId": {
  ".write": "auth.uid === $userId",
  ".validate": "newData.hasChildren(['isOnline', 'lastSeen'])"
}
```
- **Read:** Any authenticated user can see the presence status of any other user. This is useful for displaying "online" indicators.
- **Write:** A user can only update their *own* presence status.
- **Validation:** When updating presence, the data must include the `isOnline` and `lastSeen` fields.
