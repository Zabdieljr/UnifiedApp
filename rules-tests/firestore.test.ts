// Firestore rules: what the app legitimately does must pass; the abuse cases must fail.
import { afterAll, beforeAll, describe, it } from 'vitest';
import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { CLAIMS, startTestEnv } from './setup';

let env: RulesTestEnvironment;

const db = (uid: string, claims: Record<string, unknown> = {}) =>
  env.authenticatedContext(uid, claims).firestore();

beforeAll(async () => {
  env = await startTestEnv();
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const fs = ctx.firestore();
    const full = { view: true, edit: true, delete: true };
    const none = { view: false, edit: false, delete: false };
    await fs.doc('roles/Admin').set({ name: 'Admin', permissions: { Academy: full } });
    await fs.doc('roles/Community Admin').set({ name: 'Community Admin', permissions: { Academy: full, Library: full } });
    await fs.doc('roles/Farmer').set({ name: 'Farmer', permissions: { Academy: { ...none, view: true } } });

    await fs.doc('users/admin').set({ role: 'Admin' });
    await fs.doc('users/advisor').set({ role: 'Advisor' });
    await fs.doc('users/member').set({ role: 'Farmer', displayName: 'Member' });
    await fs.doc('users/other').set({ role: 'Farmer' });
    await fs.doc('users/stranger').set({ role: 'Farmer' });
    await fs.doc('users/editor').set({ role: 'Community Admin' });
    // A user whose claims were never mirrored: rules fall back to the /users doc.
    await fs.doc('users/legacyEditor').set({ role: 'Community Admin' });

    const date = new Date('2026-09-01');
    await fs.doc('consultations/text1').set({ userId: 'member', question: 'q', date });
    await fs.doc('consultations/text2').set({ userId: 'other', question: 'q', date });
    await fs.doc('consultations/video1').set({ clientId: 'member', consultantId: 'advisor', date });
    await fs.doc('consultations/video1/chat/m1').set({ userId: 'advisor', content: 'hi' });
    await fs.doc('calls/video1').set({ offer: {} });

    await fs.doc('orders/o1').set({ userId: 'member', orderDate: date });
    await fs.doc('orders/o2').set({ userId: 'other', orderDate: date });
    await fs.doc('users/member/orders/o1').set({ userId: 'member' });

    await fs.doc('conversations/conv1').set({ participantIds: ['member', 'other'] });
    await fs.doc('conversations/conv1/messages/m1').set({ senderId: 'other', text: 'hello' });

    await fs.doc('courses/course1').set({ title: 'Soil 101', price: 10 });
    await fs.doc('site_config/theme').set({ primary: '#000' });
    await fs.doc('library_documents/doc1').set({ title: 'Paid guide', url: 'https://example/secret', accessType: 'paid' });
  });
});

afterAll(async () => {
  await env?.cleanup();
});

describe('consultations', () => {
  it('member can list only their own (filtered query)', async () => {
    await assertSucceeds(db('member', CLAIMS.member).collection('consultations')
      .where('userId', '==', 'member').orderBy('date', 'desc').get());
  });
  it('member cannot list everyone’s consultations', async () => {
    await assertFails(db('member', CLAIMS.member).collection('consultations').get());
  });
  it('staff can list all', async () => {
    await assertSucceeds(db('advisor', CLAIMS.advisor).collection('consultations').orderBy('date', 'desc').get());
    await assertSucceeds(db('admin', CLAIMS.admin).collection('consultations').get());
  });
  it('participants can read their consultation; others cannot', async () => {
    await assertSucceeds(db('member', CLAIMS.member).doc('consultations/video1').get());
    await assertSucceeds(db('member', CLAIMS.member).doc('consultations/text1').get());
    await assertFails(db('member', CLAIMS.member).doc('consultations/text2').get());
    await assertFails(db('stranger', CLAIMS.member).doc('consultations/video1').get());
  });
  it('cannot create a consultation for someone else', async () => {
    await assertFails(db('stranger', CLAIMS.member).collection('consultations').add({ clientId: 'member', consultantId: 'advisor' }));
    await assertSucceeds(db('member', CLAIMS.member).collection('consultations').add({ clientId: 'member', consultantId: 'advisor' }));
  });
  it('in-call chat is participants only', async () => {
    await assertSucceeds(db('member', CLAIMS.member).collection('consultations/video1/chat').get());
    await assertSucceeds(db('member', CLAIMS.member).collection('consultations/video1/chat').add({ userId: 'member', content: 'x' }));
    await assertFails(db('member', CLAIMS.member).collection('consultations/video1/chat').add({ userId: 'advisor', content: 'spoof' }));
    await assertFails(db('stranger', CLAIMS.member).collection('consultations/video1/chat').get());
    await assertFails(db('stranger', CLAIMS.member).collection('consultations/video1/chat').add({ userId: 'stranger', content: 'x' }));
  });
});

describe('calls (WebRTC signaling)', () => {
  it('call participants can signal', async () => {
    await assertSucceeds(db('member', CLAIMS.member).doc('calls/video1').get());
    await assertSucceeds(db('advisor', CLAIMS.advisor).doc('calls/video1').update({ answer: { sdp: 'x' } }));
    await assertSucceeds(db('member', CLAIMS.member).collection('calls/video1/answerCandidates').add({ candidate: 'x' }));
    await assertSucceeds(db('advisor', CLAIMS.advisor).collection('calls/video1/offerCandidates').get());
  });
  it('strangers cannot read or tamper with a call', async () => {
    await assertFails(db('stranger', CLAIMS.member).doc('calls/video1').get());
    await assertFails(db('stranger', CLAIMS.member).doc('calls/video1').update({ offer: null }));
    await assertFails(db('stranger', CLAIMS.member).collection('calls/video1/offerCandidates').get());
  });
});

