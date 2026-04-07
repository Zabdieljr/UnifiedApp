# Fix Academy Library UI & Logic

## Goal
1. Wire up the bookmark feature on the document cards in the Academy Library.
2. Fix the visibility of the "Share" button on the document detail landing page, which currently renders as white text on a white background.

## Problem Statement
- **Bookmark Icon:** The Library page (`/academy/library`) displays documents using a `DocumentCard` component. Each card has a `Bookmark` icon that is currently decorative and not functional. 
- **Share Button:** On the detailed document view (`/academy/library/[documentId]`), the "Share" button is styled with `variant="outline"` plus `text-white`. In light mode, `variant="outline"` yields a white background, resulting in invisible text and icon.

## Proposed Changes

### 1. Document Card Bookmarking (`src/components/academy/library/document-card.tsx`)
- Import bookmarking actions from `@/app/actions/bookmark-actions.ts` (`addBookmarkAction`, `removeBookmarkAction`, `isBookmarkedAction`).
- Introduce state for `isBookmarked` (boolean) and `isLoading` (boolean).
- Use an effect to check if the document is bookmarked on mount.
- Wrap the `<Bookmark />` icon in a clickable element (e.g., `<Button variant="ghost" size="icon">` or similar) and stop propagation so it doesn't trigger the card's `<Link>`.
- Toggle the bookmark state on click, calling the backend actions and showing a success/error toast.
- Adjust the icon styling (e.g., `fill="currentColor" text-primary`) when `isBookmarked` is true.

### 2. Share Button Fix & Logic (`src/app/(dashboard)/academy/library/[documentId]/page.tsx`)
- **Styling:** Remove `variant="outline"` from the Share button to strip the default white background setting. Rely purely on Tailwind classes like `bg-transparent border border-white/30 text-white hover:bg-white/10`.
- **Functionality:** Add an `onClick` handler to the Share button that executes `navigator.clipboard.writeText(window.location.href)` to share the document, and displays a "Link copied!" toast to the user.

## Verification Plan
1. Browse to `/academy/library` and click the bookmark icon on a document; verify it fills in and stays bookmarked on refresh.
2. Navigate to a document detail page (`/academy/library/[documentId]`).
3. Verify the "Share" button is clearly visible with white text against the gradient background.
4. Click the "Share" button and verify the URL is copied to the clipboard.
