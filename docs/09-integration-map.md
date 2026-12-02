# 09A · Bản đồ tích hợp UI → API → service → data

Mỗi hàng là một vertical slice phải có UI thật, endpoint thật, kiểm tra quyền và test từ đầu đến cuối. Không tạo API chỉ để trả mock data trong production.
| UI action / story | API & server service | Data / công cụ / output |
|---|---|---|
| Language + Sample (US01–02) | GET /languages, /samples → CatalogService | Registry adapter + JSON fixtures → toolbar, editor; dirty confirm tại client. |
| Review (US03–04,10) | POST /reviews → ReviewOrchestrator | Session owner + snapshot + hash → TTL store; analyzer worker ESLint; status QUEUED. |
| Status/Issues (US05,10) | GET /reviews/:id → ReviewQueryService | Poll TTL snapshot/normalized issues → counts, markers, selected issue; abort polling khi terminal. |
| AI review (US06–07) | Orchestrator → GeminiGateway | Consent + secret check; static facts + code → Gemini structured response → validated issues. |
| Hint/Explain (US08) | POST /issues/:id/explain → ExplanationService | IssueId + version + level → existing explanation hoặc Gemini nếu consent; không trả patch. |
| Retry (US09) | POST /reviews/:id/retry-ai → Orchestrator | Cùng snapshot, cùng static IDs; không tạo issue trùng; cập nhật aiStatus. |
| Fix (US11) | POST /issues/:id/suggestions → PatchService | Native ESLint fix hoặc Gemini; range + exact text + base version → candidate. |
| Preview (US12) | POST /suggestions/:id/validate → PatchValidator | Bản sao + worker cùng ruleset → candidate hash, resolved/remaining/new → DiffPanel. |
| Accept/Undo (US13) | POST /suggestions/:id/apply → VersionService | Owner + CAS + currentCodeHash → immutable new version; UI undo local, review lại. |
| Delete/Expiry (US14) | DELETE /reviews/:id → Session/ReviewService | Cancel active work, purge snapshots/issues/patches; late result discarded. |
| Quota/Health (US16) | Guard, Gateway, HealthController | Rate limiter, metrics redacted, 429/retry-after, ready không phụ thuộc AI. |
| History/Learning (US17–18) | P1 history + learning endpoints (đặc tả bổ sung trước khi làm) | OIDC owner, opt-in Prisma/PostgreSQL; không lấy dữ liệu guest mặc định. |
## Quyết định thiết kế
UI chỉ quản lý tương tác và draft; backend là nguồn chuẩn cho trạng thái, quyền, patch và evidence. Analyzer worker không truy cập Gemini hoặc database. Gateway không có quyền áp dụng patch. Repository adapter tách domain khỏi TTL store/Prisma. Các ranh giới này giúp cô lập lỗi, dễ test mock provider và không làm lộ key. Mọi thao tác bất đồng bộ gắn versionId; server kiểm tra ownership và hash, frontend kiểm tra response generation. US15 là yêu cầu UI xuyên suốt; US19 dùng fixtures ở mọi tầng; US20 chỉ triển khai khi P1 được duyệt.

