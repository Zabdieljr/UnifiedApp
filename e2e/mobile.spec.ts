import { test, expect } from '@playwright/test'
import { openAndSettle, acceptConsents } from './support/ui'

// Phones: every main screen fits the width (no sideways scrolling), even with a large system
// font, and the bottom tab bar is there.
test.use({ storageState: 'e2e/.auth/member.json', viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true })

for (const path of ['/community', '/academy', '/rooms', '/career-advisor', '/members']) {
  test(`phone layout fits: ${path}`, async ({ page }) => {
    test.setTimeout(180_000)
    await openAndSettle(page, path)
    await page.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 8_000 }).catch(() => {})
    await acceptConsents(page)
    await expect(page.getByTestId('mobile-tab-bar')).toBeVisible({ timeout: 60_000 })
    for (const scale of ['100%', '150%']) {
      await page.addStyleTag({ content: `html { font-size: ${scale} !important }` })
      await page.waitForTimeout(500)
      const { vw, sw } = await page.evaluate(() => ({ vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth }))
      expect(sw, `page width at ${scale} text`).toBeLessThanOrEqual(vw + 1)
    }
  })
}

test('installable app: manifest and icons', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest')
  expect(res.ok()).toBeTruthy()
  const manifest = await res.json()
  expect(manifest.display).toBe('standalone')
  expect(manifest.start_url).toBe('/community')
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2)
  for (const icon of manifest.icons.slice(0, 2)) {
    const img = await request.get(icon.src)
    expect(img.ok(), icon.src).toBeTruthy()
    expect(img.headers()['content-type']).toContain('image/png')
  }
  expect((await request.get('/sw.js')).ok()).toBeTruthy()
  expect((await request.get('/offline.html')).ok()).toBeTruthy()
})
