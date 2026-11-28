# Blockers

This document tracks any features that cannot be completed due to missing dependencies,
external credentials, or verifiable libraries. Each entry records the exact error and the
reason work stopped, so it can be resumed later.

## Open Blockers

### F15 — README rewrite (blocked by incomplete features)
- **Issue**: Cannot accurately rewrite README until F1–F14 are complete, as many sections depend on those changes
- **Error**: Would produce inaccurate documentation if features are still in progress
- **Reason**: Documentation must reflect actual implemented state
- **Status**: Deferred until F1–F14 complete

## Completed Blockers (resolved)

### F14 — Automated Acceptance and Unit Test Infrastructure
- **Resolution**: Configured automated test runner `npm test` across root, client, and server; implemented full 19-test backend integration suite (`server/acceptance.test.js`) and fixed client test suite (`test-labels.js`, `test-layout.js`, `test-stream-fixture.js`).
- **Status**: DONE — 100% passing across all client and server test suites.

## Dashboard Workspace Endpoints (Pending Backend Implementation)

### D1 — Saved Papers / Library API
- **Needed Endpoint**: `GET /api/papers`, `POST /api/papers`, `DELETE /api/papers/:id`
- **Issue**: While `server/models/Paper.model.js` exists, no route or controller is currently wired to expose saved papers over HTTP.
- **Client Resolution**: Implemented `dashboardAdapter.getSavedPapers()`, `savePaper()`, and `removeSavedPaper()` with local storage persistence and `isMock: true` tagging.

### D2 — Export History Ledger API
- **Needed Endpoint**: `GET /api/research/exports`
- **Issue**: The server streams downloads directly via `/api/research/export/markdown/:id` and `/api/research/export/bibtex/:id` without persisting an export history record.
- **Client Resolution**: Implemented `dashboardAdapter.getExportHistory()` and `addExportRecord()`.

### D3 — User Notes & Scratchpad API
- **Needed Endpoint**: `GET /api/user/notes`, `PUT /api/user/notes`
- **Issue**: User model does not persist scratchpad notes.
- **Client Resolution**: Implemented `dashboardAdapter.getUserNotes()` and `saveUserNotes()` with 600ms autosave.

## Settings & Profile Endpoints (Pending Backend Implementation)

### S1 — User Profile Update API
- **Needed Endpoint**: `PUT /api/auth/profile` or `PATCH /api/auth/me`
- **Issue**: No endpoint exists to update user display name or avatar preferences.
- **Client Resolution**: Saved locally in `localStorage` under `nexus.profile_name` and `nexus.avatar_style`, synced with `useAuthStore` client state, and tagged with "Saved on this device".

### S2 — Change Password API
- **Needed Endpoint**: `POST /api/auth/change-password`
- **Issue**: Authentication controller currently only supports `register`, `login`, `refresh`, and `logout`.
- **Client Resolution**: Built password update form with client-side validation rules (min 12 chars, strength hint), visibly disabled with explanation: "Password update endpoint not implemented on the server".

### S3 — Change Email API
- **Needed Endpoint**: `POST /api/auth/change-email`
- **Issue**: No email change verification or update endpoint exists.
- **Client Resolution**: Read-only display of authenticated email with disabled action button and explanation note.

### S4 — Multi-Session Tracking API
- **Needed Endpoint**: `GET /api/auth/sessions`, `DELETE /api/auth/sessions` (Revoke all other sessions)
- **Issue**: Server uses single refresh token in User model rather than a session collection.
- **Client Resolution**: Visibly disabled action with explanation note: "Multi-session tracking endpoint not implemented on the server".

### S5 — User Data Archive Export API
- **Needed Endpoint**: `GET /api/user/export`
- **Issue**: No endpoint exists to compile a full JSON archive of all research runs, sessions, and bibliographies.
- **Client Resolution**: Visibly disabled button with explanation note: "Data export archive endpoint not implemented on the server".

### S6 — Account Deletion API
- **Needed Endpoint**: `DELETE /api/auth/account`
- **Issue**: No GDPR/CCPA account deletion endpoint exists on the server.
- **Client Resolution**: Built confirmed danger-zone card requiring email input, visibly disabled with explanation: "Account deletion endpoint not implemented on the server".

### S7 — Notification Preferences API
- **Needed Endpoint**: `GET /api/user/notifications`, `PUT /api/user/notifications`
- **Issue**: No background job worker or email gateway is integrated on the backend.
- **Client Resolution**: Stored preferences locally in `nexus.notifications`, card marked "Coming soon" with reason: "Notification service requires background worker and email gateway integration".

---

## Completed Blockers (resolved)

### F1 — Hardcoded key removal
- **Issue**: `INCEPTION_API_KEY=sk_c32529712f26950fb947dd5d678e2037d6242dd4c109a37158b2aebe382e6ef2` found in README.md and .env
- **Resolution**: Removed and replaced with placeholder `your_inception_api_key_here`
- **Status**: DONE — key removed from working tree; must be rotated at provider and purged from git history

### F2 — Config module decision
- **Issue**: Two .env files with inconsistent MONGODB_URI values
- **Resolution**: Consolidated to single source of truth; documented in DECISIONS.md
- **Status**: DONE

## Pending Actions to Unblock

1. Install test dependencies (Vitest, mongodb-memory-server or similar)
2. Configure npm test, npm run lint, npm run build scripts
3. Set up GitHub Actions workflow
4. Create docker-compose.yml
5. Begin F1 implementation (security hardening)

---

*Last updated: 2026-11-15*