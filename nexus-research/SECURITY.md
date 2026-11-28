# Security

## Reporting Vulnerabilities

Please report security vulnerabilities via email to `security@nexus-research.local`. 
We will acknowledge receipt within 48 hours and provide a timeline for resolution.

## Secret Management

- **Never commit real secrets.** The repository previously contained a hardcoded `INCEPTION_API_KEY` 
  (`sk_c32529712f26950fb947dd5d678e2037d6242dd4c109a37158b2aebe382e6ef2`) which has 
  been removed from the working tree. **This key must be rotated at the provider** (Inception Labs) 
  and purged from git history if it was ever committed using `git filter-repo` or by creating a 
  fresh repository.

- **JWT_SECRET and JWT_REFRESH_SECRET** must be replaced in production. The default dev values 
  (`dev_jwt_secret_change_me_please_32chars`) are not suitable for production use.

- Environment variables containing secrets must never appear in error messages, logs, or stack traces.

## Environment Configuration

- `NODE_ENV=production` disables debug output and enables production-safe defaults
- `helmet` is active with a sensible CSP (see server/app.js)
- Cookies are `Secure` in production, `SameSite=Strict` otherwise
- CORS allowlist is configured from config; `*` is never used with credentials

## Security Controls by Layer

### Authentication (F8)
- Refresh tokens are hashed in MongoDB, never stored in plaintext
- `POST /auth/refresh` rotates the refresh token and invalidates the old one
- bcryptjs cost factor >= 12 for password hashing
- Rate limiting on `/auth/*` (default: 10 attempts per 15min)
- Password policy: minimum 12 characters, top 10k common passwords rejected
- Login failures return generic "Invalid credentials" — no user existence enumeration
- Logout revokes the refresh token

### Input Validation (All features)
- All user input validated with a schema before use (zod)
- No raw user objects used in database queries (no `$` operators from input)
- MongoDB query operators sanitized: `$` and `.` are rejected/stripped in user-supplied keys/values
- All request bodies and query params validated with zod

### LLM Output (F3)
- LLM responses validated with zod schema before storage
- On validation failure: retry once with stricter prompt, then fall back to "unverified"
- Grounding: each synthesized field must reference at least one source ID
- Prompt injection: paper titles/abstracts wrapped in delimited blocks, treated as data only
- Control characters stripped from untrusted text
- Overly long fields truncated to defined maximum
- Request timeouts and max token limits on LLM calls
- Bounded exponential backoff for 429/5xx responses

### Server Hardening (F13)
- helmet with CSP
- CORS with explicit allowlist (never `*` with credentials)
- Request body size limits (`express.json({ limit: '100kb' })`)
- NoSQL injection protection (express-mongo-sanitize or equivalent)
- Centralized error handler: generic messages to clients, full details logged with secrets redacted
- `/health` endpoint with no sensitive data
- `trust proxy` only if reverse proxy is configured, documented in README

### Data Handling (F5, F6, F10)
- DOIs validated by syntax (`10.<registrant>/<suffix>`) then resolved against Crossref
- Retraction status checked via Crossref or OpenAlex; retracted papers flagged prominently
- Never mark a paper as credible based on DOI presence alone
- Export includes retraction and verification status
- All user-controlled text escaped for target format (BibTeX special chars, Markdown injection)

## Secret Scan (Phase 5)

1. **Regex scan** for common key patterns (`sk-`, `sk_`, `AKIA`, `-----BEGIN`, `password=`, 
   `secret=`, `token=`) across the repo excluding `node_modules`
2. **gitleaks** if available — confirm there are no real values
3. Findings fixed or documented with accepted risk in this file

## Dependency Audit

- `npm audit --omit=dev --audit-level=high` runs in `server/` and `client/`
- Upgrades where non-breaking are applied
- Anything blocking is documented with an accepted risk reason

## Static Analysis

- `eslint` with `eslint-plugin-security` runs on every commit
- High-severity findings are fixed; medium are reviewed and either fixed or documented
- `semgrep` may also be run as a supplementary check

## Configuration Check

When `NODE_ENV=production`:
- [ ] helmet is active
- [ ] cookies are `Secure`
- [ ] CORS allowlist is set (not `*`)
- [ ] debug output is disabled
- [ ] `trust proxy` is only set if reverse proxy is configured

---

*This document was created as part of the security hardening initiative (F1).*