import { describe, it, expect, vi, afterEach } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from './route'

const call = (target: string) =>
  GET(new NextRequest(`http://localhost/api/library/pdf-proxy?url=${encodeURIComponent(target)}`))

afterEach(() => vi.unstubAllGlobals())

describe('pdf-proxy host allowlist', () => {
  it.each([
    'https://evil.example/?x=firebasestorage.googleapis.com',
    'https://firebasestorage.googleapis.com.evil.example/file.pdf',
    'http://firebasestorage.googleapis.com/file.pdf',
    'http://169.254.169.254/computeMetadata/v1/?storage.googleapis.com',
  ])('rejects %s without fetching it', async target => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const res = await call(target)
    expect(res.status).toBe(403)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('rejects a malformed url', async () => {
    const res = await call('not a url')
    expect(res.status).toBe(400)
  })

  it('proxies a real Firebase Storage https url', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array([37, 80, 68, 70]), { status: 200 })))
    const res = await call('https://firebasestorage.googleapis.com/v0/b/bucket/o/doc.pdf?alt=media')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('application/pdf')
  })
})
