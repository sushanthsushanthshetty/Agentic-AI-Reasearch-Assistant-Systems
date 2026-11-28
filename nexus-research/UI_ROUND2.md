# UI Round 2: Modernization, Regression Fixes, and Component Polish

This document details all regressions fixed, components created/updated, and architectural decisions made across the **nexus-research** frontend.

---

## 1. Regressions Fixed (Section 1)

| Where | Problem Identified | Resolution |
|---|---|---|
| **Landing, top right** | "Start Research" button had dark text (`text-inverse`) on dark background, failing contrast | Updated to `bg-accent` with `text-accent-on` (`#FFFFFF`), achieving >4.5:1 WCAG AA contrast ratio |
| **All sidebars** | Nav labels were ALL CAPS (`uppercase tracking-[0.08em]`) | Converted to sentence case (`text-[14px] font-medium`), removed `uppercase` and letter spacing |
| **Dashboard stat cards** | Green `+12% this week` was used decoratively | Replaced with `accent-text` and an up arrow (`↑ 12% this week`). Reserved `success-text` strictly for verified citations count |
| **Workspace button** | "Initiate Research" disabled state rendered lavender (`opacity-50` over `#3449D1`) | Implemented strict disabled styles: `bg-rule text-muted border-transparent cursor-not-allowed opacity-100` |
| **Integrity Hub comparison** | Grounded vs Hallucinated used arbitrary green/rose text | Restyled Grounded with `bg-success-wash border-success-wash text-success-text` and Hallucinated with `bg-danger-wash border-danger-wash text-danger-text` |
| **Integrity Hub checklist** | Default browser HTML checkboxes | Implemented custom 16px interactive checkboxes: filled `success` with check icon when passing, filled `warning` with question mark when unknown, and outlined empty box when failing |
| **Login inputs** | Blue Chrome/WebKit autofill background | Added WebKit autofill override in `index.css` forcing `-webkit-box-shadow: 0 0 0px 1000px var(--color-surface) inset` and `-webkit-text-fill-color: var(--color-ink)` |
| **Login left panel** | Left panel had only a title and unstyled raw SVG | Built comprehensive left panel with display serif headline, explanatory copy, node illustration recolored to `accent` and `wash`, and a 3-item verified capabilities checklist |
| **Logout button** | Bold underlined link | Replaced with regular weight (`font-normal`), `text-muted`, transitioning to `text-ink` on hover |
| **Prohibited colors** | Purple, violet, and raw hexes in badges and cards | Replaced all instances of `violet-`, `emerald-`, `rose-`, `primary-` with design system tokens: `accent`, `success`, `warning`, `danger`, `simulated`, `rule`, `muted`, and `ink` |

---

## 2. Landing Page Enhancements (Section 2)

1. **Hero Live Demo Panel**:
   - Built an interactive live demonstration card featuring a typewriter animation that types a research question.
   - Connected an execution rail advancing through: *Query interpreted* → *Planning subtasks* → *Retrieving sources* → *Extracting knowledge* → *Verifying citations* → *Done*.
   - Integrated `prefers-reduced-motion` detection that renders the completed state immediately without interval timers.
   - Labeled with the required caption: *"Example run, simulated data"*.
2. **Source Strip**:
   - Horizontal banner featuring academic data source wordmarks: `arXiv.org`, `Semantic Scholar`, `Crossref Works`, and `OpenAlex` separated by hairline dividers.
3. **How It Works**:
   - Four numbered columns: **01 Plan**, **02 Retrieve**, **03 Verify** (with link to `/integrity`), and **04 Synthesize**. Each equipped with an `accent` icon and description.
4. **Bento Feature Grid**:
   - 3-column bento layout featuring:
     - Tall Card: *Research Integrity* with an embedded mock DOI verification ledger.
     - Card 2: *Agentic Planning*.
     - Card 3: *Multi-Source Retrieval*.
     - Wide Card: *Export to Markdown and BibTeX* with format pills.
5. **Integrity Explainer**:
   - Two-column layout with verification criteria bullets on the left and a mock citation verification ledger on the right using `StatusPill`.
6. **Example Brief**:
   - Embedded interactive `ResearchBrief` block displaying sample oncology findings and citations, badged with `Simulated data`.
7. **FAQ Accordion**:
   - Four expandable FAQ questions with `accent` chevrons covering sources, verification methodology, pricing/academic access, and simulated mode.
