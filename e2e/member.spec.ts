import { test, expect } from '@playwright/test'
import { trackPageErrors, expectHealthy, openAndSettle } from './support/ui'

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

// Industry packs: the Agriculture pack is off for this brand, so its pages and links are hidden.
const AGRICULTURE_PAGES = ['/pests', '/pest-identification', '/moon-phase', '/ai-consultant']

for (const path of AGRICULTURE_PAGES) {
  test(`agriculture page ${path} is switched off`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByText('Feature not enabled')).toBeVisible({ timeout: 60_000 })
  })
}

test('sidebar shows no agriculture links', async ({ page }) => {
  await openAndSettle(page, '/community')
  for (const label of ['Pests', 'Pest ID', 'Moon Phase', 'AI Consultant']) {
    await expect(page.getByRole('link', { name: label, exact: true })).toHaveCount(0)
  }
})
