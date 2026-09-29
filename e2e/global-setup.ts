import { chromium, type FullConfig } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { createAccounts } from './support/accounts'
import { signIn } from './support/ui'

// Creates the temporary accounts, signs each in once through the real login page, and saves the
// signed-in browser state (Firebase keeps auth in IndexedDB, so indexedDB: true is required).
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL as string
  mkdirSync('e2e/.auth', { recursive: true })
  const accounts = await createAccounts()
  const browser = await chromium.launch()
  try {
    for (const a of accounts) {
      const context = await browser.newContext({ baseURL })
      const page = await context.newPage()
      await signIn(page, a.email, a.password)
      await context.storageState({ path: a.storageState, indexedDB: true })
      await context.close()
    }
  } finally {
    await browser.close()
  }
}
