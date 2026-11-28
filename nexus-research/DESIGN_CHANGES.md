# Design Changes & Architecture Specification

## 1. Theme System Architecture

A complete multi-theme architecture (Light, Dark, System) has been implemented using CSS variables and Tailwind CSS 3 semantic mapping.

### 1.1 Token Sets

#### Light Theme
| Token | Value | Role |
|---|---|---|
| `paper` | `#F6F5F1` | Background canvas |
| `surface` | `#FFFFFF` | Cards, panels, inputs |
| `wash` | `#ECEAE4` | Secondary surfaces, hover fills |
| `ink` | `#14161A` | Primary text and headings |
| `body` | `#3A3F47` | Paragraph and reading text |
| `muted` | `#646A74` | Captions, secondary labels |
| `rule` | `#E4E1DA` | Card and divider hairlines |
| `rule-strong` | `#B8B4AB` | Emphasized borders, unfocused inputs |
| `accent` | `#3449D1` | Primary action buttons, active links, focus rings |
| `accent-on` | `#FFFFFF` | Text on accent backgrounds |
| `accent-text` | `#2A3BB0` | Accent text on light surfaces |
| `accent-wash` | `#E9ECFB` | Tinted background for accent elements |
| `success` | `#1E7A4C` | Verified citations and passing checks |
| `success-wash` | `#E3F3EA` | Background for verified status pills |
| `success-text` | `#14532D` | Text for verified status pills |
| `warning` | `#A86212` | Unverified citations, ambiguous sources |
| `warning-wash` | `#FBF0DC` | Background for warning status pills |
| `warning-text` | `#7A4305` | Text for warning status pills |
| `danger` | `#B42318` | Retracted papers, error alerts, danger zone |
| `danger-wash` | `#FBE7E4` | Background for retracted status pills |
| `danger-text` | `#8E1B12` | Text for retracted status pills |
| `simulated` | `#0F6B6B` | Mock data indicator badge and banner |
| `simulated-wash` | `#DDF1EF` | Background for simulated data banner and pills |
| `simulated-text` | `#0B4F4F` | Text for simulated data pills |

#### Dark Theme
| Token | Value | Role |
|---|---|---|
| `paper` | `#0F1115` | Background canvas |
| `surface` | `#171A21` | Cards, panels, inputs |
| `wash` | `#1F232B` | Secondary surfaces, hover fills |
| `ink` | `#F2F2EE` | Primary text and headings |
| `body` | `#C9CCD3` | Paragraph and reading text |
| `muted` | `#8E939D` | Captions, secondary labels |
| `rule` | `#2A2E37` | Card and divider hairlines |
| `rule-strong` | `#434853` | Emphasized borders, unfocused inputs |
| `accent` | `#7C8FF5` | Primary action buttons, active links, focus rings |
| `accent-on` | `#0F1115` | Text on accent backgrounds |
| `accent-text` | `#A9B6FA` | Accent text on dark surfaces |
| `accent-wash` | `#1E2644` | Tinted background for accent elements |
| `success` | `#5FC48F` | Verified citations and passing checks |
| `success-wash` | `#1B3327` | Background for verified status pills |
| `success-text` | `#9AE6B8` | Text for verified status pills |
| `warning` | `#E0A54A` | Unverified citations, ambiguous sources |
| `warning-wash` | `#3A2D16` | Background for warning status pills |
| `warning-text` | `#F5CD86` | Text for warning status pills |
| `danger` | `#F07A6F` | Retracted papers, error alerts, danger zone |
| `danger-wash` | `#3D1F1C` | Background for retracted status pills |
| `danger-text` | `#FFB4AC` | Text for retracted status pills |
| `simulated` | `#5CC9C9` | Mock data indicator badge and banner |
| `simulated-wash` | `#15363A` | Background for simulated data banner and pills |
| `simulated-text` | `#9DE6E6` | Text for simulated data pills |

---

