# Goal

The objective is to implement the first of two new components requested: the **Mobile Download Hub**. 
This hub functions as a standalone section separated from the primary community application. It acts as an exclusive portal where authenticated and manually registered users can download the latest Mobile App versions (APK for Android, and iOS builds) and view corresponding changelog documentation.

Based on the provided screenshot design, the interface should feel premium and distinct ("Steve Jobs" level of aesthetics and creativity).

## User Review Required

Please review the proposed architecture and UI/UX approach below before implementation starts. Additionally, please see the **Open Questions** section regarding the second component you mentioned in the audio.

## Proposed Changes

### Feature Setup
- Create a dedicated routing scope for `/mobile-hub` to ensure UI separation from the `(dashboard)` community interface.
- Implement a custom layout (`src/app/mobile-hub/layout.tsx`) that sheds the standard sidebars and headers so the hub has its own unique, distraction-free branding.

### 1. Custom Login Page
#### [NEW] `src/app/mobile-hub/login/page.tsx`
- A unique login interface utilizing the vibrant, full-screen split-layout design shown in the provided "KR Protocol" screenshot.
- Only users who are manually registered will be granted access (handled either via a specific role in Firestore or manual Firebase Auth invites).

### 2. Download Hub Dashboard
#### [NEW] `src/app/mobile-hub/page.tsx`
- The core dashboard that users see post-login.
- **Header:** Clean and premium aesthetics.
- **Platform Cards:** Beautiful, high-end cards delineating the statuses of Android (Latest APK) and iOS builds.
- **Documentation/Changelog Section:** An area detailing version histories, new features, and bug fixes for the latest release.

### 3. Navigation Link Integration
- Add an entry point to the download hub (e.g., from the main site footer or a specific user-accessible route), ensuring it opens the new branded `/mobile-hub` experience.

## Open Questions
1. **The Second Component:** You mentioned in the audio that we need to add "two components", but the audio primarily detailed the the Mobile Application Download Hub. What is the second component you would like to build?
2. **Access Control:** Do you want a specific Firestore role (e.g., `mobile_tester`) enforced on the login so that *only* manually invited users can view the hub, or just standard authentication?

## Verification Plan
1. Launch the Next.js dev server.
2. Navigate to `/mobile-hub/login` and verify the premium split-screen design.
3. Authenticate and verify navigation to `/mobile-hub`.
4. Verify the visibility of the "Latest APK" sections and ensure the UI matches a high-end visual standard.
