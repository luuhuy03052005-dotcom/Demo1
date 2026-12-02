# CodeMentor AI Foundation Stage 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create the runnable, strictly typed monorepo foundation required by Prompt 01 without implementing later review, Gemini, patch, or P1 features.

**Architecture:** A pnpm workspace contains three applications and four domain/infrastructure packages. Shared Zod contracts are the source for runtime validation, TypeScript types, and OpenAPI component schemas; the Nest API owns environment validation and the bounded in-memory guest-session store; the Vite app is only a real landing shell at this stage.

**Tech Stack:** Node.js 24 LTS, pnpm 10, TypeScript 7 strict, React 19, Vite 8, NestJS 12, Zod 4, Vitest 5, ESLint 10, Docker Compose, GitHub Actions.

**Spec:** `README.md`, `docs/01-product.md` through `docs/09-integration-map.md`, and `prompts/01-foundation.md` (Prompt 01 only).

## Global Constraints

- P0 supports JavaScript and TypeScript only; runtime is `node` or `browser`.
- Source code is never executed, imported, evaluated, or sent to Gemini in Stage 1.
- TypeScript is strict; package versions are exact; the Node and pnpm versions are pinned.
- Gemini configuration is server-only and disabled unless explicitly configured; no API key is committed.
- Guest sessions use opaque HttpOnly, SameSite=Lax cookies and a bounded in-memory TTL store.
- Do not implement P1/P2, production mocks, review CRUD, analyzer behavior, or Gemini calls in this stage.

## Review Focus

- Multibyte UTF-8 code must be limited by bytes, not JavaScript string length; contract tests pin the 50 KiB boundary.
- Whitespace-only source must fail validation even though it is non-empty; contract tests pin this input.
- CRLF input must normalize exactly once to LF while preserving all other whitespace; contract utility tests pin this behavior.
- Expired guest sessions must never be revived by lookup; session-store tests use a controllable clock.
- A full session store must reject new records after expired records are cleaned instead of evicting active sessions; store tests pin capacity behavior.

---

### Task 1: Workspace toolchain and package boundaries

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `.nvmrc`, `.npmrc`, `.gitignore`
- Create: `tsconfig.base.json`, `eslint.config.mjs`, `.prettierrc.json`
- Create: package manifests and TypeScript configs under `apps/*` and `packages/*`

**Interfaces:**
- Consumes: repository documentation and verified npm registry versions.
- Produces: root `lint`, `typecheck`, `test`, and `build` commands plus resolvable `@codementor/*` workspaces.

- [ ] **Step 1: Add exact-version workspace manifests, strict shared TypeScript configuration, and lint/format configuration.**
- [ ] **Step 2: Add minimal focused entrypoints for `analyzers`, `patch-engine`, and `ai` that expose interfaces only and never execute user code.**
- [ ] **Step 3: Install with `pnpm install --frozen-lockfile=false` to generate the lockfile.**
- [ ] **Step 4: Run `pnpm lint` and `pnpm typecheck`; expect zero errors.**

### Task 2: Shared contracts and OpenAPI components

**Files:**
- Create: `packages/contracts/src/review-contracts.ts`
- Create: `packages/contracts/src/openapi.ts`
- Create: `packages/contracts/src/text.ts`
- Create: `packages/contracts/src/index.ts`
- Test: `packages/contracts/src/review-contracts.test.ts`, `packages/contracts/src/text.test.ts`

**Interfaces:**
- Consumes: BR01, BR04, BR06–BR07 and the normative shapes in `docs/05-api.md` and `docs/06-data.md`.
- Produces: `ReviewInputSchema`, `ReviewSchema`, `IssueSchema`, `SuggestionSchema`, `ApiErrorSchema`, inferred TypeScript types, `normalizeSourceText()`, and `createOpenApiDocument()`.

