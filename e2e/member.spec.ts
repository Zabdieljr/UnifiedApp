import { test, expect } from '@playwright/test'
import { trackPageErrors, expectHealthy, openAndSettle, acceptConsents } from './support/ui'

// A regular member: every everyday screen loads cleanly; admin screens are refused.
test.use({ storageState: 'e2e/.auth/member.json' })

const MEMBER_PAGES = [
  '/community',
  '/members',
  '/rooms',
  '/academy',
  '/shop',
  '/credits',
  '/subscription',
  '/bookmarks',
  '/notifications',
  '/messages',
  '/video-consultations',
  '/discover',
  '/moon-phase',
  '/pest-identification',
  '/ai-consultant',
  '/ai-summary',
  '/settings',
  '/orders',
]

for (const path of MEMBER_PAGES) {
  test(`member can open ${path}`, async ({ page }) => {
    const errors = trackPageErrors(page)
    await openAndSettle(page, path)
    await expect(page.getByText('Access Denied')).toHaveCount(0)
    await expectHealthy(page, errors)
  })
}

const ADMIN_ONLY = ['/users', '/users/roles', '/subscription/studio', '/admin/billing']

for (const path of ADMIN_ONLY) {
  test(`member is refused ${path}`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByText('Access Denied')).toBeVisible({ timeout: 60_000 })
  })
}

// Library: the file link is fetched only after the server checks access (short-lived link).
test('member can open a library document in the reader', async ({ page }) => {
  test.setTimeout(240_000) // first visit accepts two library consents, which save slowly on a cold dev server
  const errors = trackPageErrors(page)
  await openAndSettle(page, '/academy/library')
  // The library asks new members to accept its terms; that dialog can appear a few seconds late
  await page.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 15_000 }).catch(() => {})
  await acceptConsents(page)
  const card = page.locator('a[href^="/academy/library/"]:not([href*="/studio"])').first()
  await card.waitFor({ timeout: 60_000 }).catch(() => {})
  test.skip((await card.count()) === 0, 'no library documents in this environment')
  await card.click()
  await page.getByRole('button', { name: /Start Reading/ }).first().click()
  await expect(page.getByRole('button', { name: /Close/ })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText('Cannot open document')).toHaveCount(0)
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 60_000 })
  await expectHealthy(page, errors)
})
