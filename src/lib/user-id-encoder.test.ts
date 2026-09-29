import { describe, it, expect } from 'vitest'
import { encodeUserId, decodeUserId, getProfileUrl } from './user-id-encoder'

describe('user-id-encoder', () => {
  const ids = ['QXIiq0KRMMTf72oLL3IvJLrRnGk1', 'a', 'ab', 'abc', 'Zrz7BiNuCPWdbT5FAjYq7qacSjq2']

  it.each(ids)('round-trips %s', id => {
    expect(decodeUserId(encodeUserId(id))).toBe(id)
  })

  it('produces URL-safe output (no + / =)', () => {
    for (const id of ids) expect(encodeUserId(id)).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('does not expose the raw id', () => {
    expect(encodeUserId(ids[0])).not.toBe(ids[0])
  })

  it('builds profile URLs', () => {
    expect(getProfileUrl('abc')).toBe(`/profile/${encodeUserId('abc')}`)
  })
})