- [ ] **Step 1: Write failing schema tests for empty/whitespace code, 500/501 lines, 51200/51201 UTF-8 bytes, enums, and UUID request IDs.**
- [ ] **Step 2: Run `pnpm --filter @codementor/contracts test`; expect schema tests to fail because exports do not exist.**
- [ ] **Step 3: Implement bounded Zod schemas and exact LF normalization without truncation.**
- [ ] **Step 4: Generate OpenAPI 3.1 component schemas from those Zod schemas and test the component names.**
- [ ] **Step 5: Run contract tests, typecheck, and build; expect all to pass.**

### Task 3: API config, health, and guest-session foundation

**Files:**
- Create: `apps/api/src/config/app-config.ts`
- Create: `apps/api/src/health/health.controller.ts`, `apps/api/src/health/health.module.ts`
- Create: `apps/api/src/sessions/session-store.ts`, `memory-session.store.ts`, `session.middleware.ts`, `sessions.module.ts`
- Create: `apps/api/src/app.module.ts`, `apps/api/src/main.ts`, `apps/api/src/openapi.ts`
- Test: `apps/api/src/config/app-config.test.ts`, `apps/api/src/sessions/memory-session.store.test.ts`, `apps/api/src/health/health.e2e.test.ts`

**Interfaces:**
- Consumes: `createOpenApiDocument()` and server environment variables from `docs/07-gemini-server.md`.
- Produces: `loadAppConfig(env)`, `SessionStore`, `MemorySessionStore`, `/api/v1/health/live`, `/api/v1/health/ready`, and `/api/docs`/`/api/docs-json`.

- [ ] **Step 1: Write failing config tests for valid defaults, malformed numeric limits, production origin, and AI enabled without key/model.**
- [ ] **Step 2: Implement Zod environment parsing with explicit server-only configuration.**
- [ ] **Step 3: Write failing TTL-store tests for opaque IDs, touch, expiry, cleanup, and bounded-capacity rejection.**
- [ ] **Step 4: Implement the store behind a Nest injection token and middleware that sets an HttpOnly session cookie outside health/docs routes.**
- [ ] **Step 5: Write and pass Supertest health/OpenAPI tests; readiness must not depend on Gemini.**

### Task 4: Real web shell and development proxy

**Files:**
- Create: `apps/web/index.html`, `apps/web/vite.config.ts`
- Create: `apps/web/src/main.tsx`, `apps/web/src/App.tsx`, `apps/web/src/styles.css`
- Test: `apps/web/src/App.test.tsx`, `apps/web/src/test/setup.ts`

**Interfaces:**
- Consumes: root workspace scripts and `/api` same-origin contract.
- Produces: an accessible Vietnamese landing page with a real `/workspace` CTA and a Vite `/api` proxy; no fake review output.

- [ ] **Step 1: Write a failing render test for the product name, scope statement, and `Review code` link.**
- [ ] **Step 2: Implement the minimal responsive light/dark landing shell using the specified design tokens.**
- [ ] **Step 3: Run web test, typecheck, and production build; expect all to pass.**

### Task 5: Operations skeleton, ADR, and whole-repo verification

**Files:**
- Create: `.env.example`, `Dockerfile`, `compose.yaml`, `infra/nginx.conf`
- Create: `.github/workflows/ci.yml`
- Create: `docs/ADR.md`
- Modify: `README.md`

**Interfaces:**
- Consumes: all earlier tasks and the deployment constraints in `docs/07-gemini-server.md`.
- Produces: repeatable local commands, a non-secret environment template, Docker development/release skeleton, CI quality gates, and recorded architectural decisions/limitations.

- [ ] **Step 1: Add Docker and reverse-proxy skeletons without exposing the worker or adding PostgreSQL/Redis.**
- [ ] **Step 2: Add CI steps for frozen install, lint, typecheck, unit/integration tests, and build.**
- [ ] **Step 3: Record modular-monolith, P0 TTL storage, model configuration, and JS/TS scope decisions in `docs/ADR.md`.**
- [ ] **Step 4: Update README with prerequisites, setup, commands, current implementation boundary, and no-secret guidance.**
- [ ] **Step 5: Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`; record only observed results.**

