# Architecture Decision Records

## ADR-001 — Modular monolith for the P0 API

- **Status:** Accepted
- **Date:** 2026-12-02
- **Decision:** Use one NestJS deployment with explicit review, analyzer, AI, issue, patch, session, and sample module boundaries. Keep domain packages free of NestJS, provider SDKs, and storage details.
- **Reason:** P0 needs strong boundaries and testability, but not the deployment cost or distributed failure modes of microservices.
- **Consequence:** Modules may be extracted later if measured scale requires it; they are not separate services in Stage 1.

## ADR-002 — Bounded in-memory storage for guest P0 sessions

- **Status:** Accepted
- **Date:** 2026-12-02
- **Decision:** Store guest sessions in memory behind `SessionStore`, with opaque hashed tokens, a 30-minute sliding TTL, and a configured capacity. Do not add PostgreSQL or Redis in P0 Stage 1.
- **Reason:** This is the smallest storage that satisfies temporary guest ownership for a single replica.
- **Consequence:** Sessions disappear on restart and are not shared across replicas. P1 persistence requires a separate approved migration and repository implementation.

## ADR-003 — Gemini model and key are operator configuration

- **Status:** Accepted
- **Date:** 2026-12-02
- **Decision:** Keep AI disabled by default. When enabled in Stage 4, require both `GEMINI_API_KEY` and `GEMINI_MODEL`; never hardcode a model alias or expose either value to the web build.
- **Reason:** Available models, quota, and project access are deployment-specific and must be verified rather than invented.
- **Consequence:** Stage 1 has no Gemini SDK integration and readiness never depends on Gemini.

## ADR-004 — P0 language boundary is JavaScript and TypeScript only

- **Status:** Accepted
- **Date:** 2026-12-02
- **Decision:** Shared contracts accept only `javascript | typescript` and `node | browser`. TypeScript analysis will be syntax/rule based, not type-aware, in Stage 3.
- **Reason:** This matches SPEC-18 scope and keeps the first analyzer ruleset understandable and testable.
- **Consequence:** Python, Java, project resolution, multi-file analysis, and type-aware TypeScript remain out of scope until an adapter passes its contract tests and P1 is approved.
