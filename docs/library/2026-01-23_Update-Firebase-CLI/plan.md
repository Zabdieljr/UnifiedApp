# Goal: Update Firebase CLI

Address the VS Code warning "There is an outdated version of the Firebase CLI installed" by updating the global `firebase-tools` package.

## Proposed Changes

1.  Update global `firebase-tools` via `npm install -g firebase-tools`.

## Verification Plan

1.  Run `firebase --version` to confirm version >= 15.4.0.
