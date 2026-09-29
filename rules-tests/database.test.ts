// Realtime Database rules: DMs, chat rooms, presence and the Live Rooms whiteboard.
import { afterAll, beforeAll, describe, it } from 'vitest';
import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { startTestEnv } from './setup';

let env: RulesTestEnvironment;

const rtdb = (uid: string) => env.authenticatedContext(uid).database();

beforeAll(async () => {
  env = await startTestEnv();
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.database();
    await d.ref('chatRooms/chat1').set({
      participantIds: { member: true, other: true },
      lastMessage: 'hello',
      updatedAt: 1,
      unreadCounts: { member: 1 },
    });
    await d.ref('chats/chat1/messages/m1').set({ senderId: 'other', content: 'hello', timestamp: 1 });
    await d.ref('userChats/member/chat1').set(true);
    await d.ref('presence/other').set({ state: 'online', lastSeen: 1 });
  });
});

afterAll(async () => {
  await env?.cleanup();
});

describe('no blanket access', () => {
  it('signed-in users cannot read or write the whole database', async () => {
    await assertFails(rtdb('stranger').ref('/').once('value'));
    await assertFails(rtdb('stranger').ref('chats').once('value'));
    await assertFails(rtdb('stranger').ref('chatRooms').once('value'));
    await assertFails(rtdb('stranger').ref('anything/else').set(true));
  });
});

describe('private chats', () => {
  it('participants read messages; strangers cannot', async () => {
    await assertSucceeds(rtdb('member').ref('chats/chat1/messages').once('value'));
    await assertFails(rtdb('stranger').ref('chats/chat1/messages').once('value'));
    await assertFails(rtdb('stranger').ref('chatRooms/chat1').once('value'));
  });
  it('participants send messages as themselves only', async () => {
    await assertSucceeds(rtdb('member').ref('chats/chat1/messages').push({ senderId: 'member', content: 'hi', timestamp: 2 }).then());
    await assertFails(rtdb('member').ref('chats/chat1/messages').push({ senderId: 'other', content: 'spoof', timestamp: 2 }).then());
    await assertFails(rtdb('stranger').ref('chats/chat1/messages').push({ senderId: 'stranger', content: 'x', timestamp: 2 }).then());
  });
  it("participants cannot edit or wipe someone else's messages", async () => {
    await assertFails(rtdb('member').ref('chats/chat1/messages/m1/content').set('edited'));
    await assertFails(rtdb('member').ref('chats/chat1/messages/m1').remove());
    await assertFails(rtdb('member').ref('chats/chat1/messages').remove());
  });
  it('read receipts: mark read for yourself only', async () => {
    await assertSucceeds(rtdb('member').ref('chats/chat1/messages/m1/readBy/member').set(true));
    await assertFails(rtdb('member').ref('chats/chat1/messages/m1/readBy/other').set(true));
  });
  it('the read-receipt multi-path update used by the chat window works', async () => {
    await assertSucceeds(rtdb('member').ref().update({
      '/chats/chat1/messages/m1/readBy/member': true,
      '/chatRooms/chat1/unreadCounts/member': null,
    }));
  });
  it('the voice-message multi-path update works', async () => {
    await assertSucceeds(rtdb('member').ref().update({
      '/chats/chat1/messages/voice1': { senderId: 'member', content: 'Voice Message', timestamp: 3, type: 'audio' },
      '/chatRooms/chat1/lastMessage': 'Voice Message',
      '/chatRooms/chat1/updatedAt': 3,
      '/chatRooms/chat1/unreadCounts/other': 2,
    }));
  });
});

describe('chat rooms', () => {
  it('participants update last message, unread counts and their own typing flag', async () => {
    await assertSucceeds(rtdb('member').ref('chatRooms/chat1').update({ lastMessage: 'x', updatedAt: 4, 'unreadCounts/other': 3 }));
    await assertSucceeds(rtdb('member').ref('chatRooms/chat1/typing/member').set(true));
    await assertFails(rtdb('member').ref('chatRooms/chat1/typing/other').set(true));
  });
  it('nobody can add themselves (or others) as a participant', async () => {
    await assertFails(rtdb('member').ref('chatRooms/chat1/participantIds/stranger').set(true));
    await assertFails(rtdb('stranger').ref('chatRooms/chat1/participantIds/stranger').set(true));
    await assertFails(rtdb('stranger').ref('chatRooms/chat2').set({ participantIds: { stranger: true, member: true } }));
  });
  it('users read only their own chat list', async () => {
    await assertSucceeds(rtdb('member').ref('userChats/member').once('value'));
    await assertFails(rtdb('stranger').ref('userChats/member').once('value'));
  });
});

describe('presence', () => {
  it('everyone signed in reads presence; you write only your own', async () => {
    await assertSucceeds(rtdb('member').ref('presence').once('value'));
    await assertSucceeds(rtdb('member').ref('presence/member').set({ state: 'online', lastSeen: 1 }));
    await assertFails(rtdb('member').ref('presence/other').set({ state: 'offline', lastSeen: 1 }));
    await assertFails(env.unauthenticatedContext().database().ref('presence').once('value'));
  });
});

describe('Live Rooms whiteboard', () => {
  it('draw with your own id; spoofed strokes rejected', async () => {
    const stroke = { id: 's1', authorId: 'member', points: [1, 2], createdAt: 1 };
    await assertSucceeds(rtdb('member').ref('rooms/r1/whiteboard/strokes/s1').set(stroke));
    await assertFails(rtdb('member').ref('rooms/r1/whiteboard/strokes/s2').set({ ...stroke, id: 's2', authorId: 'other' }));
    await assertSucceeds(rtdb('other').ref('rooms/r1/whiteboard/strokes').once('value'));
  });
});
