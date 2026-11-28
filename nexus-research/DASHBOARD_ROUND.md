# Dashboard Round Implementation Summary

This document describes the full expansion of the **nexus-research** dashboard into a comprehensive research workspace home, adhering strictly to the design system (serif display headings, paper background, ultramarine `#3449D1` accent, status palette, framed layout, and sentence-case typography).

---

## 1. Widget Inventory & Data Audit

| Widget ID | Name | Layout Grid Span | Real vs. Mock Data Source | Empty State | Notes & Behaviors |
|---|---|---|---|---|---|
| **W1** | **Greeting header** | Row 1 (12 cols) | **Real**: `useAuthStore` (`user.name`) + local time | N/A (defaults to 'Researcher') | Formats "Good morning", "Good afternoon", or "Good evening" dynamically with local date. |
| **W2** | **Metric row** (4 cards) | Row 2 (3 cols each) | **Real**: `GET /api/sessions` aggregation | 0 counts shown with tabular figures | True week-over-week deltas computed from session dates; sparklines hide if data is missing; delta text in `accent-text`. |
| **W3** | **Verification ring** | Row 3 (4 cols) | **Real**: `sessions[].citations` | "No citations checked yet" with "Check a DOI" link | Ring animated in `success` (`#1E7A4C`) over `rule`; legend displays Verified, Unknown, and Retracted counts; `Simulated` pill visible. |
| **W4** | **Integrity alerts** | Row 4 (6 cols) | **Real**: Flagged citations (`isRetracted`, unresolved DOIs) | "No issues found in your recent sessions." | Displays up to 5 alerts with strikethrough for retracted papers and status pills. Footer links to `/integrity`. |
| **W5** | **Continue where you left off** | Row 4 (6 cols) | **Real**: `sessions` where status is `running`, `failed`, `cancelled` | "Nothing in progress" with "Start new research" link | Displays thin `accent` progress bar on `wash` for running runs; Resume/Retry action buttons. |
| **W6** | **Research input** | Row 5 (12 cols) | **Real interaction** | N/A | Features `accent` button, suggested topics in neutral outline pills filling with `accent-wash`, and Cmd/Ctrl+Enter listener. |
| **W7** | **Activity chart** | Row 3 (8 cols) | **Real**: Date-bucketed counts over last 14 days | "No activity recorded for this period" with link | Recharts bar chart in `accent` with toggle for Sessions vs. Sources; includes hidden screen-reader summary. |
| **W8** | **Recent sessions** | Row 6 (8 cols) | **Real**: `GET /api/sessions` | "No sessions yet" with suggested topics | Filter tabs (All, Completed, Running, Failed) with counts; ledger row pattern; link to `/history`. |
| **W9** | **Saved papers shelf** | Row 7 (12 cols) | **Adapter**: `dashboardAdapter` (`localStorage`) | "Save papers from your research results to see them here." | Horizontal grid of saved papers with author, year, verification pill, and accessible removal action; links to `/library`. |
| **W10** | **Quick actions** | Row 6 (4 cols) | **Real actions** | N/A | Actions for "New research", "Check a DOI", and "Export last brief" (disabled with clear explanation if no completed run exists). |
| **W10b** | **Export history** | Dedicated `/exports` page | **Adapter**: `dashboardAdapter` (`localStorage`) | "No exports yet." | Tracks Markdown and BibTeX downloads; tagged with `Simulated` pill. |
| **W11** | **Role tip card** | Row 8 (6 cols) | **Real**: `useAuthStore` (`user.role`) | Defaults to Student tip | Factual role-tailored guidance for Student, Academic, and Industry profiles; links to `/profile`. |
| **W12** | **Notes scratchpad** | Row 8 (6 cols) | **Adapter**: `dashboardAdapter` (`localStorage`) | Blank textarea with placeholder | Autosaves on edit with 600ms debounce; shows character count and "Saved" status indicator. |

---

## 2. Sidebar Navigation Updates

The sidebar has been updated to sentence case, weight 500, 14px, and routes cleanly to all 8 destinations:
1. **Dashboard** (`/dashboard`)
2. **New research** (`/research`)
3. **Library** (`/library`) — Full grid of saved papers with designed empty state.
4. **History** (`/history`) — Searchable, filterable session archive with pagination.
5. **Integrity hub** (`/integrity`) — Registry audit tools and DOI verifier.
6. **Exports** (`/exports`) — Ledger of downloaded Markdown and BibTeX briefs.
7. **Profile** (`/profile`) — User role and account settings.
8. **Settings** (`/settings`) — Designed preferences for sources and default perspectives.

Active sidebar items display a sharp 2px `accent` left bar without rounded corners (`rounded-none border-l-2 border-accent`). The footer features the user avatar (initials on a `wash` circle), user name in `ink`, role in `muted`, and "Log out" as a regular-weight `muted` text link.

---

## 3. Style & Compliance Highlights

- **Sentence Case**: Removed `uppercase` and `tracking-wider`/`tracking-widest` from all labels, buttons, navigation, and section headers across the application.
- **Strict Color Semantics**: No purple, violet, lavender, or pink exists in the codebase. Disabled buttons render in `bg-rule text-muted`. Delta text uses `accent-text` with directional arrows; green is reserved strictly for verified counts and statuses.
- **Accessibility**: Screen reader summaries attached to charts (`sr-only`), focus visible indicators present, and all animations respect `prefers-reduced-motion`.
- **Responsive Layout**: Verified across 12-column desktop (1280px), 2-column tablet (768px), and 1-column mobile (375px) with zero horizontal overflow.
