# Implement Pests Cloning & Association

## Goal Description
Allow users to associate Pests with Content items in two ways:
1. **Reference:** Link to a Global Pest (standard).
2. **Clone:** Create a content-specific copy of a Pest to allow customization (e.g., crop-specific details) without affecting the Global Pest.

## User Review Required
> [!IMPORTANT]
> **Data Migration**: Existing Content items store Pests as `string[]` (scientific names). The new system will prefer IDs.
> Strategies allowed:
> 1. **Backward Complexity**: The system will attempt to match strings to IDs/Names.
> 2. **Migration**: New saves will use IDs. Old data remains as names until edited/saved.

## Proposed Changes

### Backend (`src/app/actions/pest-actions.ts`)
#### [NEW] `pest-actions.ts`
- Define `Pest` interface with `isClone`, `originalPestRef`, `contentRefs`.
- `clonePestAction(originalId, contentId)`: Creates a copy, sets `isClone: true`.
- `getPestsForContentAction(contentId)`: Returns mixed list of Global Pests (linked) and Cloned Pests (owned).

### UI Components

#### [NEW] `src/components/pests/associated-pests-list.tsx`
- A rich list component replacing the current simple pills.
- Shows Pest Image, Name, Type.
- Badge: "Global" vs "Clone".
- Actions:
    - **Global**: "Clone to Edit" (Loops back to `clonePestAction`).
    - **Clone**: "Edit" (Opens `EditPestDialog`).
    - "Remove/Unlink".

#### [MODIFY] `src/components/content-form.tsx`
- Replace `selectedPests` (string[]) logic with `associatedPests` (Pest[]).
- Integrate `AssociatedPestsList`.
- Update `onSubmit` to send IDs.

#### [MODIFY] `src/components/library-content.tsx` & `src/app/(dashboard)/contents/page.tsx`
- Update rendering logic to fetch Pest details if `pests` identifier is an ID, or fallback to name display.

## Verification Plan

### Manual Verification
1. **Link Global Pest**:
   - Open Content Form.
   - Search "Heilipus". Select it.
   - Verify it appears in "Associated Pests" as "Global/Template".
2. **Clone Pest**:
   - Click "Clone" on the Heilipus item.
   - Verify it changes badge to "Clone" or "Editable".
   - Edit the pest (change description to "Avocado specific...").
   - Save Content.
3. **Verify isolation**:
   - Go to Pests main list. Verify original "Heilipus" is unchanged.
   - Check Firestore: Ensure a new Pest document exists with `isClone: true`.
4. **Display**:
   - Go to Library. Verify the content shows the pest name correctly.
