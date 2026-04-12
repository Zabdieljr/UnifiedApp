# Profile Avatar & Settings Fixes

Provide a brief description of the problem, any background context, and what the change accomplishes.

**Goal:** Resolve issues users are experiencing when updating their profile information and uploading avatars. Improve the UX by adding clear instructions (format and size), robust file handlers/validators, and ensuring the uploaded image is perfectly centered and styled within its container. Additionally, ensure the newly uploaded avatar propagates instantly to the global header navbar icon.

## Proposed Changes

### `src/app/(dashboard)/settings/page.tsx`
- **[MODIFY] file**: Add explicit UI instructions near the avatar upload button regarding acceptable formats (e.g., JPG, PNG, WEBP) and maximum file size (e.g., 5MB).
- **[MODIFY] file**: Update the `handleFileSelect` and `handleAvatarUpload` handlers to validate file size and format *before* attempting an upload.
- **[MODIFY] file**: Enhance the visual wrapper around the avatar. Add `object-fit: cover` and `object-position: center` to guarantee the image centers beautifully within the container.
- **[MODIFY] file**: Add a trigger to refresh the user session or update the global user state upon successful upload so that the header icon reflects the new image immediately.

### `src/app/actions.ts` (or relevant action file)
- **[MODIFY] file**: Verify the `updateUserAvatarAction` is robust, properly storing the file and returning a fresh URL, while safely handling errors.

### `src/components/layout/header.tsx`
- **[MODIFY] file**: Ensure that the `AvatarWithStatus` component reactively consumes the updated `user.photoURL` without requiring a full page refresh.

## Open Questions

- Should we implement a client-side cropper (e.g., `react-easy-crop`) so the user can proactively center the image themselves before it goes to the server, or stick to CSS `object-fit: cover` for a lighter implementation?
- Are there specific file sizes (e.g., 2MB vs 5MB) or dimensions you prefer to enforce for the avatar handler?

## Verification Plan

### Automated Tests
- N/A for frontend UI currently, relying on manual verification.

### Manual Verification
- Go to Settings > Profile, upload a valid image, and verify the frontend validates, uploads, and centers it gracefully.
- Try uploading an image larger than the max size or with an invalid format and verify that a helpful error toast appears.
- Ensure the header avatar thumbnail updates immediately across the app without a forced page reload.
