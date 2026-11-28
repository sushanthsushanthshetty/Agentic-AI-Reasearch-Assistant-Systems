# Motion & Data Visualization Documentation

This document describes all animations, data-driven visualizations, and motion behaviors implemented in **nexus-research**. All additions strictly honor the foundational motion rule:
> **Motion must reflect real state or serve as decoration that never implies progress.** A pipeline that animates ahead of the backend is a lie.

---

## 1. Shared Network Graph (`NetworkGraph.jsx`)

- **Component Path**: `client/src/components/motion/NetworkGraph.jsx`
- **Variants**: `hero` (440x260), `panel` (320x180), `compact` (220x140).
- **Complexity Cap**: Maximum 40 nodes, 80 edges; frame computation budget under 4ms per frame.
- **Force-Directed Layout**: Computed once using a 35-iteration spring-force simulation inside `useMemo` upon data arrival. Does **not** compute per frame.

| Feature | Trigger | Properties & Timing | Data Source | Reduced Motion Fallback | Honesty Rule Compliance |
|---|---|---|---|---|---|
| **Ambient Node Drift** | Visible page (IntersectionObserver & visibilityState) | `x`, `y` translation `< 3px`, 8–12s sinusoidal cycles per node | Decorative ambient state | Off. Fixed static coordinates rendered immediately. | Clearly ambient drift with low amplitude; never advances or implies run completion. |
| **Node Status Morphing** | Status update (`pending` → `active` → `verified` / `unknown` / `retracted`) | Fill, stroke, and inner dot scale over 400ms ease-out | Real session, source, or validation status | Instant color switch (0ms) | Transitions only when backend or form state changes. |
| **Active Pulse Ring** | Node marked `active` | Scale `1 -> 1.25`, opacity `0.6 -> 0`, 2s loop | Active stage in execution | Hidden. Solid stroke with static dot. | Only active when stage is running; stops on completion. |
| **Active Edge Dash** | Edge connected to an active node | `strokeDashoffset: 16 -> 0`, 1.2s linear loop in `accent` | Path between active stages | Solid hairline in `accent` with no dash animation. | Visualizes in-flight query or citation resolution. |
| **Keyboard Focus Ring** | Tab navigation (`tabIndex=0`) | Focused node receives 2px accent dashed focus ring | User focus event | Instant standard focus ring | Meets WCAG AA keyboard accessibility. |
| **Node Tooltip** | Hover or keyboard focus | Opacity & transform tooltip card in `surface` | Node title, status, and citation metadata | Instant display | Provides full textual equivalent and accessible label. |

---

## 2. Placements & Integrations

### 2a. Authentication Page (`AuthPage.jsx`)
- **Component**: `<NetworkGraph variant="panel" />`
- **Nodes**: `query` (Identity), `sources` (Session Token), `verification` (Workspace Access).

| Interaction | Trigger | Animation Details | Data Source | Reduced Motion Fallback |
|---|---|---|---|---|
| **Valid Email Input** | User inputs valid email address | First node pulses with `accent` stroke and wash | Form state (`f.email.includes('@') && f.email.includes('.')`) | Static `active` styling without breathing ring. |
| **Submit Sequence** | Form submission (`loading = true`) | Edges sequentially illuminate (400ms each) connecting Identity → Session → Workspace | Auth request in flight | Static display of active stage without travelling dashes. |
| **Failure State** | Server auth error | Active node transitions to `retracted` (`danger`) with text "Sign-in failed" | Catch block error response | Instant switch to danger style without shake. |

---

### 2b. Landing Page Hero (`LandingPage.jsx`)
- **Component**: `<NetworkGraph variant="hero" />` inside the live demo card.
- **Badge**: Prominently displays the `Simulated` badge and the caption *"Example run, simulated data"*.

| Stage | Trigger | Animation Details | Data Source | Reduced Motion Fallback |
|---|---|---|---|---|
| **Stage 1: Query** | Loop start | Node 1 active with typewriter effect | Scripted demo fixture | Immediate full query text and Stage 5/6 completed state. |
| **Stage 2: Planning** | Step 1 | Node 1 verified, nodes 2 and 3 pending, edge 1 active | Scripted demo step | No animation; final state shown. |
| **Stage 3: Retrieval** | Step 2 | Nodes 2 and 3 active (`accent` breathing rings) | Scripted demo step | No animation; final state shown. |
| **Stage 4: Extraction** | Step 3 | Nodes 2 and 3 verified, node 4 active | Scripted demo step | No animation; final state shown. |
| **Stage 5: Verification** | Step 4 | Node 4 verified, final edge draws to synthesis node | Scripted demo step | No animation; final state shown. |
| **Stage 6: Done** | Step 5 | All nodes verified with green solid centers; 4s pause then clean reset | Scripted demo step | Static verified graph with no loop. |

---

### 2c. Dashboard Page (`DashboardPage.jsx`)

