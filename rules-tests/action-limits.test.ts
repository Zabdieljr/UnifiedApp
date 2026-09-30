// Shared rate limiter against the Firestore emulator: counts are enforced across calls and
// kept separately per subject. Runs via `npm run test:rules` (emulators started for us).
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('next/headers', () => ({ headers: vi.fn() }));

beforeAll(() => {
  // Never let this touch a real project: the emulator must be running and the project a demo one.
  if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.GCLOUD_PROJECT?.startsWith('demo-')) {
    throw new Error('action-limits test must run against the Firestore emulator (npm run test:rules)');
  }
  delete process.env.FIREBASE_PROJECT_ID;
});

describe('checkActionLimit (Firestore emulator)', () => {
  it('allows up to the limit, then returns a friendly error', async () => {
    const { checkActionLimit, ACTION_LIMITS } = await import('@/lib/security/action-limits');
    const subject = `user-${Date.now()}`;
    for (let i = 0; i < ACTION_LIMITS.report.maxRequests; i++) {
      expect(await checkActionLimit('report', subject)).toBeNull();
    }
    expect(await checkActionLimit('report', subject)).toMatch(/Too many requests/);
    // Another user and another action are unaffected
    expect(await checkActionLimit('report', `${subject}-other`)).toBeNull();
    expect(await checkActionLimit('comment', subject)).toBeNull();
  });
});
