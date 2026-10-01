# Installed Mobile App (PWA) — Walkthrough (2026-09-30)

> **Owner's request:** the app installed on an Android phone looked "huge" (desktop layout
> squeezed onto a phone). Make it feel like a real phone app, and "be super creative and techy".
> This follows the 2.0 decision: installable web app first, native store apps later.

## What was wrong
1. **Sideways overflow with large system fonts.** Recent Android Chrome versions apply the phone's
   font-size setting to web pages. The header search box and the content column couldn't shrink
   below their natural width, so at 150% text the Community page was 1,287px wide on a 360px
   phone. Fix: `min-w-0` on the shell, header and main, plus `overflow-x: clip` on `body` as a
   safety net.
2. **No web app manifest**, so the phone created a plain shortcut (orange "S" icon, no splash).
3. **No phone layout:** the desktop sidebar was hidden behind a menu button.

## What was built
| Feature | Where |
|---|---|
| **Bottom tab bar** (Community, Live, Academy, Advisor, Menu), phone-only, active highlight, haptic tap (Android), safe-area aware | `src/components/mobile/mobile-tab-bar.tsx` |
| **Sticky app header** on phones (brand logo, cart, notifications, profile), notch-safe | `src/app/(dashboard)/layout.tsx` |
| **Manifest from the brand** (name, colors, start page `/community`, standalone, portrait) and **home-screen shortcuts** (long-press icon: Career Advisor, Live Rooms, Academy, Messages) | `src/app/manifest.ts` |
| **Generated app icons** from the brand logo (96/180/192/512, plus maskable for Android adaptive icons) | `src/app/app-icon/[size]/route.tsx` |
| **iPhone/iPad** home-screen support (apple-touch-icon, full-screen web app) and **status-bar color** from the brand | `src/app/layout.tsx` (`generateMetadata`, `generateViewport`) |
| **Install banner:** one-tap "Install" on Android; Share → Add to Home Screen steps on iPhone/iPad. Dismiss hides it for 14 days | `src/components/pwa/pwa-provider.tsx` |
| **Offline banner** ("You're offline. Reconnecting…" / "Back online") | same |
| **Offline screen** for page loads without a connection (auto-reloads when back online) | `public/sw.js`, `public/offline.html` |
| **Unread badge on the app icon** (Badging API) | `src/components/pwa/app-badge-sync.tsx` |
| Installed-app polish: no horizontal bounce, no accidental text selection on UI chrome | `src/app/globals.css` |

**Service worker safety:** it handles only page navigations, network first. It never caches JS
or CSS, so deploys reach installed apps immediately (`/sw.js` is served `no-cache`).

**White-label:** name, colors, icon and status bar all come from Branding, so every brand
installs as its own app.

## How to (re)install on a phone
- **Android (Chrome):** open the site; tap **Install** in the banner, or ⋮ → **Install app**. If
  the old shortcut is on the home screen, delete it first so the new icon and splash appear.
- **iPhone/iPad (Safari):** Share → **Add to Home Screen**.

## Tests
`e2e/mobile.spec.ts`: at 360px wide with 100% and 150% text, `/community`, `/academy`, `/rooms`,
`/career-advisor` and `/members` fit the width and show the tab bar. The manifest, icons, service
worker and offline page are served.

## Ideas for next
- Share into the app (share a photo or link from another app → new post): the manifest
  `share_target`
- Push notifications (new message, live room starting): needs Firebase Cloud Messaging
- Pull-to-refresh on the feed; swipe between tabs

## Updates without reinstalling (2026-10-01)
The installed app is the website in its own window, so **every deploy reaches installed apps
automatically**; nobody reinstalls. The service worker never caches the app's code (JS/CSS).
The catch: a phone often keeps the app open in the background, still running the version it
loaded. So:
- Each build gets a unique stamp (`NEXT_PUBLIC_APP_VERSION` in `next.config.mjs`).
- `GET /api/version` returns the live stamp (`src/app/api/version/route.ts`, `no-store`).
- `src/components/pwa/update-notice.tsx` (root layout) checks when the app comes back on screen,
  when the connection returns, and every 15 minutes. If the live stamp differs, it shows
  "A new version of {brand} is ready" with **Update** (refreshes the service worker, then
  reloads). "Later" hides it until the next new version.
- Test: `e2e/mobile.spec.ts` "new version notice appears when the app is updated".

What does **not** update by itself: on **iPhone/iPad**, the home-screen icon and name are fixed
when the app is added; changing them needs a re-add. **Android** Chrome refreshes the icon and
name from the manifest by itself (it can take a day). Desktop Chrome/Edge also update on their own.
- **Old tab after a deploy** (2026-10-01): the owner's open admin tab failed with "Server Action …
  was not found on the server" (each build renames server actions). The notice now also appears
  right away when that error happens. The build stamp is set once per build (the config is loaded
  by several build processes). Next's `deploymentId` was tried and rejected: `next start` re-reads
  the config, so the runtime ID differed from the build's and every navigation would hard-reload.
