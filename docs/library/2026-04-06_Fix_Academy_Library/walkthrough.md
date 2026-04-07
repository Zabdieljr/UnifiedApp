# Walkthrough: Fix Academy Library UI & Logic

## Changes

### 1. Bookmark Feature — `src/components/academy/library/document-card.tsx`

**Problem:** The `<Bookmark />` icon was purely decorative with no interactivity.

**Solution:**
- Added `useState` / `useEffect` for `isBookmarked`, `bookmarkDocId`, and `isBookmarkLoading`.
- On mount, calls `isBookmarkedAction(user.uid, url)` to set the initial bookmarked state (one lightweight server call per card).
- Wrapped the icon in a native `<button>` that calls `e.preventDefault()` and `e.stopPropagation()` so clicking it does not trigger the parent `<Link>` navigation.
- **Add flow:** calls `addBookmarkAction` → stores the returned `bookmarkId` → shows "Bookmarked!" toast.
- **Remove flow:** uses the stored `bookmarkDocId` if available; otherwise lazily fetches bookmarks via `getBookmarksAction` to find the ID, then calls `removeBookmarkAction` → shows "Bookmark removed" toast.
- Icon styling: `fill-primary text-primary` when bookmarked, `text-muted-foreground/50` otherwise.

### 2. Share Button — `src/app/(dashboard)/academy/library/[documentId]/page.tsx`

**Problem:** `variant="outline"` applied a white background in light mode, making the white text and icon invisible.

**Solution:**
- Removed `variant="outline"`.
- Replaced with explicit Tailwind classes: `bg-transparent border border-white/30 text-white hover:bg-white/10` — these are safe on any background color.
- Added `handleShare` async function: `navigator.clipboard.writeText(window.location.href)` + `toast({ title: 'Link copied!' })`.
- Imported `useToast` and called it in the component.

## Verification Steps
1. Browse to `/academy/library` — click the bookmark icon on a card; verify the icon fills and a toast appears. Refresh; verify the icon is still filled.
2. Click the icon again to remove — verify the icon goes unfilled and a toast confirms removal.
3. Navigate to any document detail page (`/academy/library/[id]`).
4. Verify the "Share" button renders with visible white text against the gradient hero.
5. Click "Share" — verify the URL is in your clipboard and a "Link copied!" toast appears.
