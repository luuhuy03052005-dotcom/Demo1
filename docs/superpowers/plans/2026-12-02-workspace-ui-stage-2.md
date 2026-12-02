# CodeMentor AI Workspace UI Stage 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the real responsive `/workspace` and `/samples` UI foundation from Prompt 02 while keeping every production request connected to typed API endpoints and never fabricating review results.

**Architecture:** React Router owns page navigation; Zustand owns the unsaved code draft and UI selection; TanStack Query owns language/sample/review server state. A shared editor contract selects a dynamically imported Monaco adapter on desktop and CodeMirror 6 adapter on mobile, while the workspace derives stale state by comparing the current draft with the submitted immutable snapshot.

**Tech Stack:** React 19, TypeScript 6 strict, Vite 8, Tailwind CSS 4, shadcn-style local primitives, React Router 7, TanStack Query 5, Zustand 5, Monaco Editor, CodeMirror 6, Vitest and Testing Library.

**Spec:** `docs/02-stories.md`, `docs/04-ui-ux.md`, `docs/05-api.md`, `docs/09-integration-map.md`, and `prompts/01-foundation.md` (Prompt 02 only).

## Global Constraints

- Do not use, run, or modify Docker for Stage 2.
- Do not persist source code in localStorage, sessionStorage, IndexedDB, cookies, or URL state.
- Production UI may call only real `/api/v1` endpoints; fixtures are test-only.
- Keep code immutable per submitted snapshot; changed draft makes existing result stale and clears active markers.
- Mobile `<768px` uses Code/Issues/Diff tabs and only one editor instance; desktop `>=1024px` uses a resizable split view.
- Hint, Explain, Fix, AI review, and Apply are UI contracts only until their real Stage 4/5 endpoints exist; never invent their output.
- Do not mark US01–03, US05, US10, or US15 DONE until backend and browser acceptance evidence exists.

## Review Focus

- A 360px viewport must not create page-level horizontal scrolling; the editor may scroll internally.
- Loading a sample over a dirty draft must require explicit confirmation and preserve the draft when cancelled.
- Changing source after a submitted review must immediately show stale state and remove issue markers from the active editor.
- Double-clicking Review while a request is active must create only one mutation request.
- Static mode must never require AI consent; hybrid mode must explain third-party sending and require explicit consent before submission.

---

### Task 1: UI dependencies, routing, shared catalog contracts, and typed API client

**Files:**
- Modify: `apps/web/package.json`, `apps/web/vite.config.ts`, `apps/web/src/main.tsx`, `apps/web/src/App.tsx`
- Create: `apps/web/src/app/providers.tsx`, `apps/web/src/app/router.tsx`
- Create: `apps/web/src/lib/api-client.ts`, `apps/web/src/lib/query-client.ts`, `apps/web/src/lib/utils.ts`
- Create: `packages/contracts/src/catalog-contracts.ts`
- Test: `packages/contracts/src/catalog-contracts.test.ts`, `apps/web/src/lib/api-client.test.ts`

**Interfaces:**
- Consumes: `/api/v1/languages`, `/api/v1/samples`, `/api/v1/reviews` contracts.
- Produces: `LanguageCatalogSchema`, `SampleSchema`, `ApiClient`, `AppProviders`, and routes `/`, `/workspace`, `/samples`.

- [ ] **Step 1: Write failing catalog schema and API error-mapping tests.**
- [ ] **Step 2: Implement shared catalog schemas and a fetch client that validates every response and preserves HTTP error codes.**
- [ ] **Step 3: Install exact UI dependencies and configure Tailwind 4 without Docker.**
- [ ] **Step 4: Add browser routing and TanStack Query provider; keep landing behavior green.**
- [ ] **Step 5: Run contract/web tests and typecheck.**

### Task 2: Draft store and editor adapter boundary

**Files:**
- Create: `apps/web/src/features/workspace/draft-store.ts`
- Create: `apps/web/src/features/editor/editor-adapter.ts`
- Create: `apps/web/src/features/editor/MonacoEditorAdapter.tsx`
- Create: `apps/web/src/features/editor/CodeMirrorEditorAdapter.tsx`
- Create: `apps/web/src/features/editor/ResponsiveCodeEditor.tsx`
- Test: `apps/web/src/features/workspace/draft-store.test.ts`, `apps/web/src/features/editor/ResponsiveCodeEditor.test.tsx`

**Interfaces:**
- Consumes: shared language/runtime types and issue ranges.
- Produces: `useDraftStore`, `EditorAdapterHandle`, `EditorMarker`, and `ResponsiveCodeEditor` with one mounted implementation.

