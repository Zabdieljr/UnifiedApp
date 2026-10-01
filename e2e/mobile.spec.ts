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

// After a deploy, open or installed apps offer a one-tap update (no reinstall needed)
test('new version notice appears when the app is updated', async ({ page, request }) => {
  test.setTimeout(180_000)
  const current = await (await request.get('/api/version')).json()
  expect(current.version, 'build version stamp').toBeTruthy()
  await openAndSettle(page, '/community')
  await page.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 8_000 }).catch(() => {})
  await acceptConsents(page)
  await expect(page.getByTestId('app-update-banner')).toHaveCount(0)
  // Pretend a new deploy went live, then bring the app back to the screen
  await page.route('**/api/version', route => route.fulfill({ json: { version: 'e2e-newer-build' } }))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  const banner = page.getByTestId('app-update-banner')
  await expect(banner).toBeVisible({ timeout: 15_000 })
  await expect(banner.getByRole('button', { name: 'Update' })).toBeVisible()
})

// An old page calling a server action the new deploy no longer has: offer the update right away
test('update notice appears when the page is older than the server', async ({ page }) => {
  test.setTimeout(180_000)
  await openAndSettle(page, '/community')
  await page.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 8_000 }).catch(() => {})
  await acceptConsents(page)
  await expect(page.getByTestId('app-update-banner')).toHaveCount(0)
  await page.evaluate(() => {
    const err = new Error('Server Action "40359d39" was not found on the server.')
    err.name = 'UnrecognizedActionError'
    window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection', { promise: Promise.resolve(), reason: err }))
  })
  await expect(page.getByTestId('app-update-banner')).toBeVisible({ timeout: 15_000 })
})
