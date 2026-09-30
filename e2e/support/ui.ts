import { expect, type Page } from '@playwright/test'

/** Sign in through the real login form, then clear any consent popups like a new user would. */
export async function signIn(page: Page, email: string, password: string) {
  await page.goto('/')
  await page.locator('#email').fill(email)
  await page.locator('#password').fill(password)
  await page.locator('button[type="submit"]').click()
  await page.waitForURL(/\/community/, { timeout: 60_000 })
  await acceptConsents(page)
}

/** Accept every required disclaimer: scroll each to the bottom, then click "I Agree". */
export async function acceptConsents(page: Page) {
  for (let i = 0; i < 10; i++) {
    const agree = page.getByRole('button', { name: 'I Agree' })
    const visible = await agree.isVisible({ timeout: 5_000 }).catch(() => false)
    if (!visible) return
    // "I Agree" stays disabled while the terms text loads and while the previous consent is
    // still saving (slow on a cold dev server), so keep scrolling until it unlocks or closes
    for (let attempt = 0; attempt < 60 && !(await agree.isEnabled().catch(() => true)); attempt++) {
      if (!(await agree.isVisible())) return
      await page.getByRole('dialog').evaluate((dialog) => {
        for (const el of Array.from(dialog.querySelectorAll<HTMLElement>('*'))) {
          if (el.scrollHeight > el.clientHeight + 2) {
            el.scrollTop = el.scrollHeight
            el.dispatchEvent(new Event('scroll', { bubbles: true }))
          }
        }
      }).catch(() => {})
      await page.waitForTimeout(500)
    }
    if (!(await agree.isVisible())) return
    await expect(agree).toBeEnabled({ timeout: 10_000 })
    await agree.click()
    await expect(agree).toBeHidden({ timeout: 15_000 }).catch(() => {})
  }
}

/** Collect uncaught browser errors so a test can fail on them. */
export function trackPageErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  return errors
}

/**
 * Open a page and let its data load. Don't wait for "networkidle": the app keeps live Firestore
 * and Realtime Database connections open, so the network never goes idle (that cost 60s/page).
 */
export async function openAndSettle(page: Page, path: string, settleMs = 5_000) {
  await page.goto(path, { waitUntil: 'load' })
  await page.waitForTimeout(settleMs)
}

/** A page is healthy when it rendered, shows no Next.js error screen, and threw nothing. */
export async function expectHealthy(page: Page, errors: string[]) {
  await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error|Runtime Error/i)
  await expect(page.getByText('Permission denied.', { exact: false })).toHaveCount(0)
  expect(errors, `Uncaught browser errors on ${page.url()}`).toEqual([])
}