### 1.2 WCAG AA Contrast Evaluation

All text and background pairs meet or exceed the WCAG AA minimum requirement (4.5:1 for normal text, 3.0:1 for large text):

| Pair | Light Contrast | Light WCAG Rating | Dark Contrast | Dark WCAG Rating |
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

### 1.3 Anti-Flash Theme Script
To avoid unstyled theme flashes (FOUT), `client/index.html` executes a synchronous inline script prior to React mounting. It parses `nexus.theme` from `localStorage`, determines system preference via `window.matchMedia('(prefers-color-scheme: dark)')`, sets `data-theme` and `color-scheme` on `<html>`, and initializes density, font size, and motion preference attributes.

---

## 2. Future Item: Photo Avatar Upload Specification

When user avatar photo uploads are introduced in future sprints, the implementation must adhere to the following security and accessibility constraints:
1. **File Type Validation**: Only `image/png`, `image/jpeg`, and `image/webp` MIME types permitted. SVG and executable/binary formats are strictly rejected.
2. **File Size Limit**: Maximum file payload capped at 2.0 MB before upload.
3. **Client-Side Processing**:
   - Strip all EXIF, GPS, and camera metadata using client-side canvas redrawing.
   - Interactive square crop (1:1 aspect ratio) with preview before submission.
4. **Endpoint Required**: `POST /api/user/avatar` with multipart form data handling and CDN/S3 bucket storage.

---

## 3. Summary Stream Bug: Root Cause & Resolution

### 3.1 Root Cause
When literature synthesis was initiated, the server's synthesis generator outputs markdown with section headers (e.g., `## Summary\n\n...`). In the client's `ResearchBrief.jsx`:
1. **Unparsed Token Splitting**: The client split the active text into whitespace tokens `split(/(\s+)/)`. The first token revealed was literally `"##"`.
2. **Missing Stream Watchdog & Dangling Tokens**: If the stream stalled or paused after emitting the heading marker `"##"`, or if an SSE connection disconnected without sending a closing event (`{ done: true }`), the word reveal loop remained active indefinitely with `revealedWordCount = 1`.
3. **Infinite Blinking Cursor**: The template rendered raw text with `whitespace-pre-line` directly: `{renderInteractiveContent(visibleText)}{isStreaming && <span className="... animate-pulse" />}`, leaving the user staring at `"##"` with an endlessly blinking cursor without formatting or fallback.
4. **Silent SSE Drops**: `es.onerror` in `useResearch.js` was a silent no-op (`() => {}`), never notifying the store or UI when network dropouts or stream termination occurred.

### 3.2 Implemented Resolution
1. **Dangling Heading Sanitization**: `renderInteractiveContent` detects trailing dangling markdown tokens (`/^#{1,6}\s*$/`). Trailing heading syntax without trailing title text is rendered safely as plain text or deferred until heading text arrives, preventing heading parser failures.
2. **Proper Markdown Heading Typography**: Completed markdown headings (`^(#{1,6})\s+(.+)$`) are rendered with styled headings (`font-display font-medium text-lg/xl text-ink`) rather than printing raw `#` characters.
3. **Inactivity Watchdog (30s Timeout)**:
   - Added a 30-second chunk watchdog in `useResearch.js`. If 30 seconds elapse without new incoming SSE events while in `processing` status, the connection is closed and the session is transitioned to `failed`.
   - In `ResearchBrief.jsx`, an error state banner is rendered using the `danger-wash` background and `danger-text`:
     > "Summary stopped unexpectedly." with a dedicated **Retry** action button.
4. **Stream Closure Safety**:
   - `es.onerror` marks the session failed if dropped while processing.
   - When a stream ends or fails, `isStreaming` is strictly false, ensuring the cursor never blinks indefinitely.
5. **Automated Verification**: Created and validated test fixture `client/test-stream-fixture.js` testing partial heading streaming, mid-word stream stops, and timeout error transitions.
