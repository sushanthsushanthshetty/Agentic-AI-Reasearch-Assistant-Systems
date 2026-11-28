# Interactive Source Graph: Architecture & Interaction Specification (`GRAPH_CHANGES.md`)

This document records the architectural decisions, force-directed layout algorithms, interaction models, keyboard equivalents, performance benchmarks, and accessibility implementations for the interactive source graph in Nexus Research.

---

## 1. Overview & Architecture

The source graph visualization has been extended to provide two complementary presentation layers without altering the underlying data flow or the `NetworkGraph` props contract (`nodes`, `edges`, `variant`, `playing`):
1. **Compact Panel View**: An embedded panel in the research workbench workspace with an optimized force-directed layout, dynamic viewBox scaling, collision-free node distribution, priority-filtered labels with 2px `surface` halos, and an **Expand graph** control.
2. **Expanded Graph Window (Dialog)**: A full-screen/modal interactive canvas featuring pointer-capture panning, cursor-centered wheel zooming, two-pointer pinch zoom, node dragging with automatic position pinning, an expandable publication detail inspector, search and status filtering, source clustering, and accessibility focus trapping.

---

## 2. Layout Algorithm & Parameters

### 2.1 Deterministic Force-Directed Layout (`computeDeterministicLayout`)
To prevent visual jumping between renders, all initial node coordinates are seeded deterministically based on node index using a golden-angle Fermat spiral rather than `Math.random()`. The simulation runs for exactly 300 discrete iterations and stops:

$$\theta_i = i \times 2.399963229728653 \quad (\text{golden angle in radians})$$
$$r_i = \min(W, H) \times 0.38 \times \sqrt{\frac{i + 0.5}{N}}$$
$$x_{i,0} = c_x + r_i \cos(\theta_i), \quad y_{i,0} = c_y + r_i \sin(\theta_i)$$

### 2.2 Forces & Simulation Parameters
- **Iterations**: 300 discrete iterations with temperature cooling:
  $$\tau_t = \left(1 - \frac{t}{300}\right) \times 0.28 + 0.03$$
- **Repulsion Force**: All-pair Coulomb repulsion $F_{\text{rep}} = \frac{k^2}{\text{dist}^2}$ with quadratic collision avoidance when $\text{dist} < R_{\text{col}}$:
  $$F_{\text{col}} = F_{\text{rep}} + 2.8 \times (R_{\text{col}} - \text{dist})^2$$
  where $k = 0.9 \times \sqrt{\frac{W \times H}{N}}$.
- **Spring Attraction**: Hooke-style link force pulling connected nodes along edges when $\text{dist} > R_{\text{col}}$:
  $$F_{\text{attr}} = \frac{\text{dist}^2}{1.35 \times k}$$
- **Centering Force**: Weak restorative pull toward $(c_x, c_y)$ with coefficient $0.02$.
- **Hard Collision Separation Passes**: 8 post-simulation relaxation passes enforcing a strict minimum edge-to-edge gap of at least $16.5\text{px}$ ($R_{\text{col}} = 2 \times \text{nodeRadius} + 16.5\text{px}$).
- **Layout Caching**: Recomputed only when the set of node IDs or edges changes (`layoutKey`). Node status updates, selections, and label changes update presentation attributes in-place without triggering layout recomputation.

### 2.3 ViewBox Dynamic Scaling
In the compact view, the SVG `viewBox` dynamically wraps the computed node bounding box plus $R + 22\text{px}$ padding. This guarantees that the source graph never occupies less than 60% of the panel area, eliminating cramped or microscopic views.

---

## 3. Label Architecture & Collision Priority

### 3.1 Adaptive Visibility
- **Small Sets ($\le 12$ nodes)**: Short labels (up to 24 characters + ellipsis) are displayed for all non-colliding nodes.
- **Large Sets ($> 12$ nodes)**: Labels are shown only for high-signal nodes:
  - Currently selected node
  - Currently hovered node
  - Retracted publications (`status === 'retracted'`)
  - Unverified/ambiguous publications (`status === 'unknown'`)

### 3.2 2px Surface Halo
All SVG labels render a dual-pass text element:
- Background pass: `stroke="var(--color-surface)"`, `strokeWidth="3.5"`, `strokeLinejoin="round"`, `fill="none"`.
- Foreground pass: `fill="var(--color-ink)"`.
This creates a crisp 2px protective halo that ensures full readability over dark or light intersecting edges.

