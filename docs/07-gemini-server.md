# 08 · Gemini API, worker & server operations

## Gemini integration
Dùng Google GenAI SDK @google/genai, chỉ trong backend. GEMINI_MODEL cấu hình từ model ID thực sự có trong AI Studio/project; chọn dòng Flash ổn định nếu hỗ trợ structured output. Không hardcode alias chưa kiểm chứng. Kiểm tra API/key/model bằng smoke test riêng, không gọi mỗi health check. [1–4]
- GeminiGateway cung cấp explainBatch(), contextualReview(), generateFix(); MVP gộp explain + contextual thành một request review có schema; fix on-demand. Không bật tools/function calling, grounding, code execution hay file uploads.
- Dùng Structured Outputs với JSON Schema subset theo API/SDK phiên bản cài đặt; Zod safeParse lại server-side. Kiểm tra response rỗng, blocked, finish reason, token cap, issue IDs, evidence/ranges; schema hợp lệ không đồng nghĩa nội dung đúng. Không sửa JSON bằng regex tùy tiện.
- Timeout Gemini đề xuất 20s, max 1 retry cho 429/5xx nếu Retry-After phù hợp tổng deadline 30s; exponential jitter; không retry 400/401/403/safety. Circuit breaker tạm dừng khi lỗi liên tục. Không log raw prompt/response. Quota theo project/model, đọc AI Studio thay vì giả định miễn phí. [4]
## Analyzer worker
ESLint lintText(code, {filePath: synthetic filename}) với overrideConfigFile:true, allowInlineConfig:false, ruleset trusted, globals theo runtime; không đọc config repo của người dùng. TypeScript parser lint không type-aware; no-undef phù hợp JS, không bật máy móc cho TS. [5] Worker child process riêng, chạy non-root, không network, không host mount, read-only FS (tmpfs nếu cần), 256 MiB memory, CPU limit, timeout 3s, concurrency 2 đề xuất. Không dùng eval, vm, require source, shell interpolation. Worker bị treo → kill và trả lỗi.
## Environment & deploy
| Biến | Mục đích / giá trị đề xuất |
|---|---|
| GEMINI_API_KEY | Secret server; không VITE_; restricted/auth key [2] |
| GEMINI_MODEL | Model ID cấu hình; không có mặc định giả |
| AI_ENABLED | false nếu chưa cấu hình; static vẫn chạy |
| PORT / APP_ORIGIN | 3000 / origin production đúng |
| MAX_CODE_BYTES / MAX_CODE_LINES | 51200 / 500 |
| SESSION_TTL_SECONDS | 1800 |
| AI_TIMEOUT_MS / STATIC_TIMEOUT_MS | 20000 / 3000 |
| DATABASE_URL | Chỉ P1; secret server |
- Docker Compose: web/proxy, api, worker qua IPC nội bộ (hoặc internal-only service không egress; API có egress Gemini); P1 thêm postgres. Không expose DB/worker ra internet. Dev Vite proxy /api. HTTPS, CSP, CORS same-origin, CSRF origin check, rate limit theo session+IP, global AI budget, 5 review/phút/session ban đầu; tune theo test. Health/ready không phụ thuộc Gemini.
- Log structured: requestId, reviewId opaque, duration, counts, model, token metadata nếu có, status; redaction. Không ghi code/key. README cách config .env.example, start, test, stop; CI secret scan, lint, typecheck, unit/integration/e2e/build.

