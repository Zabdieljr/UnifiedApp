# Goal: Enhance Create Post Functionality

Based on the provided audio instructions and screenshots, the goal is to improve the user experience when creating posts on the community wall by adding two new features:
1.  **Custom Link Button:** Allow users to replace long, raw URLs with a clean, clickable button. Users will be able to input a URL and specify the text to appear on the button.
2.  **Cancel Action:** Add a "Cancel" button to the post creation form to give users a clear exit path if they decide not to post.

## User Review Required

> [!IMPORTANT]
> - **Button Placement:** Should the newly added link button options (URL input, Button Text input) appear inline when a user clicks a "link" icon in the toolbar, or should they be persistent fields below the main text area? 
> - **Cancel Behavior:** When a user clicks "Cancel", if they have already typed text, should we prompt for confirmation ("Are you sure you want to discard this post?") to prevent accidental data loss?

## Proposed Changes

### 1. UI Components (`apps/` & `packages/ui/`)

#### [MODIFY] Create Post Form Component
*   **Cancel Button:** Add a Shadcn UI `Button` with variant `ghost` or `outline` positioned perfectly next to the primary "Post" button. This will trigger a reset of the form state and close the editor.
*   **Add Link Tool/Fields:** Introduce form fields for "Button Text" and "Link URL". This will likely be toggled via an action icon in the toolbar (next to "Attach" and "Emoji").

#### [MODIFY] Post Display Component (The Wall/Feed)
*   **Render Link Button:** Modify the post rendering logic so if a post document contains link action data, we render a Shadcn UI `Button` below the post content instead of plain text. 

### 2. Data Model (Firestore)

#### [MODIFY] Post Schema 
*   Add optional metadata fields to the post creation payload:
    *   `callToAction`:
        *   `text` (string)
        *   `url` (string)

## Operational Directives (ULTRATHINK)

1.  **Psychological:** A cancel button reduces anxiety and provides a strong "escape hatch". Masking long links with custom buttons dramatically reduces visual clutter, improving feed aesthetics.
2.  **Technical:** Adding two optional fields to the Post model is performant and backwards-compatible. 
3.  **Accessibility:** The custom button will utilize correct ARIA roles and contrast ratios.
4.  **Scalability:** Storing structured Call-To-Action data (text + URL) rather than relying on regex or inline markdown parsing enables more flexible display formatting later across Web and Mobile.

## Verification Plan

### Manual Verification
1.  **Cancel Flow:** Type text into the post form -> Click Cancel -> Verify state clears and form closes/resets.
2.  **Link Button Flow:** Add a URL and custom text -> Submit Post.
3.  **Feed Rendering:** View the post in the feed -> Verify the button is beautifully styled and navigates externally accurately.
