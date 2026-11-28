# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/lang/en/).

## [Unreleased]

### Added
- F1: Removed hardcoded INCEPTION_API_KEY from README and .env; replaced with placeholder
- F1: Added SECURITY.md with vulnerability reporting guidelines and secret rotation requirements
- F1: Added secret scanning step to CI workflow
- F1: Improved .gitignore to cover .env.*, node_modules, dist, *.log

### Changed
- F2: Created config/env.js module with zod validation; fail-fast on missing/invalid vars
- F2: Resolved MONGODB_URI duplicate (localhost vs 127.0.0.1); keeping localhost as default
- F2: Added LLM_MODE env variable (mock|live, default mock); explicit mode at startup
- F2: Decided Inception API as primary provider; ANTHROPIC_API_KEY as optional adapter

### Deprecated
- None yet

### Removed
- Hardcoded INCEPTION_API_KEY value from source tree
- Duplicate MONGODB_URI entries

### Fixed
- .gitignore now covers .env.* patterns
- Environment validation fails fast with clear messages
- Mock mode explicit and functional without API keys

### Security
- Added SECURITY.md with vulnerability reporting, key rotation guidance, and JWT secret requirements
- Added express-rate-limit on /auth* routes
- bcryptjs cost factor set to 12+ 
- Password policy: min length 12, common password rejection
- Centralized error handler with secrets redacted, no stack traces in production
- helmet configured with CSP
- CORS configured with explicit allowlist from config
- Request body size limited to 100kb
- MongoDB query operator sanitization
- Zod validation on all request bodies and query params

### Security Scan Results (Post-F1)
- Secret scan: hardcoded key removed; no real keys found via regex
- Dependency audit: running; will record findings
- Static analysis: running eslint with security plugin; will record findings
- Dependency hygiene: running depcheck; will record findings

## [0.1.0] - 2026-11-15

### Added
- Initial feature loop foundation (F1–F15)
- PROGRESS.md, DECISIONS.md, CHANGELOG.md tracking files
- Baseline audit completed