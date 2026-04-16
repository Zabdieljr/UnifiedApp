# Tasks: Enhance Create Post Functionality

- [ ] **Research:** Identify the exact component file paths in the workspace for the `CreatePost` form and the `Post` display card.
- [ ] **UI Update (Create Form):** Implement the "Cancel" button adjacent to the "Post" submit button in the post creation UI.
- [ ] **State Logic (Cancel):** Wire up the click handler on the Cancel button to clear form state and abandon the draft post.
- [ ] **UI Update (Link Action):** Add form inputs for "URL" and "Button Text" to the create post flow (potentially behind a toggle tool icon).
- [ ] **State Update (Submission):** Ensure the `callToAction` data (link + text) is extracted and transmitted during the post creation API/Firestore call.
- [ ] **UI Update (Post Display):** Update the wall/feed `Post` component to check for `callToAction` data and elegantly render the custom link button below the post content if present.
- [ ] **Testing:** Verify changes locally for state clearing and successful stylized rendering across both the web interface and any mobile platforms if applicable.
