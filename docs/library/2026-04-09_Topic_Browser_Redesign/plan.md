# Topic Browser Redesign

This plan addresses UI clutter in the Community Wall's `TopicBrowser` component. Currently, a long list of topics causes horizontal scrolling which feels overwhelming. The goal is to limit visible topics to a small number (e.g., 4) and provide a polished "More Topics" dropdown for the remainder, improving visual hierarchy, cognitive load ("Psychological" lens), and general aesthetics ("Intentional Minimalism").

## User Review Required

> [!IMPORTANT]
> Please review the proposed approach for handling the overflow topics. The plan utilizes Shadcn UI's Dropdown Menu component. Let me know if you prefer a different mechanism (e.g., a "Show All" expanding modal instead of a dropdown).

## Proposed Changes

### `src/components/community/topic-browser.tsx`

#### [MODIFY] topic-browser.tsx
- Add imports for Shadcn UI's `DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuContent`, and `DropdownMenuItem`.
- Update the render logic for `childrenOfCurrent`:
  - Determine a reasonable limit for visible topics (e.g., `const MAX_VISIBLE = 4;`).
  - Slice the array: `const visibleTopics = childrenOfCurrent.slice(0, MAX_VISIBLE);`
  - Slice the rest: `const overflowTopics = childrenOfCurrent.slice(MAX_VISIBLE);`
- Render the `visibleTopics` using the existing `TopicPill` component.
- If `overflowTopics.length > 0`, render a "More Topics" or "+ X More" button as the `DropdownMenuTrigger`.
- Render the `overflowTopics` inside the `DropdownMenuContent` using `DropdownMenuItem` or similar Shadcn components to make selection seamless.

## Open Questions

> [!QUESTION]
> For the remaining topics inside the Dropdown Menu, should we keep them clean and text-only (minimalist) or also try to inject their respective icons? Text-only is recommended for accessibility and clean design in a dropdown.

## Verification Plan

### Automated Tests
- N/A for visual layout modifications.

### Manual Verification
- Navigate to `/community` page (or page utilizing `TopicBrowser`).
- Confirm only 4 topic chips display initially.
- Open the "More Topics" Dropdown, verifying the overflow items appear.
- Select a nested topic and verify navigation/URL updates accordingly.
