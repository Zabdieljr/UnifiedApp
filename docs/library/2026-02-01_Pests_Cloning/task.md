# Task: Implement Pests Cloning & Association

- [ ] **Phase 1: Backend Architecture**
    - [ ] Create `src/app/actions/pest-actions.ts` and migrate/create pest interfaces
    - [ ] Update `Pest` interface with `isClone`, `originalPestRef`, `contentRefs`
    - [ ] Implement `clonePestAction` (similar to `cloneTopicAction`)
    - [ ] Implement `getPestsForContentAction` (resolves IDs to Pest objects)
    - [ ] Refactor `Content` type and Form to support IDs + Legacy Names

- [ ] **Phase 2: UI Components**
    - [ ] Create `src/components/pests/associated-pests-list.tsx`
    - [ ] Update `ContentForm` (`src/components/content-form.tsx`) to use the new list
    - [ ] Implement "Clone" and "Edit" flows in the form

- [ ] **Phase 3: Integration & Display**
    - [ ] Update `src/components/library-content.tsx` to resolve IDs
    - [ ] Update `src/app/(dashboard)/contents/page.tsx` to resolve IDs
    - [ ] Verify backward compatibility

- [ ] **Phase 4: Verification**
    - [ ] Test adding global pest
    - [ ] Test cloning pest
    - [ ] Test editing cloned pest
    - [ ] Verify display in Library and Dashboard
