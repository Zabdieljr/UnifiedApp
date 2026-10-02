import { test, expect, type Page } from '@playwright/test'
import { openAndSettle, acceptConsents } from './support/ui'

// English / Spanish. Nothing switches by itself: the member chooses in Settings (saved to their
// profile), a Spanish device only gets a one-time suggestion, and the owner can correct any
// Spanish line on the review page. Every test puts things back to English.

// Terms dialogs can pop up late on the test accounts; accept them and retry the click
async function clickPastConsents(page: Page, target: ReturnType<Page['getByRole']>) {
  for (let i = 0; i < 5; i++) {
    await acceptConsents(page)
    try {
      await target.click({ timeout: 10_000 })
      return
    } catch { /* a dialog was in the way */ }
  }
  await target.click()
}

async function chooseLanguage(page: Page, name: 'English' | 'Español') {
  await openAndSettle(page, '/settings')
  await page.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 8_000 }).catch(() => {})
  await acceptConsents(page)
  await clickPastConsents(page, page.getByRole('tab', { name: /Theme|Tema/ }))
  const card = page.getByTestId('language-settings')
  await expect(card).toBeVisible({ timeout: 60_000 })
  await card.getByText(name, { exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', name === 'Español' ? 'es' : 'en', { timeout: 30_000 })
}

test.describe('member language', () => {
  test.use({ storageState: 'e2e/.auth/member.json' })

  test('member switches to Spanish in Settings and back', async ({ page }) => {
    test.setTimeout(240_000)
    try {
      await chooseLanguage(page, 'Español')
      // The app frame and the advisor speak Spanish
      await openAndSettle(page, '/career-advisor')
      await acceptConsents(page)
      await expect(page.getByRole('heading', { name: 'Asesor de carrera' })).toBeVisible({ timeout: 60_000 })
      await expect(page.getByRole('link', { name: 'Comunidad' }).first()).toBeVisible()
      // Inside the pages too: Community and Live Rooms
      await openAndSettle(page, '/community')
      await acceptConsents(page)
      await expect(page.getByRole('heading', { name: /Centro de la comunidad/ })).toBeVisible({ timeout: 60_000 })
      await expect(page.getByPlaceholder('Buscar publicaciones, autores, temas...')).toBeVisible()
      await openAndSettle(page, '/rooms')
      await acceptConsents(page)
      await expect(page.getByRole('heading', { name: 'Salas en vivo' })).toBeVisible({ timeout: 60_000 })
      await expect(page.getByPlaceholder('Buscar salas...')).toBeVisible()
      // Academy, Members and the Streaming Studio
      await openAndSettle(page, '/academy')
      await acceptConsents(page)
      await expect(page.getByText('Domina tu oficio.')).toBeVisible({ timeout: 60_000 })
      await openAndSettle(page, '/members')
      await acceptConsents(page)
      await expect(page.getByRole('heading', { name: 'Directorio de miembros' })).toBeVisible({ timeout: 60_000 })
      await openAndSettle(page, '/live')
      await acceptConsents(page)
      await expect(page.getByRole('heading', { name: 'Transmisiones en vivo' })).toBeVisible({ timeout: 60_000 })
      // Translation preference is saved
      await openAndSettle(page, '/settings')
      await acceptConsents(page)
      await clickPastConsents(page, page.getByRole('tab', { name: /Theme|Tema/ }))
      await page.getByTestId('language-settings').getByText('Traducir automáticamente').click()
      await expect(page.getByText('Guardado').first()).toBeVisible({ timeout: 30_000 })
      await page.getByTestId('language-settings').getByText('Mostrar un botón Traducir').click()
    } finally {
      await chooseLanguage(page, 'English')
    }
    await openAndSettle(page, '/career-advisor')
    await expect(page.getByRole('heading', { name: 'Career Advisor' })).toBeVisible({ timeout: 60_000 })
  })
})

test.describe('Spanish device', () => {
  test.use({ storageState: { cookies: [], origins: [] }, locale: 'es-MX' })

  test('a Spanish phone gets a one-time suggestion; nothing switches by itself', async ({ page }) => {
    test.setTimeout(180_000)
    await openAndSettle(page, '/login')
    // Still English until they choose
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    const suggestion = page.getByTestId('language-suggestion')
    await expect(suggestion).toBeVisible({ timeout: 30_000 })
    await expect(suggestion).toContainText('Esta app también está en español')
    // "No, gracias" is remembered
    await suggestion.getByRole('button', { name: 'No, gracias' }).first().click()
    await expect(suggestion).toHaveCount(0)
    await page.reload()
    await page.waitForTimeout(3_000)
    await expect(page.getByTestId('language-suggestion')).toHaveCount(0)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })

  test('accepting the suggestion switches to Spanish', async ({ page }) => {
    test.setTimeout(180_000)
    await openAndSettle(page, '/login')
    const suggestion = page.getByTestId('language-suggestion')
    await expect(suggestion).toBeVisible({ timeout: 30_000 })
    await suggestion.getByRole('button', { name: 'Cambiar a español' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'es', { timeout: 30_000 })
  })
})

test.describe('owner review', () => {
  test.use({ storageState: 'e2e/.auth/admin.json' })

  test('admin corrects a Spanish line and it shows in the app, then undoes it', async ({ page, context }) => {
    test.setTimeout(240_000)
    await openAndSettle(page, '/admin/translations')
    await page.getByRole('button', { name: 'I Agree' }).waitFor({ timeout: 8_000 }).catch(() => {})
    await acceptConsents(page)
    await page.getByPlaceholder('Search a word…').fill('tabs.menu')
    const row = page.getByTestId('translation-row').filter({ hasText: 'tabs.menu' })
    await expect(row).toBeVisible({ timeout: 60_000 })
    const box = row.getByRole('textbox')
    await expect(box).toHaveValue('Menú')
    try {
      await box.fill('Menú E2E')
      await row.getByRole('button', { name: 'Save' }).click()
      await expect(row.getByText('Corrected')).toBeVisible({ timeout: 30_000 })
      // In Spanish, the phone tab bar uses the corrected word
      await context.addCookies([{ name: 'NEXT_LOCALE', value: 'es', url: 'http://localhost:3000' }])
      const phone = await context.newPage()
      await phone.setViewportSize({ width: 390, height: 844 })
      await openAndSettle(phone, '/community')
      await acceptConsents(phone)
      await expect(phone.getByTestId('mobile-tab-bar')).toContainText('Menú E2E', { timeout: 60_000 })
      await phone.close()
    } finally {
      await context.addCookies([{ name: 'NEXT_LOCALE', value: 'en', url: 'http://localhost:3000' }])
      await page.reload()
      await acceptConsents(page)
      await page.getByPlaceholder('Search a word…').fill('tabs.menu')
      const again = page.getByTestId('translation-row').filter({ hasText: 'tabs.menu' })
      await again.getByRole('button', { name: 'Undo correction' }).click({ timeout: 60_000 }).catch(() => {})
      await expect(again.getByRole('textbox')).toHaveValue('Menú', { timeout: 30_000 })
    }
  })
})
