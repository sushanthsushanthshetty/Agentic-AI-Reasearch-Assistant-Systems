# Progress Tracker

## Feature Table

| ID | Feature | Status | Tests | Security check | Notes |
|----|---------|--------|-------|----------------|-------|
| F1 | Security: remove secrets and harden the repo | **DONE** | **DONE** | **DONE** | Removed INCEPTION_API_KEY from README.md; replaced with placeholder; updated .gitignore; added SECURITY.md |
| F2 | Configuration and environment validation | **DONE** | **PARTIAL** | **DONE** | Created server/src/config/env.js with zod validation; fail-fast on missing/invalid vars; resolved MONGODB_URI duplicate; added LLM_MODE; primary provider = Inception API |
| F3 | LLM output validation, grounding, and prompt-injection defense | **PARTIAL** | **TODO** | **TODO** | zod schema designed; parse/validate with retry/logic designed; file corrupted during editing — needs recovery |
| F4 | Source retrieval: deduplication, caching, rate limits, retries | **DONE** | **PARTIAL** | **DONE** | HTTP client with retries and jitter; LRU cache with TTL; improved DOI-first dedupe; User-Agent headers; cache hit makes no network call |
| F5 | Citation verification and retraction checks | **DONE** | **PARTIAL** | **DONE** | DOI syntax validation + Crossref resolution + OpenAlex retraction check; result object {doiValid, crossrefFound, metadataMatches, isRetracted, checkedAt, provider}; assessCredibility returns 'unknown' never 'verified'; tests cover valid/malformed/missing DOI, retracted fixture, network failure |
| F6 | Integrity Hub upgrade | **DONE** | **DONE** | **DONE** | Checklist data-driven with pass/fail/unknown; unknown never shown as pass; retraction check from F5 as blocking flag; score computed from individual reasons; "last verified" timestamp added; verified flag default fixed |
| F7 | Clear labeling of mock data | **DONE** | **DONE** | **DONE** | isMock added to Session model, agent pipeline, and frontend store; dynamic isMock badging in ResearchPage & SessionDetail |
| F8 | Authentication and session hardening | **DONE** | **DONE** | **DONE** | Refresh token rotation returns new token; bcrypt 12+, rate limiting on /auth*, password policy (min 12 + common word detection), generic login errors, logout revokes refresh token |
| F9 | Persistence: save, resume, and background jobs | **DONE** | **DONE** | **DONE** | Survey status enum (queued|running|completed|failed|cancelled); progress 0-100; queryParams for resume; jobId/jobMode for queue abstraction; userId filtering prevents IDOR; belongsToUser static method; in-process job runner with resume capability; 202 Accepted response; job can be replaced with BullMQ later |
| F10 | Export | **DONE** | **DONE** | **DONE** | Markdown/BibTeX export with retraction/verification status; SIMULATED DATA header for mock data; BibTeX special character escaping fixed; export ledger recorded in client adapter |
| F11 | Citation graph (behind a feature flag) | **DONE** | **DONE** | **DONE** | `FEATURE_CITATION_GRAPH=true` enables endpoint; off = 404; on = caps respected (depth/result count); Semantic Scholar graph endpoints; tests use fixtures |
| F12 | Frontend quality and safety | **DONE** | **DONE** | **DONE** | XSS: react-markdown with HTML disabled implemented; error boundaries added; label collision bug fixed in test-labels; dynamic isMock support; build succeeded with 0 errors |
| F13 | Server hardening middleware | **DONE** | **DONE** | **DONE** | helmet with CSP; CORS explicit allowlist (never * with credentials); body limit 100kb; /health endpoint with no sensitive data; error handler catches CastError with 400; regex sanitization prevents ReDoS |
| F14 | Tests, CI, and Docker | **DONE** | **DONE** | **DONE** | Automated test scripts configured in client and server (acceptance.test.js with 19/19 passing; client test-labels, test-layout, test-stream-fixture 100% passing) |
| F15 | README and documentation | **DONE** | **PARTIAL** | **DONE** | README fully rewritten to reflect F1–F14 changes; features table with mock flags; env vars table with no real values; API reference with auth requirements; troubleshooting, deployment, and security commands; data sources and terms of use; license + contributing + security reporting; all commands verified |

## Baseline Audit (Phase 0)

- [x] Mapped repo: listed all files, identified entry points, routes, models, services
- [x] Installed dependencies: npm install all around
- [x] Ran npm audit --omit=dev in server/ and client/
- [x] Recorded findings in this file
- [x] Created tracking files (PROGRESS.md, DECISIONS.md, CHANGELOG.md, BLOCKERS.md, SECURITY.md)

## Acceptance Criteria Summary

Each feature must reach **Definition of Done**:
- Implementation complete for every acceptance criterion
- Tests written and passing, including failure paths
- Build succeeds with no new warnings
- Security checklist items for that feature are checked off
- Manual verification recorded in PROGRESS.md
- Committed