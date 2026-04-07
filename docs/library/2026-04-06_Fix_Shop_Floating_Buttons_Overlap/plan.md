# Fix Shop Floating Buttons Overlap

## Goal
The goal of this task is to fix the visual overlap of two Floating Action Buttons (FABs) when a user navigates to the Shop section of the application. 

Currently, when a user is in the `(dashboard)/shop` layout, two floating buttons are rendered in the bottom right corner, causing them to overlay each other:
1. **Global Floating Support Menu** (Green Sparkles Icon): Rendered by the `DashboardLayout` via `<FloatingChat />` at `bottom-4 right-4`.
2. **Shop Chatbot** (Bot Icon): Rendered by the `ShopLayout` at `bottom-6 right-6` to handle specific e-commerce/shop inquiries.

## Proposed Changes
To be decided entirely based on the user's preference. Potential options include:
1. **Relocate the Shop Chatbot**: Change the `Chatbot` component from `fixed bottom-6 right-6` to `fixed bottom-6 left-6` to move it to the bottom-left corner.
2. **Merge Shop Chatbot into Global Menu**: Incorporate the AI Chatbot as an option within the existing `FloatingSupportMenu` to keep the UI clean.
3. **Conditionally Hide Global Menu in Shop**: Hide the global support menu while the user is actively browsing the shop if the shop chatbot is intended to replace it.

## Open Questions for Architect
- Which of the above solutions (or another alternative) do you prefer the coding agent to implement?
- If we move the Shop Chatbot to the left side, are there any other UI elements (like notifications or toast messages) that it might obscure?

## Verification Plan
1. Check the shop routes (e.g., `/shop`, `/shop/cart`) and visually confirm that both action buttons are accessible and no longer overlapping.
2. Verify that clicking the buttons correctly triggers their respective slide-outs or menus.
