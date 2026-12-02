# CodeMentor AI — Trạng thái triển khai và công việc tiếp theo

**Cập nhật:** 02/12/2026  
**Repository:** `C:\Users\luuhu\OneDrive\Desktop\Demo`  
**Nhánh hiện tại:** `main`  
**Phạm vi tiếp theo:** Stage 2 — Workspace UI  
**Ràng buộc mới:** Không sử dụng, không chạy và không phụ thuộc Docker trong các bước tiếp theo.

## 1. Nguồn yêu cầu đã đọc

Đã đọc và đối chiếu các nguồn sau trước khi triển khai:

- `README.md`: master prompt, trình tự triển khai và nguyên tắc báo cáo trung thực.
- `docs/01-product.md` đến `docs/09-integration-map.md`: scope, business rules, user stories, kiến trúc, UI/UX, API, dữ liệu, Gemini, QA và bản đồ tích hợp.
- `prompts/01-foundation.md`, `prompts/04-gemini.md`, `prompts/07-release.md`, `prompts/runtime-gemini.md`.
- Rule trong `.agents/plugins/superpowers`: lập kế hoạch, TDD, systematic debugging và verification trước khi báo hoàn thành.

Các nguyên tắc đang được giữ nguyên:

- Chỉ triển khai P0 khi chưa có phê duyệt P1/P2.
- Không thực thi, import, `eval` hoặc chạy source code của người dùng.
- Static analysis phải chạy trước Gemini.
- Không gửi code cho AI khi chưa có consent hoặc đang ở static-only.
- Không tạo kết quả giả trong production.
- Không gọi một story là DONE nếu chưa đủ backend, UI và bằng chứng kiểm thử liên quan.

## 2. Những gì đã triển khai

### 2.1. Stage 1 — Foundation

Stage 1 theo Prompt 01 đã được triển khai xong về mặt source và quality gate.

| Hạng mục | Trạng thái hiện tại |
|---|---|
| pnpm monorepo | Đã tạo `apps/*`, `packages/*`, workspace config và lockfile |
| TypeScript strict | Đã cấu hình chung và typecheck cho toàn workspace |
| Shared contracts | Đã có Zod schema cho ReviewInput, Review, Issue, Suggestion và Error |
| Giới hạn source | Đã kiểm tra code không rỗng, tối đa 500 dòng và 50 KiB UTF-8 |
| Chuẩn hóa source | Đã chuẩn hóa CRLF/lone CR thành LF, không cắt whitespace khác |
| OpenAPI | Đã sinh OpenAPI 3.1 components từ shared Zod schemas |
| API config | Đã validate biến môi trường bằng Zod, AI tắt mặc định |
| Production origin | Đã chặn localhost và HTTP không mã hóa khi `NODE_ENV=production` |
| Guest session | Đã có opaque token, SHA-256 token hash, sliding TTL và bounded store |
| Cookie | Đã có HttpOnly, SameSite=Lax, Path=/, Max-Age và Secure ở production |
| Health endpoints | Đã có `/api/v1/health/live` và `/api/v1/health/ready` |
| API documentation | Đã có `/api/docs` và `/api/docs-json` |
| Landing page | Đã có React/Vite landing tiếng Việt, responsive và light/dark |
| CI skeleton | Đã cấu hình frozen install, lint, typecheck, test và build |
| ADR | Đã ghi quyết định modular monolith, TTL store, Gemini config và JS/TS scope |
| README | Đã ghi cách chạy, lệnh kiểm tra và ranh giới implemented/not implemented |

Các package chính đã được khóa phiên bản, không dùng `latest` trong manifest:

- Node.js `24.11.1`
- pnpm `10.23.0`
- TypeScript `6.0.3`
- React `19.3.1`
- Vite `8.4.1`
- NestJS `12.6.3`
- Zod `4.6.7`
- Vitest `5.1.2`
- ESLint `10.16.0`

TypeScript 7 và jsdom 31 đã được thay bằng phiên bản tương thích thực tế với toolchain hiện tại. `strict-peer-dependencies` vẫn được giữ, không tắt để che xung đột.

