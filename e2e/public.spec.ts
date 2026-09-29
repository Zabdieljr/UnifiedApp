import { test, expect } from '@playwright/test'

// Signed-out requests must never receive private data in the server-rendered HTML.
// Regression guard: /users used to be pre-rendered with the full user list (emails included).
test.use({ storageState: { cookies: [], origins: [] } })

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g

for (const path of ['/users', '/users/some-user-id', '/community/reports', '/media']) {
  test(`anonymous HTML of ${path} contains no email addresses`, async ({ request }) => {
    const res = await request.get(path)
    const html = await res.text()
    const emails = (html.match(EMAIL) ?? []).filter(e => !/\.(png|jpe?g|svg|webp|gif)$/i.test(e))
    expect(emails, `${path} leaked: ${emails.slice(0, 3).join(', ')}`).toEqual([])
  })
}
