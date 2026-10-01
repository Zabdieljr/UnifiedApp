# Installed Mobile App (PWA) — Tasks

Legend: `[x]` done · `[~]` in progress · `[ ]` todo · `[?]` waiting on the owner

## Build
- [x] Fix sideways overflow with large phone fonts (shell, header, main `min-w-0`; `body overflow-x: clip`)
- [x] Bottom tab bar on phones (Community, Live, Academy, Advisor, Menu) with haptic tap
- [x] Sticky, notch-safe phone header with the brand logo
- [x] Manifest from the brand + home-screen shortcuts
- [x] Generated app icons (standard + maskable) from the brand logo
- [x] iPhone/iPad home-screen metadata, brand status-bar color
- [x] Install banner (Android one-tap, iOS steps), 14-day dismiss
- [x] Offline banner + offline screen (service worker, network-first, no JS/CSS caching)
- [x] Unread badge on the app icon
- [x] Career Advisor header wraps on phones
- [x] Live Rooms: filter tabs scroll in their own row; room cards shrink and wrap
- [x] Support chat button sits above the tab bar

## Verify
- [x] `e2e/mobile.spec.ts`: 5 pages fit 360px at 100% and 150% text; manifest/icons/sw/offline served
- [x] typecheck · lint (no new warnings) · unit 60/60 · build
- [x] Full E2E suite 63/63 (also fixed the Career Advisor test to accept "offline")
- [x] PR #167 + CI green

## Owner
- [x] Merged #167 (c68b12b); live manifest, icons, sw and offline page verified
- [ ] After deploy: delete the old home-screen shortcut, then reinstall from Chrome (⋮ → Install app)