### 2.2. Kiểm thử đã chạy thật

Lần verification đầy đủ gần nhất của Stage 1:

| Lệnh/kiểm tra | Kết quả quan sát được |
|---|---|
| `pnpm lint` | PASS, exit code 0 |
| `pnpm typecheck` | PASS cho 7 workspace có script |
| `pnpm test` | PASS 35/35 test |
| `pnpm build` | PASS; build thực sự chạy đủ 7 workspace |
| API runtime smoke | `live=ok`, `ready=ready`, OpenAPI `3.1.0` |
| `pnpm audit --prod` | Không phát hiện vulnerability đã biết |

Các test hiện có bao phủ:

- Code rỗng/whitespace, 500/501 dòng, 51200/51201 byte và Unicode nhiều byte.
- CRLF normalization.
- AI config thiếu key/model, `.env` có giá trị rỗng và HTTPS production.
- Session create/touch/expiry/cleanup/capacity.
- Cookie middleware và route health/docs không tạo session.
- Health/OpenAPI integration bằng Supertest.
- Landing render và CTA `/workspace`.

### 2.3. Lỗi đã tìm thấy và sửa trong quá trình làm

- `jsdom@31` không hỗ trợ Node `24.11.1` → pin `jsdom@29.0.0`.
- TypeScript 7 vượt peer range của typescript-eslint/Nest Swagger → pin TypeScript `6.0.3`.
- Root build dùng directory glob khớp 0 workspace nhưng vẫn exit 0 → đổi sang gọi tường minh từng workspace.
- TypeScript build emit cả test khiến Vitest chạy test trùng → tách `tsconfig.build.json` và exclude `dist` trong Vitest.
- Production vẫn chấp nhận `http://domain` → thêm regression test và bắt buộc `https:`.
- `.env.example` để Gemini key/model rỗng làm config fail dù AI tắt → coi chuỗi rỗng là unset khi AI disabled.

## 3. Những gì chưa triển khai

Hiện chưa có MVP review hoàn chỉnh. Cụ thể:

| Chức năng | Trạng thái |
|---|---|
| `/workspace` đầy đủ | Chưa triển khai |
| `/samples` gọi API thật | Chưa triển khai |
| Monaco desktop / CodeMirror mobile | Chưa triển khai |
| Zustand draft store | Chưa triển khai |
| TanStack Query remote state | Chưa triển khai |
| `GET /languages`, `GET /samples` | Chưa triển khai ở backend |
| `POST /reviews`, `GET /reviews/:id` | Chưa triển khai |
| ESLint analyzer worker | Chưa triển khai; worker hiện chỉ là boundary placeholder |
| Issue filter/selection/marker | Chưa triển khai |
| Stale response protection | Chưa triển khai |
| Diff/patch/apply/undo | Chưa triển khai |
| Gemini SDK và API thật | Chưa triển khai, chưa có model nào được runtime-test |
| Secret scanner, rate limit, CSRF đầy đủ | Chưa triển khai |
| 60-fixture dataset và benchmark | Chưa triển khai |
| Browser E2E, accessibility, IME, load test | Chưa chạy |

Vì vậy, chưa đánh dấu US01–US20 là DONE. Stage 1 mới cung cấp foundation và một phần contract/config/session cho các story sau.

## 4. Việc vừa chuẩn bị cho Stage 2

Đã tạo kế hoạch chi tiết tại:

`docs/superpowers/plans/2026-12-02-workspace-ui-stage-2.md`

Stage 2 mới chỉ dừng ở bước lập kế hoạch. Chưa cài dependency UI mới và chưa viết source Stage 2.

Các phiên bản dependency dự kiến đã được kiểm tra trực tiếp trên npm registry:

- `@tanstack/react-query@5.108.4`
- `zustand@5.1.0`
- `react-router-dom@7.18.7`
- `monaco-editor@0.58.0`
- `@monaco-editor/react@4.7.0`
- `@codemirror/state@6.7.6`
- `@codemirror/view@6.44.2`
- `@codemirror/lang-javascript@6.2.5`
- `tailwindcss@4.3.5`
- `@tailwindcss/vite@4.3.5`

