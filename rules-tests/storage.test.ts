// Storage rules: staff-managed assets are Admin-only; user-owned uploads keep working.
import { afterAll, beforeAll, describe, it } from 'vitest';
import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { CLAIMS, startTestEnv } from './setup';

let env: RulesTestEnvironment;

const upload = (uid: string, claims: Record<string, unknown>, path: string) =>
  env.authenticatedContext(uid, claims).storage().ref(path).putString('x').then((s) => s);

beforeAll(async () => {
  env = await startTestEnv();
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await ctx.storage().ref('brand/logo.png').putString('logo');
    await ctx.storage().ref('library/documents/paid.pdf').putString('pdf');
    await ctx.storage().ref('library/images/thumbnails/cover.png').putString('img');
    await ctx.storage().ref('posts/other/photo.png').putString('img');
    await ctx.storage().ref('rootfile.png').putString('img');
  });
});

afterAll(async () => {
  await env?.cleanup();
});

describe('staff-managed assets', () => {
  const paths = [
    'brand/logo-light-1.png',
    'products/infobox/1.png',
    'studio/hero/1.png',
    'ingredients/1.png',
    'library/documents/1_paid.pdf',
    'library/images/x/1.png',
    'topics/1.png',
    'contents/1.png',
    'sponsors/1.png',
    'test-uploads/1.png',
  ];
  for (const path of paths) {
    it(`members cannot upload to ${path}; admins can`, async () => {
      await assertFails(upload('member', CLAIMS.member, path));
      await assertSucceeds(upload('admin', CLAIMS.admin, path));
    });
  }
  it('paid library PDFs: members cannot read or list them; admins can', async () => {
    const member = env.authenticatedContext('member', CLAIMS.member).storage();
    await assertFails(member.ref('library/documents/paid.pdf').getMetadata());
    await assertFails(member.ref('library/documents').listAll());
    await assertSucceeds(env.authenticatedContext('admin', CLAIMS.admin).storage().ref('library/documents/paid.pdf').getMetadata());
  });
  it('library cover images and other folders stay readable by members', async () => {
    const member = env.authenticatedContext('member', CLAIMS.member).storage();
    await assertSucceeds(member.ref('library/images/thumbnails/cover.png').getMetadata());
    await assertSucceeds(member.ref('posts/other/photo.png').getMetadata());
    await assertSucceeds(member.ref('rootfile.png').getMetadata());
  });
  it('brand assets stay publicly readable', async () => {
    await assertSucceeds(env.unauthenticatedContext().storage().ref('brand/logo.png').getMetadata());
  });
});

describe('user uploads keep working', () => {
  it('own avatar and post media', async () => {
    await assertSucceeds(upload('member', CLAIMS.member, 'avatars/member/me.png'));
    await assertSucceeds(upload('member', CLAIMS.member, 'posts/member/1.png'));
    await assertFails(upload('member', CLAIMS.member, 'avatars/other/me.png'));
  });
  it('chat attachments, voice notes and room uploads', async () => {
    await assertSucceeds(upload('member', CLAIMS.member, 'chat/chat1/1_file.png'));
    await assertSucceeds(upload('member', CLAIMS.member, 'chat/member/1.webm'));
    await assertSucceeds(upload('member', CLAIMS.member, 'rooms/r1/branding/1.png'));
  });
});
