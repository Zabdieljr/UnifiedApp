import { describe, it, expect } from 'vitest'
import { applyPollVote } from './poll-utils'

const poll = (overrides: Partial<Parameters<typeof applyPollVote>[0]> = {}) => ({
  status: 'open' as const,
  options: [
    { id: 'a', votes: 0 },
    { id: 'b', votes: 0 },
  ],
  voters: {} as Record<string, string>,
  ...overrides,
})

describe('applyPollVote', () => {
  it('counts a first vote', () => {
    const r = applyPollVote(poll(), 'u1', 'a')
    expect(r.ok).toBe(true)
    expect(r.options).toEqual([{ id: 'a', votes: 1 }, { id: 'b', votes: 0 }])
    expect(r.voters).toEqual({ u1: 'a' })
    expect(r.totalVotes).toBe(1)
  })

  it('treats re-voting the same option as a no-op (no double count)', () => {
    const p = poll({ options: [{ id: 'a', votes: 1 }, { id: 'b', votes: 0 }], voters: { u1: 'a' } })
    expect(applyPollVote(p, 'u1', 'a')).toEqual({ ok: true, noop: true })
  })

  it('moves a changed vote from the old option to the new one', () => {
    const p = poll({ options: [{ id: 'a', votes: 1 }, { id: 'b', votes: 0 }], voters: { u1: 'a' } })
    const r = applyPollVote(p, 'u1', 'b')
    expect(r.options).toEqual([{ id: 'a', votes: 0 }, { id: 'b', votes: 1 }])
    expect(r.totalVotes).toBe(1)
  })

  it('rejects votes on a closed poll', () => {
    expect(applyPollVote(poll({ status: 'closed' }), 'u1', 'a')).toEqual({ ok: false, error: 'This poll is closed' })
  })

  it('rejects an unknown option', () => {
    expect(applyPollVote(poll(), 'u1', 'zzz')).toEqual({ ok: false, error: 'Invalid option' })
  })

  it('never lets a count go negative', () => {
    const p = poll({ options: [{ id: 'a', votes: 0 }, { id: 'b', votes: 0 }], voters: { u1: 'a' } })
    const r = applyPollVote(p, 'u1', 'b')
    expect(r.options!.every(o => o.votes >= 0)).toBe(true)
  })

  it('does not mutate the input poll', () => {
    const p = poll()
    applyPollVote(p, 'u1', 'a')
    expect(p.options[0].votes).toBe(0)
    expect(p.voters).toEqual({})
  })
})