Các phiên bản này mới là kết quả kiểm tra registry; chưa được thêm vào `apps/web/package.json` và lockfile.

## 5. Sẽ làm gì tiếp theo

### Bước 1 — Routing, contracts và API client

- Thêm route thật `/`, `/workspace`, `/samples`.
- Thêm TanStack Query provider.
- Bổ sung shared schema cho language catalog và sample catalog.
- Tạo typed API client cho `/api/v1/languages`, `/samples`, `/reviews`.
- Validate mọi response bằng Zod.
- Khi endpoint backend chưa tồn tại, UI phải hiện lỗi thật; không trả fixture giả trong production.

### Bước 2 — Draft state và editor adapter

- Tạo Zustand store chỉ nằm trong memory, tuyệt đối không persist source.
- Theo dõi code, language, runtime, level, expected behavior, mode, consent và dirty state.
- Lưu immutable submitted snapshot để xác định stale.
- Tạo `EditorAdapterHandle`: get/set text, focus, revealRange, set/clear markers và undo.
- Dynamic import Monaco cho desktop và CodeMirror 6 cho mobile.
- Chỉ mount một editor tại một thời điểm.

### Bước 3 — Toolbar, sample và submit an toàn

- Tạo `ReviewToolbar` cho language/runtime/level/mode/consent.
- Enforce expected behavior tối đa 1000 ký tự.
- Static mode không yêu cầu consent.
- Hybrid mode phải giải thích gửi code cho bên thứ ba và yêu cầu consent.
- Khi sample ghi đè draft đã sửa, phải hỏi xác nhận.
- Chặn double submit trong lúc mutation đang chạy.
- Snapshot gửi request phải bất biến dù editor thay đổi sau đó.

### Bước 4 — Issues, status, diff và responsive workspace

- Tạo IssueList/IssueDetail với filter severity/source/category.
- Click issue có range sẽ focus editor; `range=null` chỉ hiển thị file-level, không tạo marker giả.
- Tạo trạng thái idle, queued, static running/ready, AI running, completed, clean, partial, failed và stale.
- Desktop dùng split view có resize.
- Mobile dùng tabs Code/Issues/Diff và giữ nguyên state khi đổi tab.
- Diff chỉ hiển thị contract/empty state cho đến khi Stage 5 có endpoint thật.

### Bước 5 — Verification Stage 2

- Chạy test RED→GREEN cho từng behavior trước khi viết implementation.
- Chạy React best-practices review sau khi có nhiều component TSX.
- Chạy mới `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Không chạy Docker.
- Không tuyên bố viewport 360/768/1440, IME hoặc browser E2E đã pass nếu chưa chạy bằng browser thật.

## 6. Ràng buộc không dùng Docker

Repository hiện có Docker/Compose skeleton được tạo trong Stage 1, nhưng từ yêu cầu mới này:

- Không dùng Docker để cài dependency, chạy dev server, chạy test hay build.
- Không chạy `docker`, `docker compose` hoặc container analyzer.
- Không sửa tiếp Dockerfile/Compose trong Stage 2 trừ khi người dùng yêu cầu riêng.
- Toàn bộ Stage 2 sẽ chạy trực tiếp bằng Node.js và pnpm trên máy hiện tại.
- Docker skeleton hiện tại không được xem là đã runtime-verified.

## 7. Trạng thái Git và bàn giao

- Các thay đổi hiện vẫn nằm trong working tree của nhánh `main`.
- Chưa tạo commit cho phần triển khai này.
- Không push, tạo PR hoặc thay đổi remote.
- Các file hiện có của người dùng không bị reset hoặc xóa.

File này là nguồn trạng thái ngắn gọn để tiếp tục công việc. Chi tiết task/checklist kỹ thuật vẫn nằm trong hai implementation plan của Stage 1 và Stage 2.