| Element | Trigger | Animation Details | Data Source | Reduced Motion Fallback |
|---|---|---|---|---|
| **Stat Card Sparklines** | Initial mount or data change | SVG `pathLength: 0 -> 1` over 500ms ease-out, area fill opacity `0 -> 0.8` | Real aggregated session trends | Instant full stroke (`pathLength: 1`) and static fill. |
| **Metric Counters** | Initial mount | Tabular numbers count up from 0 to target over 600ms linear ease | Real user session counts | Immediate final value rendered. |
| **Verification Score Ring** | Initial mount or updates | `stroke-dashoffset` animates over 700ms ease-out; center counter counts up | Real verified citation count / total citations | Ring set to target offset immediately. |
| **14-Day Activity Bars** | Initial mount | Recharts bar enter animation over 600ms with ease-out | Actual daily session counts for past 14 days | `isAnimationActive={false}`, static bars. |

---

### 2d. Research Workspace (`ResearchPage.jsx`, `PipelineRail.jsx`, `ResearchBrief.jsx`)

| Feature | Trigger | Animation Details | Data Source | Reduced Motion Fallback | Honesty Rule Compliance |
|---|---|---|---|---|---|
| **Pipeline Rail Checkmarks** | Backend reports step completion | SVG checkmark `pathLength: 0 -> 1` over 300ms ease-out | Backend `steps` array via SSE/polling | Instant full checkmark | **Advances ONLY when the backend reports it**. Indeterminate state when unknown. |
| **Pipeline Rail Active Step** | Backend reports step active | Gentle accent pulsing ring (scale `1 -> 1.12`, opacity `1 -> 0.85` over 1.8s) | Backend step status | Static accent border dot | No fake percentage progress. |
| **Word-by-Word Streaming Reveal** | Synthesis response arrives | Reveals text word-by-word at ~30ms per word. Pauses if tab is hidden. Clicking anywhere or pressing any key reveals all text instantly. | Real synthesis response from server | Text renders instantly with no timer. | Represents generative synthesis arrival without blocking user interaction. |
| **Citation Hover Link** | Hovering `[N]` in brief | Superscript highlights, corresponding row in citation ledger highlights, and matching node in NetworkGraph highlights | Citation index `N` matching verified Crossref/OpenAlex DOI | Instant highlight colors | Synchronous bidirectional lookup. |
| **Sources Column Network Graph** | Sources retrieved | Embeds `NetworkGraph variant="panel"`. Real sources pop in as nodes (`scale: 0.8 -> 1`). Verified nodes turn green. | Actual `sources` and `citations` from backend | Static node layout without scale enter. | Accurately mirrors retrieved literature count and verification status. |

---

### 2e. Integrity Hub (`IntegrityPage.jsx`)

| Feature | Trigger | Animation Details | Data Source | Reduced Motion Fallback |
|---|---|---|---|---|
| **Integrity Score Ring** | Mount or checklist item toggle | `stroke-dashoffset` animates over 400ms ease-out; center score counts up/down | Checklist passed ratio | Instant stroke offset without animation. |
| **Custom 16px Checkboxes** | Checklist click | Checkmark draws via SVG `pathLength: 0 -> 1` over 300ms; warning dash appears for unknown | User toggle state | Immediate static icon. |
| **In-Flight DOI Scan Line** | Live verification button clicked | Thin 2.5px accent line scans horizontally across card top | Loading state (`loading = true`) | Static accent rule. |
| **Verification Result Reveal** | DOI response arrives | Result card expands height from 0 to auto with opacity (250ms); status pill scales `0.9 -> 1` (150ms) | API verify response | Instant reveal. |
| **Verification Check Flags** | DOI response arrives | Verified checks draw green mark (300ms); failed checks trigger single gentle shake (`[-2, 2, -2, 2, 0]` over 200ms) | Crossref/OpenAlex audit flags | Static icons without shake. |
| **Grounded vs Hallucinated View** | Segmented tab switcher | Smooth cross-fade between views (`opacity: 0 -> 1` over 200ms) with fixed min-height to eliminate layout shifts | Curated integrity examples | Instant tab switch. |

---

### 2f. Global Polish

| Component | Trigger | Animation Details | Reduced Motion Fallback |
|---|---|---|---|
| **Page Transitions** | Route / Shell navigation | Fade-in and lift (`opacity: 0 -> 1`, `y: 8 -> 0` over 200ms ease-out) | Instant render (`opacity: 1`, `y: 0`). |
| **Shimmer Skeletons** | Loading placeholders | Shimmer wash gradient traversing left-to-right over 1.6s | Static wash background (`shimmer` disabled via `motion-reduce:animate-none`). |
| **Toast Notifications** | System notice or error | Slides in from bottom-right (`y: 16 -> 0`, `opacity: 0 -> 1` over 200ms), slides out (`y: 0 -> 8`, `opacity: 1 -> 0` over 150ms) | Instant appear/disappear. |
| **Button Micro-Interactions** | Pointer press / hover | Active press scale `scale: 0.98` over 80ms, hover background/border transition over 150ms | Scale disabled on active press (`motion-reduce:transform-none`). |

---

## 3. Performance & Verification Summary

1. **Transform & Opacity Only**: All continuous animations operate strictly on `transform` (`x`, `y`, `scale`) and `opacity`, avoiding expensive reflows.
2. **Tab Visibility & Intersection Observers**: Ambient drift and word streaming pause automatically when `document.visibilityState === 'hidden'` or when graphs scroll out of view.
3. **WCAG AA Compliance**: All graphs include `<desc>` summaries, `role="img"`, keyboard focus indicators, and accessible `aria-live` announcements for dynamic updates.
4. **Build Verification**: Production build passed with 0 errors via `vite build`.
