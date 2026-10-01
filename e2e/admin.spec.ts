import { test, expect } from '@playwright/test'
import { trackPageErrors, expectHealthy, openAndSettle, acceptConsents } from './support/ui'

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

// AI Agents dashboard: every agent has a card with a "Run now" switch and button; the advisor also has a member-chat switch.
// (Agents are not run here: runs use the paid AI model and post to the live community.)
test('admin sees the AI agents dashboard', async ({ page }) => {
  test.setTimeout(180_000)
  await openAndSettle(page, '/admin/agents')
  await page.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 15_000 }).catch(() => {})
  await acceptConsents(page)
  for (const id of ['community', 'liveroom', 'recruiting', 'academy', 'tester']) {
    const card = page.getByTestId(`agent-card-${id}`)
    await expect(card).toBeVisible({ timeout: 60_000 })
    await expect(card.getByRole('switch', { name: /Run now for/ })).toBeVisible()
    await expect(card.getByRole('button', { name: /Run now/ })).toBeVisible()
  }
  await expect(page.getByTestId('agent-card-recruiting').getByRole('switch', { name: /Member chat with/ })).toBeVisible()
})
