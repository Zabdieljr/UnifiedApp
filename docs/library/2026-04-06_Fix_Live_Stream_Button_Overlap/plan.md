# Fix Live Stream Overlapping Buttons

## Goal
The goal of this task is to fix another visual overlap of floating buttons, this time within the `(dashboard)/live` section of the application.

Currently, when a user is on the Live Streams page, there are two floating operational buttons anchoring closely on the bottom-right corner:
1. **Global Floating Support Menu** (Green Sparkles Icon): Fixed at `bottom-4 right-4` across the dashboard.
2. **"Go Live" Action Button**: Rendered by `LivePage` (`src/app/(dashboard)/live/page.tsx`) at `bottom-6 right-6`.

We must **never touch or alter the chat bubble (Global Floating Support Menu)** as it is a core layout element. Therefore, our target for adjustment is entirely on the "Go Live" action button within the Live page rendering.

## Proposed Changes
We should implement the **Reposition Strategy** on the "Go Live" button to decouple it from the bottom right corner.
- **Option A (Bottom Left):** Move the `GoLiveButton` component to `bottom-6 left-6`. This mirrors the decision made for the shop layout.
- **Option B (Elevate on Right):** Push the `GoLiveButton` higher up the right side (e.g., `bottom-24 right-6`) so it sits directly above the Global Support Menu without overlapping.

## Open Questions for Architect
- Do you prefer the "Go Live" button moved completely to the left (Option A), or pushed vertically above the chat button (Option B)?

## Verification Plan
1. Navigate to `/live` and confirm the `GoLiveButton` successfully repositioned and no longer bleeds under the Global Support menu.
2. Ensure click functionality (hover animations, ripple/ping rings) remains fully working after the CSS relocation.
