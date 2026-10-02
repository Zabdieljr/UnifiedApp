# Spanish — Tasks
Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on the owner

## Phase 1: Foundation
- [x] next-intl v4 (owner approved), cookie-only locale, English fallback, `<html lang>`
- [x] Settings → Theme & Language: language + translation preference (saved to profile)
- [x] One-time Spanish suggestion for Spanish devices (never switches by itself)
- [x] Profile language follows the member to other devices (`LocaleSync`)
- [x] Translated: side menu, phone tabs, header search, install/offline/update notices, Career Advisor
- [x] Journey answers in the member's language
- [x] Owner review page `/admin/translations` (corrections live in ~1 min, Firestore `translation_overrides/es`)
- [x] E2E `e2e/language.spec.ts` (4 tests)
- [x] Full checks: lint · unit 67/67 · build · E2E 71/71
- [?] Owner: review the Spanish at Settings → Theme & Language → "Review Spanish translations"

## Phase 2: Main screens
- [x] Batch 1: Community (page, composer, post card, comments, post dialogs, report, bookmark, author card, topics, trending, Academy/Shop spotlights) · Live Rooms list + room cards + Start a Room · floating help menu · account menu + online status · side menu Settings. Shared words in `common`; dates in Spanish (`src/i18n/dates.ts`)
- [x] Batch 2: inside a room/stream (header, chat, controls, people, stream picture + hearts, end dialog, recap, board, polls, recommendations, invite/remove, join requests, moderation log, present, branding, stage, whiteboard) · Live Streams list + cards + Studio · Academy (main, course page, player, reviews, notes, certificate) · Members (directory, filters, cards, spotlight, people you may know, quick intro) · Profile. Recommendation note made neutral (was "not medical advice")
- [ ] Academy: My Learning + Document Library pages
- [ ] Batch 3: login / sign-up / onboarding, consent dialogs, remaining toasts

## Phase 3: Everything else
- [ ] Admin screens · emails and notifications

## Phase 4: Content
- [ ] Translate button / auto-translate on posts and comments (uses `translationMode`)
- [ ] Language label + filter for courses, videos, library
- [ ] Agents post in the community's language · brand default language in Branding
