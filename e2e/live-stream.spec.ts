import { test, expect, type Page } from '@playwright/test'
import { openAndSettle, acceptConsents } from './support/ui'
import { E2E_TAG } from './support/accounts'

// Live Streams for real: the host goes live from the Studio with a (fake) camera and mic, a member
// on a phone-size screen finds the stream, receives the host's video in the chosen shape, sends
// hearts, and both see the recap when the host ends it.
// Chrome's fake camera/mic stand in for real devices. The stream is tagged [E2E]; teardown deletes it.
const MEDIA = {
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
  permissions: ['camera', 'microphone'],
}
test.use({ storageState: 'e2e/.auth/admin.json', ...MEDIA })

// The frame has the same shape as the camera picture, so nothing is cropped (no zoom)
async function expectNoCrop(page: Page) {
  await expect.poll(() => page.getByTestId('stream-stage').evaluate(el => {
    const v = el.querySelector('video')!
    const r = el.getBoundingClientRect()
    return v.videoWidth > 0 ? Math.abs(r.width / r.height - v.videoWidth / v.videoHeight) / (v.videoWidth / v.videoHeight) : 1
  }), { timeout: 30_000, message: 'stage shape matches the camera picture' }).toBeLessThan(0.03)
}

async function videoIsPlaying(page: Page, selector: string) {
  await expect.poll(
    () => page.locator(selector).evaluate((v: HTMLVideoElement) => v.videoWidth > 0 && v.readyState >= 2).catch(() => false),
    { timeout: 60_000, message: `${selector} shows video` },
  ).toBe(true)
}

