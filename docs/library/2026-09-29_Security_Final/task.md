# Task List: Security Sweep — Final Scan Findings

Stage 2, step 6. After the module sweeps, an automated scan of **every** `'use server'` export
(single- and double-quoted directives) found exposures outside `src/app/actions/`. Branch
`sep29-security-final` (stacked on `sep29-security-content` / PR #153).

## Fixed
| Severity | Where | Was | Now |
|---|---|---|---|
| 🔴 | `ai/flows/set-user-role.ts` (Shop roles) | Trusted a browser-sent `requestingUserId`; also only accepted lowercase `'admin'` | Main-app Admin verified via token; `requestingUserId` = caller |
| 🔴 | `lib/security/threat-response.ts` | Public: **lock/unlock any account, revoke sessions, alert admins** | Server-internal (no `'use server'`) |
| 🔴 | `lib/security/security-logger.ts` | Public: write **fake audit-log entries** | Server-internal |
| 🔴 | `app/admin/orders/actions.ts` | Public **ShipStation rates/labels (cost money)** | `Shop.edit` |
| 🟠 | AI flows: knowledge base, chatbot, product descriptions | Public paid-AI calls | Admin / signed-in / `Shop.edit` |
| 🟠 | AI flows: farming advice, user-activity analysis (writes users), post summaries | Public | Server-internal |
| 🟠 | AI Consultant / AI Summary form actions | Public paid AI | `AI.view` (token via `withIdToken`) |
| 🟠 | User analysis / re-engagement / security analysis | Public AI + user data | `UserAnalysis` / `Engagement` / `SecurityCenter` |
| 🟠 | `getReportsAction` | Public moderation reports | `Moderation.view` |

## 🔴 Server-rendered admin pages leaked data (found by the build + QA agent)
These pages were **server components that fetched private data without any server-side auth**
(the dashboard's role guard only runs in the browser). Several were even **pre-rendered at
build time**, so the data sat in a static page served to anyone.
- **`/users`: confirmed live, an anonymous request returned HTML with 6 users' email
  addresses.** Now a client page loading through `listUsersForAdminAction` (`Users.view`). It
  reloads when the users collection changes, so add/edit/delete still refresh the list.
- `/users/[id]` (full profile: email, farm, advisor): now `getUserProfileForAdminAction`
  (`CRM.view`, Admin + Advisor).
- `/community/reports` (moderation reports): now loads in the browser with `Moderation.view`.
  Timestamps are serialized as plain objects.
- `/media` (Storage bucket file list): now `getStorageDiagnosticsAction` (`Media.view`) with
  server-only `lib/storage/diagnostics.ts`.
- **Regression test:** `e2e/public.spec.ts` asserts that anonymous HTML of these pages contains
  no email addresses.

## Verified false positives (already protected by local helpers)
`disclaimer-actions` (`verifyAdmin`), `billing-actions` (`verifyAdmin`), Magic Drop `lib/firebase/access.ts` (`verifyAdmin`).

## Deliberately public (reads / pre-auth)
Topic/pest/plan/content listings, published Discover content, room/stream listings, contact
form, guided-tour counter, login audit logging (pre-auth).
- `logLoginFailureAction` can't disable accounts (no user id reaches `lockAccount`), but it can
  be spammed to flood the audit log. Add shared rate limiting (Stage 2 item).

## Result
Rescan after fixes: **no unexpected unguarded server actions remain.**
