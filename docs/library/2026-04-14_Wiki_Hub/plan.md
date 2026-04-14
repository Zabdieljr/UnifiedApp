# Objective: The "Discover" Hub & Content Studio

## Goal
To architect and design a dual-sided ecosystem for the UnifiedApp:
1. **The Discover Hub (Public):** A highly visual, public-facing "Wikipedia" and tutorial interface. It serves as both a user education portal and a powerful marketing asset, featuring shareable videos, podcasts, and AI-generated imagery to drive excitement without requiring login.
2. **The Content Studio (Private/Admin):** An exceptional, internal management interface ("The Discover Hub Studio") accessible exclusively to administrators. This is the command center where all public content is managed, curated, and orchestrated.

We are designing both sides with **Intentional Minimalism** (The "Steve Jobs" approach)—prioritizing whitespace, staggering animations, and a premium "Apple-like" presentation over a clunky traditional document structure.

## Proposed Changes

### 1. The Discover Hub (Public Navigation)
We will introduce a new public route group for the Discover Hub.

#### [NEW] `src/app/discover/page.tsx`
- The main entry point and landing page.
- **Hero Section:** Large, cinematic auto-playing promotional video header.
- **Navigation Grid:** Minimalist, glassmorphism cards representing the core app sections (Community, Academy, AI Tools, Commerce, Expert Network).
- **Featured Content:** Carousel of the latest podcasts, social posts, and AI marketing imagery.

#### [NEW] `src/app/discover/[category]/page.tsx` & `[slug]/page.tsx`
- Category grids and individual tutorial pages.
- **SEO & Social Sharing:** Dynamic Open Graph (OG) tag implementation for rendering premium preview cards when shared on Facebook, Instagram, or YouTube.

### 2. The Content Studio (Admin Management Interface)
#### [NEW] `src/app/(dashboard)/admin/discover-studio/page.tsx`
- The administrative command center for the entire Discover Hub.
- Accessible **only** to users with the `admin` role.
- **Visual Asset Manager:** A sleek, drag-and-drop interface for uploading videos and AI-generated imagery.
- **Content Pipeline:** A "Kanban" style or minimalist list view to draft, approve, and publish tutorials, videos, and podcasts.
- **AI Integration Hub:** A designated control area to hook into other AI generator agents, review incoming AI assets, and route them to their public counterparts.

### 3. Admin & Database Architecture
#### [NEW] Firebase Firestore Schema (`discover_content` collection)
- We will build a schema so that all video URLs, text, taxonomy, and podcast links can be managed directly from the Content Studio.

### 4. High-End UI Components
#### [NEW] `src/components/discover/video-player.tsx`
- A custom, unbranded, highly polished video player with subtle hover states.
#### [NEW] `src/components/discover/category-card.tsx`
- A reusable grid component utilizing Next.js `Image` with smooth scale-on-hover effects.
#### [NEW] `src/components/discover/ai-media-placeholder.tsx`
- Designated, gracefully animated placeholders ready to seamlessly receive AI-generated graphics and pods.

### 5. Content Architecture & Taxonomy
The Discover Hub will divide the app's components into logical, marketable categories:
- **The Core:** Profile setup, Subscriptions, CRM.
- **The Community:** Live Rooms, Messages, Topics.
- **The Academy:** Courses, Media, Creator Tools.
- **The Experts:** Video Consultations, Advisor Booking.
- **The AI Edge:** AI Consultant, Moon Phase, Pest Identification.

## Verification Plan
### Automated Tests
- Build tests to ensure public `/discover` routes bypass the Firebase auth listener.
- Build tests to ensure `/admin/discover-studio` forcefully redirects non-admins.
### Manual Verification
- Share local development links in a metadata tester to confirm social cards generate correctly.
- Review Content Studio upload pipeline and visual animations for "Intentional Minimalism" guidelines.
