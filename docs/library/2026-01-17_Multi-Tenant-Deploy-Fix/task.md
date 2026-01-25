# Task: Multi-Tenant Deployment Fix

## Phase 1: Configuration Refactoring ✅
- [x] Update `apphosting.yaml` to replace hardcoded values with `secret` references
- [x] Create `scripts/create-secrets.sh` helper script (Bash)
- [x] Create `scripts/create-secrets-template.ps1` helper script (PowerShell)

## Phase 2: User Action (Infrastructure) ✅
- [x] Create dedicated `scripts/create-secrets-mykywa.ps1` (Failed locally - no gcloud)
- [x] Create `scripts/create-secrets-mykywa-cloudshell.sh` for Cloud Console
- [x] **ACTION REQUIRED**: User runs secret creation script in Cloud Shell
- [x] **ACTION REQUIRED**: User manually grants `Secret Manager Secret Accessor` in IAM UI

## Phase 3: Verification ✅
- [x] Fix `apphosting.yaml` merge conflicts
- [x] Push to `client-webbapp-mykywa` to trigger deployment
- [x] **DEBUG**: Run "Nuclear" permission fix (Grant to ALL service accounts)
- [x] **DEBUG**: Verify secrets exist (Confirmed)
- [x] **DEBUG**: Identify correct Backend ID (`studio`)
- [x] **DEBUG**: Run FINAL corrected batch grant command
- [x] (User) Retry deployment in Firebase Console
