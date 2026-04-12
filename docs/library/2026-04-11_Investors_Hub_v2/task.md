- [x] **Feature 1 · Animated Counting Numbers**
  - [x] Animate Shares Owned card (integer counter, 0 → value)
  - [x] Animate Portfolio Value card (COP formatted counter)
  - [x] Animate Total Invested card (COP formatted counter)

- [x] **Feature 2 · Share Accumulation Sparkline**
  - [x] Build cumulative shares dataset from confirmed payments
  - [x] Render Recharts AreaChart with amber gradient fill above Payment History

- [x] **Feature 3 · Equity Horizon Card**
  - [x] Calculate monthly pace and projected shares by Dec 2026
  - [x] Build Horizon Card component with animated entry and progress bar

- [x] **Feature 4 · Investor Broadcast Feed**
  - [x] Add `InvestorBroadcast` type and extend `HubSettings` in investor-actions.ts
  - [x] Implement `getBroadcastsAction`, `saveBroadcastAction`, `deleteBroadcastAction`
  - [x] Build broadcast timeline component on investor dashboard (pinned + collapsible)
  - [x] Build Broadcasts CMS tab in admin/investors (compose, edit, delete, pin toggle)

- [x] **Feature 5 · Cap Table Visualization (Admin)**
  - [x] Extend `HubSettings` with `authorizedShares` field
  - [x] Implement `saveHubCapAction` server action
  - [x] Build Cap Table tab with donut chart, issuance progress bar, per-investor rows
