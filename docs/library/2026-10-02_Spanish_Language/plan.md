# Spanish (Latin American) — Plan (2026-10-02)

> **Owner:** many future customers speak only Spanish. The menus, screens, videos and AI agent
> content are all English. Integrate Latin American Spanish across the app.

## Starting point
No i18n at all: English text is hard-coded in ~200 screen files, `<html lang="en">`, agent prompts
write English. Library documents already carry a `language` field.

## Decisions locked with the owner
| Question | Decision |
|---|---|
| How the language is chosen | **The person chooses; nothing switches by itself** (owner: "I don't want the auto switcher to change my language"). Settings → Theme & Language has Language (English/Español) and "Posts in other languages" (Translate button / automatic / never). A device set to Spanish only gets a **one-time suggestion** in Spanish (accept or "No, gracias", both remembered). Saved in the `NEXT_LOCALE` cookie and the profile (`preferredLanguage`, `translationMode`); the profile wins on a new device |
| Spanish text quality | **AI drafts, owner reviews** on a page listing every English/Spanish pair; corrections go live without a deploy |
| Posts/comments in the other language | **Translate button** (AI once, saved; the original stays) |
| Library | **next-intl** approved (v4, supports Next 16 / React 19) |

Spanish variant: neutral Latin American ("tú", no "vosotros"; "computadora", "celular").

## How it works
- next-intl **without URL prefixes** (no `/es/...` routes, so no routing changes): the locale comes
  only from the `NEXT_LOCALE` cookie, else English. Missing Spanish lines fall back to English.
- Text lives in `messages/en.json` and `messages/es.json`, grouped by area (`nav`, `pwa`, …).
- Owner corrections are stored in Firestore `translation_overrides/{locale}` (Admin SDK only)
  and merged over the file at request time (cached ~1 min).

## Phases (each ships on its own)
1. **Foundation** (this PR): library, locale detection, switcher, `<html lang>`, the app shell
   (sidebar, phone tab bar, header, install/offline/update banners), agents answer in the
   member's language, the owner review page.
2. **Main screens:** Community, Live Rooms/Streams + Studio, Academy, Career Advisor, Members,
   Profile, login/sign-up.
3. **Everything else** (admin screens last) + emails/notifications.
4. **Content:** Translate button on posts/comments; language label + filter for courses/videos;
   agents post in the community's language; brand default language in Branding.
