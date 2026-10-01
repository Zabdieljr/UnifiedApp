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

// Career Advisor: members can open the AI advisor chat (no question sent: that uses the paid AI)
test('member can open the Career Advisor chat', async ({ page }) => {
  test.setTimeout(180_000)
  await openAndSettle(page, '/career-advisor')
  await page.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 10_000 }).catch(() => {})
  await acceptConsents(page)
  await expect(page.getByRole('heading', { name: 'Career Advisor' })).toBeVisible({ timeout: 60_000 })
  // Either the question counter (advisor on) or the offline notice (advisor off)
  await expect(page.getByTestId('agent-chat-remaining').or(page.getByText('The advisor is offline right now')).first()).toBeVisible({ timeout: 60_000 })
})
