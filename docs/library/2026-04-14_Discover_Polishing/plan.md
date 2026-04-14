# Objective: The Discover Hub — Phase II "Polish & Activation"

## Goal
The foundational architecture for the dual-sided Discover Hub and Content Studio is complete. However, great products are not just "built"—they are polished to absolute perfection. Like the final fitting of a bespoke suit, this phase connects the raw UI to the actual live data endpoints, wires up the telemetry, and infuses life into the interface. 

We will execute the 10 critical suggestions identified to activate the hub, focusing intensely on performance, SEO, observability, and media persistence.

## Proposed Architecture Plan

### 1. The Living Media (Dynamic Data & Video)
*The hub must feel alive, continuously pulling the newest content.*
- **Live Landing Page Feed:** We will replace the static placeholder carousel in `src/app/discover/page.tsx` with a dynamic feed utilizing `getDiscoverContentAction({ status: 'published' })` to surface the 3 most recent entries.
- **The Cinematic Hero Video:** We will drop in a native HTML5 `<video autoPlay muted loop playsInline>` layer behind the animated gradient mesh in the discover hero section.
- **Dynamic Category Pillars:** We will map the `CategoryCard` thumbnail props to the incoming live data, visually distinguishing the five core pillars rather than relying on generic placeholders.

### 2. The Cloud Infrastructure (Storage & Routing)
*The Content Studio must be a true operational command center.*
- **Firebase Storage Integration:** The Asset Manager will be physically wired to Firebase Storage utilizing `uploadBytes()`. Once a file is uploaded, its permanent download URL will be extracted and automatically attached to the content payload.
- **Admin Navigation Bridge:** We will inject a direct navigation link into the `dashboard-nav.tsx` sidebar, locking it strictly behind the `Billing` RBAC permission and using the sleek `Compass` icon, ensuring admins have a 1-click path to the Studio.
- **Firestore Composite Indexes:** We will update `firestore.indexes.json` (or use the Firebase Console) to build a composite index for `status DESC, category DESC, publishedAt DESC` to ensure lightning-fast category queries.

### 3. The Navigation & Distribution Engine
*Users must find exactly what they want instantly, and search engines must index it perfectly.*
- **Client-Side Filtering & Search:** We will build an ultra-fast, client-side search and tag-filtering bar onto the category index page (`src/app/discover/[category]/page.tsx`).
- **SEO Automator (Sitemap):** We will build an automated Next.js `sitemap.ts` file that queries all `published` content and generates a real-time `sitemap.xml` so Apple and Google can catalog every tutorial immediately.
- **Environment Context:** We will properly configure `NEXT_PUBLIC_APP_URL` in `.env.local` ensuring that all Open Graph share cards link correctly to our absolute production domains.

### 4. The Telemetry Layer (Analytics)
*We must measure intent.*
- **Event Logging:** We will inject Firebase `logEvent` calls for `discover_view` (tracking which tutorials receive eyeballs) and `share_click` (tracking which network is driving viral loop conversions).

## Verification Plan
1. **End-to-End Test:** Upload a video asset via the Studio -> Verify it appears in Firebase Space -> Verify it renders on the Public Hub -> Verify the social share button generates a valid link -> Verify the View Analytics log fires.
2. **SEO Audit:** Validate `sitemap.xml` output. Ensure `NEXT_PUBLIC_APP_URL` is parsed by Facebook Debugger.
