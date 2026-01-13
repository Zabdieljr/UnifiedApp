# Context Establishment: Architecture & Ops

**Date**: 2026-01-12
**Status**: IN_PROGRESS

## 1. Goal
Align on the "UnifiedApp" architecture to resolve environment variable and deployment issues across multiple clients.

## 2. Architecture: Branch-Based Multi-Tenancy
**Concept**: Single Codebase -> Multiple Apps.
- **Branches**: Act as "Environments" or "Clients".
- **Config**: Environment Variables are the source of truth for branding/logic switches.
- **Backend**: One Firebase Project per Client (ideal) or Logical Separation (actual state tbd).

## 3. Current Context
- **Repo**: `UnifiedApp` (Next.js + Firebase).
- **Identified Issue**: "Things are not working" when setting up new clients/environments. Suspect Env Var bleed or misconfiguration.
- **Next Step**: Analyze specific user prompt regarding the error.

## 4. Operational Protocols
- **The Library Rule**: All knowledge dumps here.
- **Ultrathink**: Applied. Psychological load low (waiting). Technical complexity High (Repo state).
