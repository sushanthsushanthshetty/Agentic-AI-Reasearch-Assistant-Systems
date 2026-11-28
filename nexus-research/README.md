# Nexus Research — Agentic AI Research Platform

Nexus Research is an agentic academic research assistant and literature synthesis platform. It autonomously decomposes research questions into subtasks, retrieves literature across open repositories (arXiv, Semantic Scholar, Crossref, OpenAlex), verifies citations against canonical registries to prevent hallucinations, and synthesizes structured, evidence-backed research briefs tailored to your audience perspective.

---

## Key Features

- **Agentic Planning & Multi-Source Retrieval**: Queries peer-reviewed journals and preprints concurrently from arXiv, Semantic Scholar, Crossref, and OpenAlex. Deduplicates records by title and canonical DOI.
- **Citation Verification & Integrity Hub**: Audits citations against Crossref HTTP endpoints and OpenAlex retraction indices. Highlights grounded citations and flags fictitious or retracted literature.
- **Dynamic Network Graph Visualizations**: Interactive SVG force-directed graphs (`NetworkGraph`) that reflect live query progression, sources retrieved, and verified citations. Includes accessible keyboard navigation, tooltips, and ambient motion.
- **Expanded Workspace Home Dashboard**:
  - **W1. Greeting Header**: Time-aware greeting with local date.
  - **W2. Metric Row**: 4 stat cards with tabular figures, true week-over-week deltas, and real trend sparklines.
  - **W3. Verification Ring**: Circular score ring illustrating the 30-day verified citation share, plus count legends.
  - **W4. Integrity Alerts**: Surfaces flagged, retracted, or unverified publications from past runs.
  - **W5. Continue Where You Left Off**: Resumes or retries in-progress, paused, or failed runs.
  - **W6. Research Input**: Rapid query formulation with suggested research topics and keyboard shortcuts.
  - **W7. Activity Chart**: 14-day Recharts bar chart with toggle between Sessions and Sources retrieved, including screen-reader summaries.
  - **W8. Recent Sessions**: Filterable session ledger with status tabs (All, Completed, Running, Failed).
  - **W9. Saved Papers Shelf**: Bookmarks library for high-impact literature.
  - **W10. Quick Actions**: Shortcuts for new surveys, DOI checks, and one-click brief exports.
  - **W11. Role Tip Card**: Context-aware workflows tailored to Student, Academic, or Industry perspectives.
  - **W12. Notes Scratchpad**: Isolated local notes scratchpad with character counter and debounced autosave.
- **Structured Brief Exports**: Download complete syntheses in Markdown (`.md`) or bibliography entries in BibTeX (`.bib`).
- **Simulated Data Mode**: Operates out of the box without requiring external LLM API keys. Simulated records and fixture syntheses are prominently tagged with teal `Simulated` badges.

---

## Technology Stack

### Frontend
- **Framework**: React 18 (Vite build system)
- **Styling**: Tailwind CSS 3 with custom warm paper & ultramarine design tokens
- **Animations**: Framer Motion (respects `prefers-reduced-motion`)
- **Data Visualization**: Recharts & custom inline SVG components
- **State Management**: TanStack React Query & Zustand
- **Icons**: Lucide React

### Backend
- **Runtime**: Node.js & Express
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT access & refresh tokens with bcryptjs password hashing
- **Streaming**: Server-Sent Events (SSE) for real-time agent execution progress
- **Academic APIs**: Crossref REST API, arXiv API, Semantic Scholar API, OpenAlex API

---

## Getting Started

### Prerequisites
- **Node.js** (v18.0.0 or higher)
- **npm** (v9.0.0 or higher)
- **MongoDB** running locally on port 27017 or a MongoDB Atlas URI

---

### Installation Steps

1. **Clone the repository and enter the directory**:
   ```bash
   cd nexus-research
   ```

2. **Install all dependencies (root, server, and client)**:
   ```bash
   npm run install:all
   ```
   *Or install individually*:
   ```bash
   npm install
   cd server && npm install
   cd ../client && npm install
   cd ..
   ```