8. **Call to Action & Footer**:
   - `accent-wash` panel with display serif headline *"Start with one question."* and primary action button.
   - Footer with product links, sign-in shortcut, hairline top border, and *"Simulated data is labeled wherever it appears."* note.

---

## 3. Dashboard Redesign (Section 3)

1. **Greeting Header**:
   - Dynamic time-of-day greeting (*"Good morning"*, *"Good afternoon"*, *"Good evening"*), displaying the user's first name in display serif beside the localized date.
2. **Metric Row with Sparklines**:
   - 4 metric cards (Total sessions, Sources retrieved, Papers summarized, Citations verified) with Recharts sparklines in `accent` (activity) and `success` (verified citations).
3. **Verification Score Ring**:
   - Circular SVG progress ring indicating the proportion of verified citations over the last 30 days in `success` green, labeled with a `Simulated` badge.
4. **Activity Bar Chart**:
   - 14-day Recharts bar chart tracking session runs per day with `accent` bars, `rule` gridlines, and clean typography.
5. **Research Input Card**:
   - Fast query input with *"Press Enter to run"* hint and suggested topic pills that highlight in `accent-wash`.
6. **Recent Sessions Ledger**:
   - Full ledger table view displaying question, source counts, verification stats, date, and color-coded status pills.
7. **Empty State**:
   - Clean display-serif *"No sessions yet"* fallback with suggested prompt shortcuts.

---

## 4. Research Workspace Polish (Section 4)

1. **Pipeline Execution Rail**:
   - Vertical rail (`PipelineRail`) with status-dependent dot markers, connecting lines, and real-time step details.
   - Framer Motion transition with 300ms ease and fallback under `prefers-reduced-motion`.
2. **Source Cards**:
   - Relevance score progress bar, publisher venue, author list, expand/collapse abstract button, and interactive **Save/Bookmark** toggle.
3. **Source Filter Chips**:
   - Count-badged chips (`All`, `arXiv`, `Semantic`, `Crossref`). Selected chip highlighted in `bg-accent-wash border-accent text-accent-text`.
4. **Synthesis Area & Citation Linking**:
   - Answer presented in display serif typography.
   - Interactive superscript citation markers (`[1]`, `[2]`) that highlight and scroll directly to the corresponding row in the citation ledger.
   - Toolbar with Copy, Export Markdown, and Export BibTeX actions.
   - Export buttons disabled with explanatory tooltip when running on simulated mock data.
5. **Empty State & Shortcuts**:
   - Pre-run state renders a subtle SVG dotted-grid background with *"Your brief will appear here"*.
   - Keyboard shortcut: **Cmd/Ctrl + Enter** to trigger synthesis from anywhere in the input.
6. **Mobile Responsiveness**:
   - Collapsible accordion sections for query controls, brief output, and source lists on small viewports.

---

## 5. Integrity Hub and Authentication (Section 5)

1. **Integrity Hub**:
   - Header card with display serif title.
   - 4-item credibility checklist with interactive custom 16px checkboxes (toggling through Pass, Unknown, Fail) and dynamic circular score ring (*"X of 4 checks passed"*).
   - Direct DOI verification tool with 3 distinct result states: *Verified*, *Not found*, and *Could not check* (network/service failure).
   - Expandable Safe Referencing FAQ section.
2. **Authentication Screen**:
   - Left promotional panel with `accent` and `wash` node graph and verified workflow bullet points.
   - Segmented Sign In / Sign Up toggle.
   - Quick-fill button for the local demo account (`demo@nexus.local`).
   - Removed unverifiable institution count claims.

---

## 6. Shell & Navigation Polish (Section 6)

1. **Sidebar**:
   - Sentence-case navigation items with 2px `accent` active left indicator.
   - User avatar circle showing initials on a `wash` background with role badge and clean logout action.
2. **Top Bar & Command Palette**:
   - Display serif page title.
   - Global **Cmd/Ctrl + K** command palette allowing keyboard search and navigation between pages and recent sessions.
3. **Toasts**:
   - Notification toast component with hairline borders for system feedback.
4. **Mock Data Banner**:
   - Persistent top frame banner using `simulated-wash` and `simulated-text`.

---

## 7. Deviations & Preserved Behaviors

- **Routes & API Calls**: All original endpoints (`/api/auth/*`, `/api/research/*`, `/api/sessions/*`, `/api/integrity/*`) remain unchanged.
- **Mock Mode**: Fully retained; mock data is labeled across all cards, badges, and banners.
- **Recharts Dependency**: Leveraged the existing `recharts` package for sparklines and activity charts without adding external charting libraries.