describe('orders', () => {
  it('member lists only their own orders', async () => {
    await assertSucceeds(db('member', CLAIMS.member).collection('orders')
      .where('userId', '==', 'member').orderBy('orderDate', 'desc').get());
    await assertFails(db('member', CLAIMS.member).collection('orders').get());
    await assertFails(db('member', CLAIMS.member).doc('orders/o2').get());
  });
  it('member reads their own order confirmation copy', async () => {
    await assertSucceeds(db('member', CLAIMS.member).doc('users/member/orders/o1').get());
    await assertFails(db('stranger', CLAIMS.member).doc('users/member/orders/o1').get());
  });
  it('admin order screens (collection group) work for admins only', async () => {
    await assertSucceeds(db('admin', CLAIMS.admin).collectionGroup('orders').orderBy('orderDate', 'desc').limit(50).get());
    await assertFails(db('member', CLAIMS.member).collectionGroup('orders').get());
  });
});

describe('conversations (Firestore DMs)', () => {
  it('participants only', async () => {
    await assertSucceeds(db('member', CLAIMS.member).collection('conversations')
      .where('participantIds', 'array-contains', 'member').get());
    await assertFails(db('stranger', CLAIMS.member).collection('conversations').get());
    await assertFails(db('stranger', CLAIMS.member).doc('conversations/conv1').get());
  });
  it('messages are participants only, sent as yourself', async () => {
    await assertSucceeds(db('member', CLAIMS.member).collection('conversations/conv1/messages').get());
    await assertSucceeds(db('member', CLAIMS.member).collection('conversations/conv1/messages').add({ senderId: 'member', text: 'x' }));
    await assertFails(db('member', CLAIMS.member).collection('conversations/conv1/messages').add({ senderId: 'other', text: 'spoof' }));
    await assertFails(db('stranger', CLAIMS.member).collection('conversations/conv1/messages').get());
  });
});

describe('courses (Academy)', () => {
  it('anyone can read courses', async () => {
    await assertSucceeds(env.unauthenticatedContext().firestore().collection('courses').get());
  });
  it('members cannot write courses', async () => {
    await assertFails(db('member', CLAIMS.member).doc('courses/course1').update({ price: 0 }));
    await assertFails(db('member', CLAIMS.member).collection('courses').add({ title: 'x' }));
    await assertFails(db('member', CLAIMS.member).doc('courses/course1').delete());
  });
  it('roles with Academy edit/delete can write (claims or /users fallback)', async () => {
    await assertSucceeds(db('editor', CLAIMS.editor).collection('courses').add({ title: 'New' }));
    await assertSucceeds(db('legacyEditor').doc('courses/course1').update({ title: 'Soil 102' }));
    await assertSucceeds(db('admin', CLAIMS.admin).doc('courses/seeded').set({ title: 'Seed' }));
    await assertSucceeds(db('editor', CLAIMS.editor).doc('courses/seeded').delete());
  });
  it('course reviews still work for signed-in users', async () => {
    await assertSucceeds(db('member', CLAIMS.member).doc('courses/course1/reviews/r1').set({ userId: 'member', rating: 5 }));
  });
});

describe('credit transactions', () => {
  it('users cannot mint their own credits', async () => {
    await assertFails(db('member', CLAIMS.member).collection('users/member/credit_transactions').add({ amount: 1000 }));
    await assertFails(db('member', CLAIMS.member).collection('users/other/credit_transactions').add({ amount: -5 }));
  });
  it('users can read their own; admins can write', async () => {
    await assertSucceeds(db('member', CLAIMS.member).collection('users/member/credit_transactions').get());
    await assertSucceeds(db('admin', CLAIMS.admin).collection('users/member/credit_transactions').add({ amount: 5 }));
  });
});

describe('site_config', () => {
  it('admins only (no hard-coded email)', async () => {
    await assertSucceeds(db('admin', CLAIMS.admin).doc('site_config/theme').set({ primary: '#111' }));
    await assertFails(db('stranger', { ...CLAIMS.member, email: 'zabdieljr2@gmail.com' }).doc('site_config/theme').set({ primary: '#f00' }));
    await assertSucceeds(env.unauthenticatedContext().firestore().doc('site_config/theme').get());
  });
});

describe('library documents', () => {
  it('members cannot read documents (they hold the file URL)', async () => {
    await assertFails(db('member', CLAIMS.member).doc('library_documents/doc1').get());
    await assertFails(db('member', CLAIMS.member).collection('library_documents').get());
  });
  it('admins and library editors can', async () => {
    await assertSucceeds(db('admin', CLAIMS.admin).collection('library_documents').get());
    await assertSucceeds(db('editor', CLAIMS.editor).doc('library_documents/doc1').get());
  });
});

describe('unchanged flows still work', () => {
  it('posts, own profile, settings, bookmarks', async () => {
    await assertSucceeds(db('member', CLAIMS.member).collection('posts').add({ authorId: 'member', text: 'hi' }));
    await assertSucceeds(db('member', CLAIMS.member).doc('users/member').update({ displayName: 'New name' }));
    await assertFails(db('member', CLAIMS.member).doc('users/member').update({ role: 'Admin' }));
    await assertSucceeds(env.unauthenticatedContext().firestore().doc('settings/branding').get());
    await assertSucceeds(db('member', CLAIMS.member).doc('users/member/bookmarks/p1').set({ at: 1 }));
  });
});
