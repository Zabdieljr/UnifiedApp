import { test, expect } from '@playwright/test'
import { trackPageErrors, expectHealthy, openAndSettle } from './support/ui'

// An Admin: the admin screens load, and their server actions accept the verified Admin
// (a "Permission denied." toast would mean the ID-token plumbing is broken).
test.use({ storageState: 'e2e/.auth/admin.json' })

const ADMIN_PAGES = [
  '/users',
  '/users/roles',
  '/subscription/studio',
  '/subscription/studio/settings',
  '/admin/settings',
  '/admin/billing',
  '/academy/library/studio',
  '/analytics',
  '/crm',
  '/admin/support',
  '/admin/investors',
  '/admin/discover-studio',
  '/users/security',
  '/topics',
  '/contents',
  '/pests',
  '/media',
  '/sponsors',
  '/users/analysis',
  '/users/engagement',
  '/community/reports',
  '/shop/admin',
  '/shop/admin/orders',
  '/consultations',
  '/orders',
]

for (const path of ADMIN_PAGES) {
  test(`admin can open ${path}`, async ({ page }) => {
    const errors = trackPageErrors(page)
    await openAndSettle(page, path)
    await expect(page.getByText('Access Denied')).toHaveCount(0)
    await expectHealthy(page, errors)
  })
}

test('admin sees the user list including the test member', async ({ page }) => {
  await page.goto('/users')
  await expect(page.getByText('e2e-member@beza-e2e.test')).toBeVisible({ timeout: 60_000 })
})
