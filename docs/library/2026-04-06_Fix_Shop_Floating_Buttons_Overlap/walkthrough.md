# Walkthrough: Shop Floating Buttons Overlap

## Initial State
- The Shop UI renders the `CartSidebar` and the main content.
- Due to layout compositions (`(dashboard)/layout.tsx` and `(dashboard)/shop/layout.tsx`), two separate floating UI elements are rendered:
  - **Global Floating Support Menu**: The green `<Sparkles>` FAB located at `bottom-4 right-4`.
  - **Shop Chatbot**: The standard `<Bot>` FAB located at `bottom-6 right-6`.
- Because their fixed coordinates intersect, they overlap each other, making interaction clunky and appearing unpolished.

## Planned Changes
Implemented the **Reposition Strategy**. We moved the Shop Chatbot floating button and its accompanying drawer to the left side of the screen.

## Post-Implementation Evidence
- **File Edited**: `src/components/shop/chatbot.tsx`
- **Changes**:
  - Modified the `<Button>` component classes from `fixed bottom-6 right-6` to `fixed bottom-6 left-6`.
  - Added the `side="left"` prop to the `<SheetContent>` wrapper so the cart assistant slides out from the left edge of the screen rather than overlapping across the viewport.
- **Result**: The Global Support `<Sparkles>` button remains peacefully in the bottom-right corner while the e-commerce `<Bot>` button rests cleanly in the bottom-left corner. No more overlap.

