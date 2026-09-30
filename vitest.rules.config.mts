import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

// Security-rules tests. They need the Firebase emulators, so they run only via
// `npm run test:rules` (which starts the emulators) and not in `npm test`.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['rules-tests/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 60000,
  },
})
