# Decisions Document

## Tech Stack Resolution

The repository was described as "Node.js/Express/MongoDB" but the actual codebase is:
- **Backend**: Node.js with Express, Mongoose, and `.env` configuration
- **Frontend**: React 18 with Vite, TanStack React Query, Zustand, Tailwind CSS
- **LLM Provider**: Inception API ( Anthropic-like ) with optional mock mode

## INCEPTION_API_KEY Decision

- **Decision**: Keep `INCEPTION_API_KEY` as the primary LLM key, but remove the hardcoded value
- **Rationale**: The `llm.service.js` uses `process.env.INCEPTION_API_KEY`; removing it would break the live mode path. Instead, replace the value with a placeholder and document that users must provide their own key.
- **Action**: Replace `sk_c32529712f26950fb947dd5d678e2037d6242dd4c109a37158b2aebe382e6ef2` with `your_inception_api_key_here` in all files

## MONGODB_URI Inconsistency

- **Decision**: Keep `mongodb://localhost:27017/nexus-research` as the single source of truth
- **Rationale**: Both `localhost` and `127.0.0.1` resolve to the same address, but having them in different env files is confusing. The root `.env` and server `.env` both have this value; we keep one documented default.
- **Action**: Remove the duplicate; ensure only one `.env` file defines `MONGODB_URI`

## LLM Mode Decision

- **Decision**: `LLM_MODE=mock|live` (default `mock` when no key is set, `live` only when a key is present)
- **Rationale**: The existing code in `llm.service.js` uses `hasKey()` to check for `INCEPTION_API_KEY`. We'll make this explicit with an `LLM_MODE` env variable.
- **Action**: Add `LLM_MODE` to env files, default to `mock`, set to `live` when `INCEPTION_API_KEY` is present

## Provider Decision

- **Decision**: Primary provider = Inception API (using `INCEPTION_API_KEY`). Anthropic API is documented as optional/adapter.
- **Rationale**: The codebase centers on `INCEPTION_API_KEY` / `claudeComplete` in `llm.service.js`. We keep `ANTHROPIC_API_KEY` as optional but remove it from the critical path unless explicitly needed.
- **Action**: Keep `ANTHROPIC_API_KEY` in `.env.example` as optional documentation, but do not make it a required env var.

## JWT Secrets

- **Decision**: `JWT_SECRET` and `JWT_REFRESH_SECRET` must be replaced in production
- **Rationale**: Default dev secrets are present in `.env.example` and `.env`. These must be rotated for any production deployment.
- **Action**: Document in SECURITY.md; keep dev defaults but warn users

## CORS Configuration

- **Decision**: Change from `CORS_ORIGINS=*` to a configured allowlist
- **Rationale**: The backend currently has `cors({ origin: true })` which allows all origins. This is insecure with credentials.
- **Action**: Add CORS allowlist from config, require explicit origins

## Helmet CSP

- **Decision**: Add helmet with sensible CSP
- **Rationale**: Helmet is already a dependency but `crossOriginResourcePolicy: false` is set. We'll configure a proper CSP.
- **Action**: Configure helmet with appropriate directives for the app

## Export Format Priority

- **Decision**: Implement Markdown and BibTeX export first; PDF export only if a maintained library is available
- **Rationale**: The features list F10 calls for Markdown and BibTeX; PDF depends on third-party libraries that may not be maintained.
- **Action**: Implement Markdown (using marked or printJS) and BibTeX (manual formatting or dev dependency); note PDF as future item

## Testing Strategy

- **Decision**: Use Vitest for unit tests (matching frontend package.json devDependencies) and integration tests with mongodb-memory-server
- **Rationale**: Frontend devDependencies include Vitest; backend doesn't have a test runner configured yet.
- **Action**: Set up Vitest for both server and client; use mongodb-memory-server for integration tests

## Feature Flag for Citation Graph

- **Decision**: `FEATURE_CITATION_GRAPH=true` enables the endpoint
- **Rationale**: F11 requires the feature to be behind a flag so it can be toggled without code changes.
- **Action**: Add `FEATURE_CITATION_GRAPH` to env config; route returns 404 when off