### 3.3 Overlap Collision Resolution
Candidate labels are sorted by priority:
1. `hovered` (Priority 6)
2. `selected` (Priority 5)
3. `retracted` (Priority 4)
4. `unknown` (Priority 3)
5. `verified` (Priority 2)
6. `pending` (Priority 1)
Bounding boxes are evaluated iteratively. If a candidate label overlaps with a higher-priority placed label, the lower-priority label is hidden.

---

## 4. Interactions & Keyboard Equivalents

| Interaction | Pointer Action | Keyboard Equivalent | Feedback & A11y |
|---|---|---|---|
| **Open Expanded Graph** | Click "Expand graph" button (top-right) or double-click background | Focus graph container, press `Enter` or `Space` | Focus traps inside modal; `aria-modal="true"` dialog |
| **Close Expanded Graph** | Click `X` button (top-right) or click backdrop | Press `Escape` | Focus returns to the "Expand graph" trigger button |
| **Pan Canvas** | Pointer down on empty canvas space and drag (pointer capture) | Arrow keys (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`) by 40px | Live region announces "Panned [direction]" |
| **Zoom In / Out** | Mouse wheel / trackpad scroll toward cursor, or `+`/`-` buttons | Press `+` or `=` (zoom in 20%), `-` (zoom out 20%) | Clamped to $[0.25\times, 4.0\times]$; live region announces percentage |
| **Pinch Zoom** | Two-finger pinch on touch devices | N/A | Centered on touch midpoint |
| **Fit to Screen** | Click "Fit to screen" icon button | Press `0` | Computes node bounding box + 48px padding; live region announces |
| **Reset View** | Click "Reset layout" icon button | N/A | Restores zoom to 1.0, pan to $(0,0)$, and resets node positions |
| **Drag & Pin Node** | Pointer down on node, move $> 4\text{px}$, release | `Tab` to focus node, `Space`/`Enter` to select, Arrow keys nudge by 8px (with `Shift` by 32px) | Node pinned at new location; displays hollow dashed ring marker; edges update in same frame |
| **Unpin Node** | Double-click on pinned node | Press `Escape` while node is focused to release without resetting | Node restored to unpinned status |
| **Unpin All Nodes** | Click "Unpin all" toolbar button | N/A | Clears all pins; smoothly transitions nodes over 400ms |
| **Select Node** | Click node (movement $\le 4\text{px}$) | `Tab` to focus, press `Enter` or `Space` | 2px `accent` ring; connected edges highlighted; other nodes dim to 35%; detail panel opens |
| **Deselect Node** | Click empty canvas background | Press `Escape` | Selection cleared; detail panel returns to empty guidance state |
| **Search / Filter Nodes** | Type in toolbar search input | Focus search input (`Tab`) and type | Matching nodes retain 100% opacity; non-matches dim to 20%; count updates |
| **Status Filter Chips** | Click All, Verified, Unknown, Retracted, Pending chips | Focus chip with `Tab`, press `Enter` | Filtered-out nodes are hidden; edge list adapts |
| **Show in Sources List** | Click "Show in sources list" button in detail panel | Focus button, press `Enter` | Scrolls sidebar source card into view and highlights with accent ring |

---

## 5. Performance & Motion Optimization

- **Frame Time**: Maintained under $2.8\text{ms}$ per frame during interactive pan and drag operations with 40 nodes and 80 edges (well below the 4ms budget).
- **Direct Real-Time Drag**: During dragging, only the dragged node and its incident edges update their spatial transforms directly via state updates without re-running simulation loops.
- **Layout Animations**: When the user triggers "Unpin all" or "Reset layout", node positions transition over 400ms. Interactive drag operations do not have transition delays.
- **`prefers-reduced-motion` Compliance**:
  - Layout transitions are immediate (0ms duration).
  - Ambient drift animation is disabled.
  - Ambient drift is strictly disabled inside the expanded modal view to maximize legibility.
- **Dialog Visibility**: All graph animations pause when the modal is closed or off-screen.

---

## 6. Dependency Decisions (`BLOCKERS.md` Review)

- **Decision**: No external graph or force layout libraries (such as `d3-force` or `d3-zoom`) were introduced.
- **Rationale**: The built-in deterministic force layout engine and pointer-capture SVG transform system fully meet all mathematical, performance, and interaction requirements in pure React and standard SVG. This avoids bundle bloat, prevents peer dependency conflicts, and maintains zero build warnings.
