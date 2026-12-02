# 04 · Kiến trúc & kết nối xuyên tầng

## Kiến trúc đã chọn
React/Vite + TypeScript → HTTPS reverse proxy (cùng origin) → NestJS modular monolith → Analyzer worker process + Gemini Gateway → PostgreSQL/Prisma (P1). Guest P0 dùng in-memory TTL store giới hạn dung lượng; một replica, mất phiên khi restart. Redis/BullMQ chỉ khi cần nhiều replica/hàng đợi bền vững.
| Tầng | Công cụ | Trách nhiệm / lý do |
|---|---|---|
| UI | React, Tailwind, shadcn/ui | Component dễ tái sử dụng; không dùng UI như chatbot. |
| Editor | Monaco desktop; CodeMirror 6 mobile | Chung editor adapter; Monaco không hỗ trợ mobile chính thức. [6] |
| State | TanStack Query, Zustand | Remote state tách draft/selection; không lưu code vào localStorage mặc định. |
| API | NestJS, Zod, OpenAPI | Module/DI; validate server; shared contracts. |
| Static | ESLint, typescript-eslint | lintText, rule cố định, TS không type-aware. [5] |
| Gemini | @google/genai | Structured output, server-only provider. [1–4] |
| Data | TTL store P0; PostgreSQL + Prisma P1 | Tối giản MVP; repo interface cho phép thay storage. |
| Infra | Docker Compose, reverse proxy, GitHub Actions | Dev/release lặp lại; worker không có network. |
## Luồng review (sequence)
1. UI chụp immutable snapshot + clientRequestId. POST /reviews nhận 202 và reviewId. Server tạo snapshot, contentHash, owner và state QUEUED.
2. Orchestrator chuyển STATIC_RUNNING → worker lint text → normalize issue. STATIC_READY trả ngay qua GET polling; P0 polling 1 giây, backoff tới 3 giây, dừng terminal. SSE là P1, không bắt buộc.
3. Nếu hybrid + consent + không secret: AI_RUNNING → Gateway gửi snapshot, expectedBehavior, issue list; schema validation → semantic validation → merge. Nếu AI fail: PARTIAL; static-only: COMPLETED.
4. UI render theo reviewId/version; nếu editor đã đổi, đánh stale. Người dùng chọn Fix → POST suggestion → validate trên bản sao → diff → apply với version check → tạo version mới.
## Module boundaries
- review: orchestration, state machine; analyzers: adapter/worker; ai: provider/schema/prompt; issues: normalization/merge; patches: range/hash/re-analysis; sessions: ownership/TTL; samples: fixture catalog; history/learning: P1.
- Dependency rule: domain không import Nest/SDK/DB; service gọi interface; infrastructure implement interface; controller chỉ validate, auth, map HTTP. Không gọi Gemini từ UI hoặc analyzer worker.
- Monorepo: apps/web, apps/api, apps/analyzer-worker, packages/contracts, packages/analyzers, packages/patch-engine, packages/ai, datasets, tests, infra, docs, prompts. Dùng pnpm workspaces; pin Node LTS tương thích qua .nvmrc và lockfile.