test('host goes live (vertical), a phone viewer watches and sends hearts, host ends with a recap', async ({ page, browser }) => {
  test.setTimeout(360_000)
  const title = `${E2E_TAG} Live stream test ${Date.now()}`

  // Studio: real preview and device checks
  await openAndSettle(page, '/live/studio')
  await page.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 10_000 }).catch(() => {})
  await acceptConsents(page)
  await expect(page.getByTestId('device-camera')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 })
  await expect(page.getByTestId('device-microphone')).toHaveAttribute('data-state', 'ready')
  await videoIsPlaying(page, '[data-testid="studio-preview"]')

  // Vertical (phone style): the preview frame becomes tall
  await acceptConsents(page) // terms dialogs can appear late
  await page.getByRole('radio', { name: /Vertical/ }).click()
  // (the camera restarts in the upright shape; the frame follows the real picture)
  await expect.poll(async () => { const f = await page.getByTestId('studio-frame').boundingBox(); return f!.height > f!.width }, { timeout: 30_000 }).toBe(true)

  // Go live
  await page.getByLabel('Stream Title *').fill(title)
  await page.getByRole('button', { name: /Workshop/ }).click()
  await page.getByRole('button', { name: 'Go Live' }).click()
  await page.waitForURL(/\/rooms\/[^/?]+$/, { timeout: 60_000, waitUntil: 'commit' })
  const roomId = new URL(page.url()).pathname.split('/').pop()!
  await expect(page.getByTestId('stream-stage')).toHaveAttribute('data-has-video', 'true', { timeout: 60_000 })
  await expect(page.getByTestId('stream-stage')).toHaveAttribute('data-orientation', 'vertical')
  await videoIsPlaying(page, '[data-testid="stream-stage"] video')
  await expectNoCrop(page)

  // Viewer on a phone-size screen
  const viewerContext = await browser.newContext({
    storageState: 'e2e/.auth/member.json',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    ...MEDIA,
  })
  const viewer = await viewerContext.newPage()
  try {
    // Finds it under Live Streams; old /live/{id} links open the stream
    await openAndSettle(viewer, '/live')
    await viewer.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 10_000 }).catch(() => {})
    await acceptConsents(viewer)
    await expect(viewer.getByText(title).first()).toBeVisible({ timeout: 60_000 })
    await viewer.goto(`/live/${roomId}`)
    await viewer.waitForURL(new RegExp(`/rooms/${roomId}$`), { timeout: 60_000, waitUntil: 'commit' })
    await acceptConsents(viewer)

    // The host's camera arrives over WebRTC, tall and within the phone's width
    const stage = viewer.getByTestId('stream-stage')
    await expect(stage).toHaveAttribute('data-has-video', 'true', { timeout: 90_000 })
    await expect(stage).toHaveAttribute('data-orientation', 'vertical')
    await videoIsPlaying(viewer, '[data-testid="stream-stage"] video')
    await expectNoCrop(viewer)
    const box = await stage.boundingBox()
    expect(box!.width).toBeLessThanOrEqual(390)
    expect(box!.height).toBeGreaterThan(box!.width)

    // Full screen on phones: no tab bar; the Leave button is not covered by anything
    await expect(viewer.getByTestId('mobile-tab-bar')).toHaveCount(0)
    const leave = viewer.getByRole('button', { name: 'Leave', exact: true })
    await expect(leave).toBeVisible()
    const uncovered = await leave.evaluate(el => {
      const r = el.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return !!hit && el.contains(hit)
    })
    expect(uncovered, 'Leave button is not covered').toBe(true)

    // The host sees the viewer
    await expect(page.getByTestId('stream-viewers')).toContainText('1 watching', { timeout: 60_000 })

    // Hearts: the viewer taps, the host's count goes up
    for (let i = 0; i < 3; i++) await stage.click({ position: { x: box!.width / 2, y: box!.height / 2 } })
    await expect(page.getByTestId('stream-likes')).toHaveText(/[1-9]/, { timeout: 30_000 })

    // Streams stay out of the Live Rooms list (checked in a second tab, the viewer stays in the stream)
    const listPage = await viewerContext.newPage()
    await openAndSettle(listPage, '/rooms')
    await expect(listPage.getByText(title)).toHaveCount(0)
    await listPage.close()

    // Host ends the stream → both see the recap
    await page.getByTestId('end-stream').click()
    await page.getByRole('button', { name: 'End stream' }).last().click()
    await expect(page.getByTestId('stream-recap')).toBeVisible({ timeout: 60_000 })
    await expect(page.getByTestId('stream-recap')).toContainText('Watched')
    await expect(viewer.getByText('Stream ended')).toBeVisible({ timeout: 60_000 })
  } finally {
    await viewerContext.close()
  }
})

// Android Chrome reads the camera request sideways (asking for tall returns wide). Simulate that
// browser: Vertical must still end up tall (the app notices and flips the request), never cropped.
test('Vertical gives a tall picture on a browser that reads camera requests sideways', async ({ page }) => {
  test.setTimeout(180_000)
  await page.addInitScript(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = (c?: MediaStreamConstraints) => {
      const v = c?.video
      if (v && typeof v === 'object' && v.width && v.height) {
        return original({ ...c, video: { ...v, width: v.height, height: v.width } })
      }
      return original(c)
    }
  })
  await openAndSettle(page, '/live/studio')
  await page.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 10_000 }).catch(() => {})
  await acceptConsents(page)
  await expect(page.getByTestId('device-camera')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 })
  await acceptConsents(page)
  for (const [shape, tall] of [['Vertical', true], ['Horizontal', false]] as const) {
    await page.getByRole('radio', { name: new RegExp(shape) }).click()
    await expect.poll(async () => {
      const f = await page.getByTestId('studio-frame').boundingBox()
      return f!.height > f!.width
    }, { timeout: 30_000, message: `${shape} frame shape` }).toBe(tall)
    // The frame matches the camera picture (no crop)
    const ratio = await page.getByTestId('studio-frame').evaluate(el => {
      const v = el.querySelector('video')!
      const r = el.getBoundingClientRect()
      return Math.abs(r.width / r.height - v.videoWidth / v.videoHeight)
    })
    expect(ratio).toBeLessThan(0.05)
  }
})
