- [x] **Phase 1: Cloud Storage & Database Activation**
  - [x] Update `Admin Asset Manager` to utilize Firebase Storage SDK (`uploadBytes`).
  - [x] Create Firestore composite index (`status`, `category`, `publishedAt`) in `firestore.indexes.json`.
  - [x] Add `NEXT_PUBLIC_APP_URL` variable to `.env.local` for absolute Open Graph routing.

- [x] **Phase 2: The Living Interface (Public Hub)**
  - [x] Convert static carousel on `src/app/discover/page.tsx` to dynamic feed using `getDiscoverContentAction`.
  - [x] Implement HTML5 `<video autoPlay muted loop playsInline>` background layer in the Hero section.
  - [x] Map live `thumbnailURL` data to the category grid to differentiate core pillars.
  - [x] Build & implement the client-side search/filter bar for `src/app/discover/[category]/page.tsx`.

- [x] **Phase 3: The Admin Integration**
  - [x] Add the `Discover Studio` link to `dashboard-nav.tsx` (Use `Compass` icon, protected by `Billing` role).

- [x] **Phase 4: Telemetry & Indexing**
  - [x] Inject Firebase Analytics logs (`logEvent`) for `discover_view` and `share_click`.
  - [x] Build the Next.js automated `src/app/sitemap.ts` to index all published Discover content.

- [x] **Phase 5: Steve Jobs Aesthetic Audit**
  - [x] Review all newly implemented features to ensure maximum use of whitespace, smooth performance, and identical high-end feel.
