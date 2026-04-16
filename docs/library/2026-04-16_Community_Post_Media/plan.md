# Goal: Enhance Community Post Features and Media Experience

This plan addresses several UX enhancements for the Community page and post interactions, enabling better handling of longer post content and richer media viewing.

## User Review Required

> [!IMPORTANT]
> - **Spotlight Toggle Persistence:** For the ability to enable/disable the spotlight components (Academy & Shop Spotlights) on the Community Wall, should this preference be saved purely in the browser (`localStorage`) per user, or should it just be temporary per session?
> - **Text Scroll Height calculation:** The requirement is to allow scrolling if the text is over 1000 characters. We will implement this by detecting if `post.content.length > 1000` and applying a CSS `max-height` (e.g., ~300px) with `overflow-y-auto` to the text container. Is a fixed max-height acceptable for all screen sizes?

## Proposed Changes

### 1. Community Page Spotlights (`apps/web/src/app/(dashboard)/community/page.tsx`)

#### [MODIFY] `src/app/(dashboard)/community/page.tsx`
*   **Spotlight Toggle:** Introduce a UI toggle (e.g., a "Hide Spotlights" / "Show Spotlights" button near the top) to control the visibility of the `FeaturedAcademySpotlight` and `ShopSpotlight` row.
*   **State Management:** Use standard React state initialized from local/session storage to remember the user's preference for hiding/showing these spotlights.

### 2. Post Creation UX (`apps/web/src/components/community/`)

#### [MODIFY] `src/components/community/new-post-form.tsx`
*   **Character Limit Increase:** Update the `zod` schema `formSchema` to change the maximum content length from `1000` to `2000` characters (`z.string().max(2000)`). 

### 3. Post Card Enhancements (`apps/web/src/components/community/`)

#### [MODIFY] `src/components/community/post-card.tsx`
*   **Text Overflow Scroll:** For the `post.content` rendering block, check its length. If `post.content.length > 1000`, wrap the content in a container with a restricted height and a custom scrollbar (`max-h-[300px] overflow-y-auto scrollbar-thin`).
*   **Top Media Indicator:** Add a new row to the top of the Post (either below the header or within it). If `post.media` exists, display a "Media" label alongside miniature thumbnail icons for each file.
*   **Hover Previews:** Wrap each thumbnail in a Shadcn UI `HoverCard` or custom popover element to display a larger version of the media upon hovering.
*   **Image Lightbox Modal:** Modify the `renderMedia` function for images. Clicking on an image will open a cleanly designed Shadcn UI `Dialog` (Modal). This dialogue will:
    *   Not be full screen, but a generous size.
    *   Include a prominent Close button.
    *   Have styled borders, rounded corners, and potentially image navigation (Next/Prev) if multiple media items exist.

## Operational Directives (ULTRATHINK)

1.  **Psychological:** Keeping long posts to a predictable height (1000 char threshold) prevents users from "scroll fatigue" on the main feed, while clearly indicating attached media prevents them from missing context.
2.  **Technical:** The HoverCard for thumbnail previews needs to be optimized so it doesn't preload massive images. We will rely on Next.js `Image` optimization.
3.  **Accessibility:** The Lightbox modal must trap focus correctly and support `ESC` to close. The media indication must have proper `aria-labels`.
4.  **Scalability:** Wrapping the Spotlight toggle in local storage prevents unnecessary backend requests for a simple visual preference.

## Verification Plan

### Manual Verification
1.  **Spotlight Toggle:** Click the "Hide/Show" spotlight button on the Community Feed. Verify the layout shifts smoothly and state is remembered upon refresh.
2.  **Character Limit:** Attempt to create a post in the form over 1000 characters but under 2000. Verify the form submits successfully.
3.  **Scrollable Text:** Create a post over 1000 characters. Verify that and only that post renders with a scrollable container.
4.  **Top Media Indicator:** Attach an image and a PDF to a post. Verify thumbnails appear at the top. Hover over the image thumbnail to verify the preview pops up.
5.  **Lightbox:** Click on the image in the actual post body. Verify a polished modal appears with the image, and can be dismissed via click outside or 'X' button.
