# Investors Hub — Premium Enhancement Plan

## Goal
Elevate the Investors Hub from an information display into an emotional, living experience.
Five targeted additions — each answering a specific gap in how an investor *feels* when using the hub.

---

## Feature 1 · Animated Counting Numbers
**File:** `src/app/(dashboard)/investors/page.tsx`

Animate the three summary cards (Shares Owned, Portfolio Value, Total Invested) from 0
to their real value on page load using `framer-motion`'s `animate()` utility on a
`MotionValue`. COP currency values are formatted frame-by-frame so the number reads
correctly at every intermediate state.

No backend changes. Purely cosmetic — zero regression surface.

---

## Feature 2 · Share Accumulation Sparkline
**File:** `src/app/(dashboard)/investors/page.tsx`

A small Recharts `AreaChart` rendered above the Payment History table. It plots
cumulative confirmed shares over time, one data point per payment date. The area
is filled with an amber gradient matching the certificate palette.

Data source: existing `profile.payments` — filtered to `confirmed`, sorted by date,
accumulated with a running sum. No new server action needed.

---

## Feature 3 · Equity Horizon Card
**File:** `src/app/(dashboard)/investors/page.tsx`

A forward-looking card placed in the summary section. Shows:
- **Monthly pace** — average confirmed shares per month since `investmentStartDate`
- **Projected shares by Dec 2026** — pace × remaining months + current shares
- **Projected value** — projected shares × `shareValueCOP`

Animated entry via framer-motion. All math is client-side from existing profile data.

---

## Feature 4 · Investor Broadcast Feed
**Files:**
- `src/app/actions/investor-actions.ts` — 3 new server actions
- `src/app/(dashboard)/investors/page.tsx` — broadcast timeline at top of dashboard
- `src/app/(dashboard)/admin/investors/page.tsx` — new "Broadcasts" tab

### Firestore schema
Collection: `investorBroadcasts`
Each document:
```
{
  id: string,
  title: string,
  body: string,
  category: 'milestone' | 'update' | 'financial' | 'alert',
  publishedAt: Timestamp,
  pinned: boolean
}
```

### Server actions
- `getBroadcastsAction()` — fetch all, ordered by publishedAt desc
- `saveBroadcastAction(broadcast)` — create or update
- `deleteBroadcastAction(id)` — delete

### Investor view
Collapsible timeline at the top of the dashboard. Pinned broadcasts always visible;
older ones hidden behind "Show more". Each entry has a category icon and a relative
timestamp ("2 days ago").

### Admin CMS
New **Broadcasts** tab in `admin/investors`. Compose form with title, body, category
selector, pin toggle. List of existing broadcasts with edit/delete.

---

## Feature 5 · Cap Table Visualization (Admin)
**File:** `src/app/(dashboard)/admin/investors/page.tsx`

New **Cap Table** tab in the admin panel. Displays:
- A Recharts `PieChart` (donut style) showing share distribution across all investors
- A configurable "Authorized Shares" cap (stored in `settings/investors_hub`)
- A summary bar: Total Issued / Authorized cap / Remaining available
- Per-investor row with name, shares, % of total, portfolio value

### New server action
`saveHubCapAction(authorizedShares: number)` — updates `settings/investors_hub.authorizedShares`

`getHubSettingsAction` already returns the settings doc — extend `HubSettings` to include
`authorizedShares?: number`.

---

## Build Order
1. Feature 1 (animated numbers) — trivial, no deps
2. Feature 2 (sparkline) — client-only, no deps
3. Feature 3 (horizon card) — client-only, no deps
4. Feature 5 (cap table) — admin-only, self-contained
5. Feature 4 (broadcasts) — requires backend additions, build last