3. **Configure Environment Variables**:
   A pre-configured `.env` file is included in `server/.env`. You can adjust configurations as needed:

   ```env
   # Database
   MONGODB_URI=mongodb://localhost:27017/nexus-research

   # LLM Execution Mode: mock | live
   LLM_MODE=mock

   # Primary LLM API Key (optional when LLM_MODE=mock)
   INCEPTION_API_KEY=your_key_here

   # Application Ports
   PORT=5000
   NODE_ENV=development

   # Authentication Secrets
   JWT_SECRET=change_this_in_production
   JWT_REFRESH_SECRET=change_this_in_production

   # CORS Configuration
   CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
   ```

4. **Seed the Demo Researcher Account**:
   Ensure MongoDB is running, then run the seed script:
   ```bash
   cd server
   node seed-demo.js
   cd ..
   ```
   **Default Credentials**:
   - **Email**: `demo@nexus.local`
   - **Password**: `NexusDemo123!`

---

### Running the Application

You can run both the Express backend and the Vite frontend concurrently with a single command from the root directory:

```bash
npm run dev
```

- **Frontend Client**: [http://localhost:5173](http://localhost:5173)
- **Backend API Server**: [http://localhost:5000](http://localhost:5000)
- **Health Check Endpoint**: [http://localhost:5000/health](http://localhost:5000/health)

Alternatively, you can run them in separate terminals:

```bash
# Terminal 1 (Backend Server)
cd server
npm run dev

# Terminal 2 (Frontend Client)
cd client
npm run dev
```

---

## Project Structure

```
nexus-research/
├── client/                      # React frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/          # AppShell, Sidebar, TopBar, CommandPalette
│   │   │   ├── motion/          # NetworkGraph, CountUp, AnimatedSparklines
│   │   │   └── ui/              # StatusPill, LedgerRow, ResearchBrief, PipelineRail, kit
│   │   ├── pages/               # Dashboard, Research, Library, History, Integrity, Exports, Settings, Auth
│   │   ├── services/            # API client, auth service, research service, dashboard adapter
│   │   ├── store/               # Zustand auth store
│   │   └── utils/               # Constants, topic suggestions
│   └── package.json
├── server/                      # Express backend
│   ├── config/                  # Database connection
│   ├── controllers/             # Auth, research, session, integrity controllers
│   ├── middleware/              # JWT auth and error handling
│   ├── models/                  # Mongoose models (User, Session, Paper)
│   ├── routes/                  # Express route definitions
│   ├── services/                # Retrieval, citation, LLM agent services
│   ├── seed-demo.js             # Demo account seeding script
│   └── package.json
├── package.json                 # Root orchestration scripts
├── MOTION_CHANGES.md            # Motion & animation audit documentation
├── DASHBOARD_ROUND.md           # Dashboard widgets and data adapter documentation
└── BLOCKERS.md                  # Backend endpoint status and roadmap
```

---

## Available Scripts

### Root Directory
- `npm run dev` — Starts both backend (`:5000`) and frontend (`:5173`) concurrently.
- `npm run server` — Starts the backend server with nodemon.
- `npm run client` — Starts the frontend client with Vite.
- `npm run install:all` — Installs dependencies for root, client, and server.

### Client Directory (`client/`)
- `npm run dev` — Starts the Vite development server with HMR.
- `npm run build` — Compiles production-ready static assets into `dist/`.
- `npm run preview` — Locally previews the production build.

### Server Directory (`server/`)
- `npm run dev` — Starts Express with nodemon for auto-reload.
- `npm start` — Runs the Express production server.
- `node seed-demo.js` — Seeds or resets the default `demo@nexus.local` account.

---

## Verification & Testing

- **Client Production Build**:
  ```bash
  cd client && npm run build
  ```
- **Backend Health Check**:
  ```bash
  curl http://localhost:5000/health
  ```
- **Accessibility & Motion Compliance**:
  All animations pause off-screen, stop when browser tabs are hidden, and provide instantaneous static fallbacks when `prefers-reduced-motion` is enabled.
