import { describe, it, expect, vi, beforeEach } from 'vitest'

// In-memory stand-ins for Firebase Auth and Firestore, so these tests never touch real data.
const tokens: Record<string, string> = {}                        // idToken -> uid
const claims: Record<string, Record<string, unknown> | undefined> = {} // uid -> customClaims
const docs: Record<string, Record<string, unknown> | undefined> = {}   // 'collection/id' -> data

vi.mock('@/firebase/admin', () => ({
  adminAuth: {
    verifyIdToken: vi.fn(async (token: string) => {
      if (!(token in tokens)) throw new Error('invalid token')
      return { uid: tokens[token] }
    }),
    getUser: vi.fn(async (uid: string) => ({ uid, customClaims: claims[uid] })),
  },
  adminDb: {
    collection: (name: string) => ({
      doc: (id: string) => ({
        get: async () => ({ data: () => docs[`${name}/${id}`] }),
      }),
    }),
  },
}))

import { requireUser, requireRole, requirePermission } from './require-auth'

beforeEach(() => {
  for (const o of [tokens, claims, docs]) for (const k of Object.keys(o)) delete o[k]
})

describe('requireUser', () => {
  it('rejects a missing token', async () => {
    expect(await requireUser(undefined)).toEqual({ error: 'Not signed in.' })
    expect(await requireUser('')).toEqual({ error: 'Not signed in.' })
  })

  it('rejects a forged or expired token', async () => {
    const result = await requireUser('forged')
    expect('error' in result).toBe(true)
  })

  it('takes the role from custom claims', async () => {
    tokens.t1 = 'u1'
    claims.u1 = { role: 'Moderator' }
    expect(await requireUser('t1')).toEqual({ uid: 'u1', role: 'Moderator' })
  })

  it('falls back to users/{uid}.role when claims have no role', async () => {
    tokens.t1 = 'u1'
    docs['users/u1'] = { role: 'Member' }
    expect(await requireUser('t1')).toEqual({ uid: 'u1', role: 'Member' })
  })

  it('defaults to pending when no role exists anywhere', async () => {
    tokens.t1 = 'u1'
    expect(await requireUser('t1')).toEqual({ uid: 'u1', role: 'pending' })
  })
})

describe('requireRole', () => {
  it('allows a listed role', async () => {
    tokens.t1 = 'admin'
    claims.admin = { role: 'Admin' }
    expect(await requireRole('t1', ['Admin'])).toEqual({ uid: 'admin', role: 'Admin' })
  })

  it('denies a role that is not listed', async () => {
    tokens.t1 = 'u1'
    claims.u1 = { role: 'Regular' }
    expect(await requireRole('t1', ['Admin'])).toEqual({ error: 'Permission denied.' })
  })

  it('does not trust a role the client wrote to its own profile when claims disagree', async () => {
    tokens.t1 = 'u1'
    claims.u1 = { role: 'Regular' }
    docs['users/u1'] = { role: 'Admin' }
    expect(await requireRole('t1', ['Admin'])).toEqual({ error: 'Permission denied.' })
  })
})

describe('requirePermission', () => {
  it('always allows Admin', async () => {
    tokens.t1 = 'admin'
    claims.admin = { role: 'Admin' }
    expect(await requirePermission('t1', 'Users', 'delete')).toEqual({ uid: 'admin', role: 'Admin' })
  })

  it('uses the live role document when present', async () => {
    tokens.t1 = 'u1'
    claims.u1 = { role: 'Custom' }
    docs['roles/Custom'] = { permissions: { Users: { view: true, edit: true, delete: false } } }
    expect(await requirePermission('t1', 'Users', 'edit')).toEqual({ uid: 'u1', role: 'Custom' })
    expect(await requirePermission('t1', 'Users', 'delete')).toEqual({ error: 'Permission denied.' })
  })

  it('falls back to DEFAULT_ROLES when the role document is missing', async () => {
    tokens.t1 = 'u1'
    claims.u1 = { role: 'Regular' } // Regular has no Users access by default
    expect(await requirePermission('t1', 'Users', 'view')).toEqual({ error: 'Permission denied.' })
  })

  it('denies an unknown role with no permissions', async () => {
    tokens.t1 = 'u1'
    claims.u1 = { role: 'Ghost' }
    expect(await requirePermission('t1', 'Users', 'view')).toEqual({ error: 'Permission denied.' })
  })
})
