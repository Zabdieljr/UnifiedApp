import { test, expect, type Page } from '@playwright/test'
import { openAndSettle, acceptConsents } from './support/ui'
import { E2E_TAG } from './support/accounts'

// Live Streams for real: the host goes live from the Studio with a (fake) camera and mic, a member
// finds the stream under Live Streams and actually receives the host's video.
// Chrome's fake camera/mic stand in for real devices. The stream is tagged [E2E]; teardown deletes it.
const MEDIA = {
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
  permissions: ['camera', 'microphone'],
}
test.use({ storageState: 'e2e/.auth/admin.json', ...MEDIA })

async function videoIsPlaying(page: Page, selector: string) {
  await expect.poll(
    () => page.locator(selector).evaluate((v: HTMLVideoElement) => v.videoWidth > 0 && v.readyState >= 2).catch(() => false),
    { timeout: 60_000, message: `${selector} shows video` },
  ).toBe(true)
}

test('host goes live with camera, a viewer sees the video', async ({ page, browser }) => {
  test.setTimeout(300_000)
  const title = `${E2E_TAG} Live stream test ${Date.now()}`

  // Studio: real preview and device checks
  await openAndSettle(page, '/live/studio')
  await page.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 10_000 }).catch(() => {})
  await acceptConsents(page)
  await expect(page.getByTestId('device-camera')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 })
  await expect(page.getByTestId('device-microphone')).toHaveAttribute('data-state', 'ready')
  await videoIsPlaying(page, '[data-testid="studio-preview"]')

  // Go live
  await page.getByLabel('Stream Title *').fill(title)
  await page.getByRole('button', { name: /Workshop/ }).click()
  await page.getByRole('button', { name: 'Go Live' }).click()
  await page.waitForURL(/\/rooms\/[^/?]+$/, { timeout: 60_000 })
  const roomId = new URL(page.url()).pathname.split('/').pop()!
  await expect(page.getByTestId('stream-stage')).toHaveAttribute('data-has-video', 'true', { timeout: 60_000 })
  await videoIsPlaying(page, '[data-testid="stream-stage"] video')

  // Viewer: finds it under Live Streams, old /live/{id} links open the stream
  const viewerContext = await browser.newContext({ storageState: 'e2e/.auth/member.json', ...MEDIA })
  const viewer = await viewerContext.newPage()
  try {
    await openAndSettle(viewer, '/live')
    await viewer.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 10_000 }).catch(() => {})
    await acceptConsents(viewer)
    await expect(viewer.getByText(title).first()).toBeVisible({ timeout: 60_000 })
    await viewer.goto(`/live/${roomId}`)
    await viewer.waitForURL(new RegExp(`/rooms/${roomId}$`), { timeout: 60_000, waitUntil: 'commit' })
    await acceptConsents(viewer)

    // The host's camera arrives over WebRTC
    await expect(viewer.getByTestId('stream-stage')).toHaveAttribute('data-has-video', 'true', { timeout: 90_000 })
    await videoIsPlaying(viewer, '[data-testid="stream-stage"] video')

    // The host sees the viewer
    await expect(page.getByTestId('stream-viewers')).toContainText('1 watching', { timeout: 60_000 })

    // Streams stay out of the Live Rooms list
    await openAndSettle(viewer, '/rooms')
    await expect(viewer.getByText(title)).toHaveCount(0)
  } finally {
    await viewerContext.close()
  }
})
