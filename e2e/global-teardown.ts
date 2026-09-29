import { rmSync } from 'node:fs'
import { cleanup } from './support/accounts'

// Always remove the temporary accounts, their saved sessions, and anything tagged [E2E].
export default async function globalTeardown() {
  await cleanup()
  rmSync('e2e/.auth', { recursive: true, force: true })
}
