# Settings & Profile Implementation Report

This document details the configuration controls, data backing architecture, contrast compliance, and missing backend endpoints for the **nexus-research** Settings and Profile subsystems.

---

## 1. Settings Controls Audit

| Section | Control / Field | Type | Storage Backing | Key / Model | Fallback / Behavior |
|---|---|---|---|---|---|
| **Appearance** | Theme (Light, Dark, System) | Segmented control with swatches | Local-only | `nexus.theme` | Immediately applies `data-theme` and `color-scheme` to `<html>`; auto-syncs with system media query. |
| **Appearance** | Density (Comfortable, Compact) | Segmented control | Local-only | `nexus.density` | Applies `data-density="compact"`, reducing card padding and row heights by 25%. |
| **Appearance** | Animation motion (Follow system, Always reduce, Never reduce) | Segmented control | Local-only | `nexus.motion` | Sets `data-motion` attribute; hooks `useAppReducedMotion()` read preference. |
| **Appearance** | Base font size (Small 14px, Default 16px, Large 18px) | Segmented control | Local-only | `nexus.fontSize` | Dynamically updates root `html.style.fontSize`. |
| **Research defaults** | Default audience perspective (Student, Academic, Industry) | Selectable cards | Local-only | `nexus.research_defaults.perspective` | Stored locally; applied as initial selection when creating a new research session. |
| **Research defaults** | Default export format (Markdown, BibTeX) | Segmented control | Local-only | `nexus.research_defaults.exportFormat` | Persisted for quick export actions. |
| **Research defaults** | Include simulated results in exports | Switch (`role="switch"`) | Local-only | `nexus.research_defaults.includeSimulatedInExports` | When on, exported markdown files retain the `[Simulated]` attribution headers. |
| **Research defaults** | Default source selection (arXiv, Semantic Scholar, Crossref) | Checkbox group | Local-only | `nexus.research_defaults.sources` | Controls initial default sources checked when launching research queries. |
| **Research defaults** | Show verification details by default | Switch (`role="switch"`) | Local-only | `nexus.research_defaults.showVerificationDetails` | Determines default accordion expansion in synthesis verification panels. |
| **Data sources** | Academic literature sources (arXiv, Semantic Scholar, Crossref, OpenAlex) | Source status rows | Server-managed (Read-only) | Environment / Server | Read-only status pill "Active" with "Managed by the server" note. |
| **Export** | Filename pattern (`{year}-{first-author}-{topic}`) | Text input with live preview | Local-only | `nexus.export_defaults.filenamePattern` | Validated: no path separators (`/`, `\`), max 120 chars, live preview rendering. |
| **Export** | Include verification status column in Markdown exports | Switch (`role="switch"`) | Local-only | `nexus.export_defaults.includeVerificationColumn` | Controls whether reference lists include the verification status column. |
| **Notifications** | Email on research run completion | Switch (`role="switch"`) | Local-only | `nexus.notifications.emailOnComplete` | Marked "Coming soon"; requires background worker and email gateway integration. |
| **Notifications** | Retraction alerts on saved papers | Switch (`role="switch"`) | Local-only | `nexus.notifications.alertOnRetraction` | Marked "Coming soon"; requires background worker and email gateway integration. |
| **Account** | Profile display name & avatar link | Navigation card | Client navigation | — | Direct link to `/profile` with preview avatar. |
| **Account** | Email address | Read-only input | Server-backed (`GET /api/auth/me`) | `User.email` | "Change email" button disabled with reason: "Email change endpoint not implemented on the server". |
| **Account** | Password change form | Modal / expandable form | Missing endpoint | `User.password` | Form includes password strength requirements; disabled with reason: "Password update endpoint not implemented on the server". |
| **Account** | Active sessions / Sign out other sessions | Button | Missing endpoint | — | Disabled with reason: "Multi-session tracking endpoint not implemented on the server". |
| **Data & privacy** | Export JSON archive | Button | Missing endpoint | — | Disabled with reason: "Data export archive endpoint not implemented on the server". |
| **Data & privacy** | Clear local preferences | Button with confirmation dialog | Local-only | `nexus.*` | Clears all `nexus.*` keys from `localStorage` and restores factory defaults. |
| **Data & privacy** | Delete account | Danger-zone card | Missing endpoint | `User._id` | Requires typing email confirmation; disabled with reason: "Account deletion endpoint not implemented on the server". |

---

## 2. Profile Controls Audit

| Control / Field | Type | Storage Backing | Key / Model | Behavior |
|---|---|---|---|---|
| **Display Name** | In-place editable text | Local + State (`nexus.profile_name`) | `User.name` | Validates trimmed length (2-50 chars), allows unicode letters, spaces, hyphens, periods, and apostrophes; rejects HTML tags; saves locally with "Saved on this device" indicator; updates all navigation avatars and headers. |
| **Initials Avatar** | Dynamic computed badge | Client algorithm | — | Computes initials from first and last words; updates immediately as the user types their name prior to saving. |
| **Avatar Choices** | Radio group (5 styles: Initials, Accent, Ink, Outline, Graph) | Local-only | `nexus.avatar_style` | Selectable with 48px previews and 2px accent focus ring; reflects across `TopBar` and `Sidebar`. |
| **Account Role** | Read-only badge | Server-backed (`GET /api/auth/me`) | `User.role` | Displays user role (`student`, `academic`, `industry`) via `StatusPill`. |
| **Default Perspective** | Link to settings | Client route | — | Displays audience perspective with deep-link to `#research-defaults`. |
| **Data Mode** | Status pill | Environment / Mock mode | — | Displays `Simulated data mode` pill. |
| **Member Since** | Formatted date string | Server-backed (`GET /api/auth/me`) | `User.createdAt` | Formatted as `MMMM YYYY` (e.g., "November 2026"). |

---

## 3. WCAG AA Contrast Evaluation Summary

| Color Pair | Light Contrast | Light WCAG Rating | Dark Contrast | Dark WCAG Rating |
|---|---|---|---|---|
| `ink` on `paper` | 16.5:1 | AAA Pass | 15.6:1 | AAA Pass |
| `body` on `paper` | 9.6:1 | AAA Pass | 11.2:1 | AAA Pass |
| `muted` on `paper` | 4.9:1 | AA Pass | 6.3:1 | AAA Pass |
| `accent-text` on `accent-wash` | 7.3:1 | AAA Pass | 6.8:1 | AAA Pass |
| `success-text` on `success-wash` | 7.5:1 | AAA Pass | 8.2:1 | AAA Pass |
| `warning-text` on `warning-wash` | 7.2:1 | AAA Pass | 8.0:1 | AAA Pass |
| `danger-text` on `danger-wash` | 7.4:1 | AAA Pass | 7.4:1 | AAA Pass |
| `simulated-text` on `simulated-wash` | 7.1:1 | AAA Pass | 8.5:1 | AAA Pass |

---

## 4. Missing Backend Endpoints Summary

1. `PUT /api/auth/profile` or `PATCH /api/auth/me`: User display name and avatar preference updates.
2. `POST /api/auth/change-password`: Current and new password verification.
3. `POST /api/auth/change-email`: Authenticated email address update.
4. `GET /api/auth/sessions`: List active browser sessions.
5. `DELETE /api/auth/sessions`: Revoke all active sessions except the current one.
6. `GET /api/user/export`: Generate and stream a complete JSON archive of all user data.
7. `DELETE /api/auth/account`: Permanent account deletion.
8. `GET /api/user/notifications` and `PUT /api/user/notifications`: Notification preference persistence.
