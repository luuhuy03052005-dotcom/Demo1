# 06 · API contracts & state machine

Base /api/v1; JSON camelCase; shared Zod schemas + OpenAPI; cùng origin; session cookie opaque HttpOnly, Secure (prod), SameSite=Lax; origin check cho mutation. Tạo session tự động trước review; không gửi ownerId từ client. RequestId và server-generated UUID cho resource; ID không thay thế auth.
| Method / endpoint | Input → Output | Story |
|---|---|---|
| GET /languages | enabled adapters/runtime/ruleset → 200 | 01 |
| GET /samples | language/category → 200 sample metadata/code | 02,19 |
| POST /reviews | ReviewInput → 202 reviewId, versionId, status | 01–10 |
| GET /reviews/:id | snapshot metadata, status, issues, aiStatus → 200 | 04–10 |
| POST /reviews/:id/retry-ai | versionId + consent → 202; same active job idempotent | 09 |
| POST /issues/:id/explain | versionId, level, mode → 200 explanation | 06,08 |
| POST /issues/:id/suggestions | versionId, consent → 201 patch candidate or 422 no fix | 11 |
| POST /suggestions/:id/validate | baseVersionId → 200 validation + diff | 12 |
| POST /suggestions/:id/apply | baseVersionId, currentCodeHash → 200 new version + code | 13 |
| DELETE /reviews/:id | ownership → 204, cancel/discard active work | 14,17 |
| GET /health/live, /health/ready | process / dependency readiness | 16 |
## Request / response shapes (normative)
```json
ReviewInput = {language: "javascript"|"typescript", runtime: "node"|"browser", code: string, expectedBehavior?: string, level: "beginner"|"intermediate"|"advanced", mode: "static"|"hybrid", aiConsent: boolean, clientRequestId: UUID}
Review = {id, versionId, contentHash, status, aiStatus, rulesetVersion, issues: Issue[], createdAt, expiresAt}
Error = {error: {code, message, requestId, details?}}
```
Đây là pseudo-schema để mô tả contract; chuyển thành Zod/TS thực thi, không coi là JSON hợp lệ. Normalize CRLF → LF một lần trước hash/lưu/offset; giữ nguyên whitespace khác. SHA-256 UTF-8; vị trí dòng/cột 1-based, end exclusive, offset UTF-16 0-based. Không cắt code silently.
## State và lỗi
QUEUED → STATIC_RUNNING → STATIC_READY → AI_RUNNING → COMPLETED/PARTIAL; static-only có thể đi thẳng COMPLETED; lỗi static → FAILED. aiStatus: NOT_REQUESTED, PENDING, COMPLETED, BLOCKED, FAILED. Client STALE là derived state. Retry AI chỉ khi PARTIAL/blocked đã khắc phục; không chạy lại static nếu snapshot không đổi.
HTTP 400 JSON malformed; 413 byte limit; 422 validation/unsupported; 404 not-owned/missing/expired; 409 stale/version conflict; 429 rate limit; 503 analyzer unavailable. Provider failure sau 202 nằm trong review state. Idempotency theo owner + clientRequestId + request hash; khác payload cùng key → 409. Không trả stack trace.

