- [x] **Phase 1: Foundation & Setup (Public Hub)**
  - [x] Implement `src/app/discover/layout.tsx` for standalone public sub-navigation.
  - [x] Implement Main Landing Page `src/app/discover/page.tsx` with hero video banner.
  - [x] Modify `src/app/page.tsx` (Root Login/Landing) to include a "Discover the App" entrance link.

- [x] **Phase 2: Foundation & Setup (Admin Content Studio)**
  - [x] Implement `src/app/(dashboard)/admin/discover-studio/page.tsx` behind RBAC (Admin-only).
  - [x] Build the "Content Pipeline" interface for drafting and publishing.
  - [x] Build the "Visual Asset Manager" interface for drag-and-drop media uploads.
  - [x] Integrate the AI hook review interface for accepting AI-generated payloads.

- [x] **Phase 3: Architectural UI Components**
  - [x] Build minimalist glassmorphic `CategoryCard` component.
  - [x] Build `VideoPlayer` component tailored for marketing/tutorial showcases.
  - [x] Build `AIMediaPlaceholder` component for designated, animated slots ready to inject future AI-generated graphics and pods.
  - [x] Build Social Media Share module (for exporting links to Instagram/FB).

- [x] **Phase 4: Routing & SEO**
  - [x] Implement dynamic routing for `src/app/discover/[category]/[slug]/page.tsx`.
  - [x] Configure Next.js OpenGraph Metadata per page for rich social media links.

- [x] **Phase 5: Admin & Database Pipeline**
  - [x] Implement Firebase Firestore Schema (`discover_content` collection) for video URLs, text, and podcast links.
  - [x] Setup Content Studio saving/fetching workflows.

- [x] **Phase 6: Design Audit (Steve Jobs Rule)**
  - [x] Ensure extreme minimalist whitespace enforcement across both Public Hub and Content Studio.
  - [x] Verify animations (parallax, fade-ins).
