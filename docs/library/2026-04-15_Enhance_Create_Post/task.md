# Tasks: Enhance Create Post Functionality

- [x] **Research:** Identify the exact component file paths in the workspace for the `CreatePost` form and the `Post` display card.
- [x] **UI Update (Create Form):** Implement the "Cancel" button adjacent to the "Post" submit button in the post creation UI.
- [x] **State Logic (Cancel):** Wire up the click handler on the Cancel button to clear form state and abandon the draft post.
- [x] **UI Update (Link Action):** Add form inputs for "URL" and "Button Text" to the create post flow (potentially behind a toggle tool icon).
- [x] **State Update (Submission):** Ensure the `callToAction` data (link + text) is extracted and transmitted during the post creation API/Firestore call.
- [x] **UI Update (Post Display):** Update the wall/feed `Post` component to check for `callToAction` data and elegantly render the custom link button below the post content if present.
- [ ] **Testing:** Verify changes locally for state clearing and successful stylized rendering across both the web interface and any mobile platforms if applicable.
