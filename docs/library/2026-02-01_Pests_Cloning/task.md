# Task: Implement Pests Cloning & Association

- [x] **Phase 1: Backend Architecture**
    - [x] Create `src/app/actions/pest-actions.ts` and migrate/create pest interfaces
    - [x] Update `Pest` interface with `isClone`, `originalPestRef`, `contentRefs`
    - [x] Implement `clonePestAction` (similar to `cloneTopicAction`)
    - [x] Implement `getPestsForContentAction` (resolves IDs to Pest objects)
    - [x] Refactor `Content` type and Form to support IDs + Legacy Names

- [x] **Phase 2: UI Components**
    - [x] Create `src/components/pests/associated-pests-list.tsx`
    - [x] Update `ContentForm` (`src/components/content-form.tsx`) to use the new list
    - [x] Implement "Clone" and "Edit" flows in the form

- [x] **Phase 3: Integration & Display**
    - [x] Update `src/components/library-content.tsx` to resolve IDs
    - [x] Update `src/app/(dashboard)/contents/page.tsx` to resolve IDs
    - [x] Verify backward compatibility

- [ ] **Phase 4: Verification**
    - [ ] Test adding global pest
    - [ ] Test cloning pest
    - [ ] Test editing cloned pest
    - [ ] Verify display in Library and Dashboard