- [ ] **Step 1: Write failing store tests for defaults, dirty detection, sample replacement, submitted snapshot, stale transition, and reset without persistence.**
- [ ] **Step 2: Implement the minimal Zustand store using in-memory state only.**
- [ ] **Step 3: Write failing responsive editor tests using module stubs to prove one desktop/mobile implementation mounts.**
- [ ] **Step 4: Implement dynamic Monaco and CodeMirror adapters with common focus/reveal/marker/undo operations.**
- [ ] **Step 5: Run editor/store tests and typecheck.**

### Task 3: Toolbar, samples, and safe submission flow

**Files:**
- Create: `apps/web/src/components/ui/Button.tsx`, `SelectField.tsx`, `Tabs.tsx`
- Create: `apps/web/src/features/workspace/ReviewToolbar.tsx`
- Create: `apps/web/src/features/samples/SamplesPage.tsx`, `SampleCard.tsx`
- Create: `apps/web/src/features/workspace/use-review.ts`
- Test: `apps/web/src/features/workspace/ReviewToolbar.test.tsx`, `apps/web/src/features/samples/SamplesPage.test.tsx`, `apps/web/src/features/workspace/use-review.test.tsx`

**Interfaces:**
- Consumes: `useDraftStore`, `ApiClient`, shared schemas, and TanStack Query.
- Produces: validated language/runtime/level/mode controls, dirty-sample confirmation, and a deduplicated review mutation that stores the submitted snapshot.

- [ ] **Step 1: Write failing toolbar tests for expected-behavior limit, static/hybrid consent behavior, validation messaging, and disabled active request.**
- [ ] **Step 2: Implement accessible shadcn-style primitives and `ReviewToolbar`.**
- [ ] **Step 3: Write failing sample tests for loading, API error, clean load, dirty cancel, and dirty confirm.**
- [ ] **Step 4: Implement `/samples` using only real API data and explicit `window.confirm` replacement.**
- [ ] **Step 5: Write RED→GREEN review mutation tests proving double submit deduplication and immutable snapshot capture.**

### Task 4: Issues, detail, diff, status, and responsive workspace composition

**Files:**
- Create: `apps/web/src/features/issues/IssueList.tsx`, `IssueDetail.tsx`, `issue-filters.ts`
- Create: `apps/web/src/features/diff/DiffPanel.tsx`
- Create: `apps/web/src/features/workspace/StatusBar.tsx`, `WorkspacePage.tsx`, `workspace-state.ts`
- Test: `apps/web/src/features/issues/IssueList.test.tsx`, `apps/web/src/features/workspace/StatusBar.test.tsx`, `apps/web/src/features/workspace/WorkspacePage.test.tsx`

**Interfaces:**
- Consumes: `Review`, `Issue`, draft state, selected issue ID, and mutation state.
- Produces: severity/source/category filtering, range selection, file-level issue behavior, truthful phase states, stale banner/marker clearing, desktop split resize, and mobile Code/Issues/Diff tabs.

- [ ] **Step 1: Write failing issue filter/selection tests including `range=null`.**
- [ ] **Step 2: Implement issue list/detail with source/severity/category labels and no fake marker for file-level issues.**
- [ ] **Step 3: Write failing status tests for idle, queued, static, AI, clean, partial, failed, and stale copy.**
- [ ] **Step 4: Implement `StatusBar` and diff empty/blocked/ready contracts without production fixtures.**
- [ ] **Step 5: Write RED→GREEN workspace tests for mobile tabs, desktop layout hooks, stale marker clearing, and retained draft state.**

### Task 5: Accessibility, responsive styling, documentation, and Stage 2 verification

**Files:**
- Modify: `apps/web/src/styles.css`, `README.md`
- Create: `docs/stage-2-ui-status.md`

**Interfaces:**
- Consumes: all Stage 2 components.
- Produces: responsive light/dark workspace styling, keyboard-visible controls, truthful implementation matrix, and verification evidence.

- [ ] **Step 1: Add Tailwind tokens and focused responsive CSS for 360/768/1440 layouts without page overflow.**
- [ ] **Step 2: Verify labels, focus order, tab semantics, 44px touch targets, and non-color severity cues in tests/code review.**
- [ ] **Step 3: Apply the React best-practices review skill and fix Important findings with regression tests.**
- [ ] **Step 4: Update README/status documentation with implemented versus blocked Stage 2 behavior.**
- [ ] **Step 5: Run fresh lint, typecheck, all tests, and build; do not run Docker and do not claim browser/IME checks that were not executed.**
