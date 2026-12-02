# 07 · Data model, issue & patch contracts

## Storage model
| Entity | Trường chính / constraint |
|---|---|
| Session (P0) | id, expiresAt; token opaque; TTL 30 phút; bounded store. |
| Review | id, ownerSessionId hoặc userId, language, runtime, level, mode, expectedBehavior, status, aiStatus, rulesetVersion, promptVersion, timestamps; exactly one owner. |
| CodeVersion | id, reviewId FK, parentVersionId nullable, sourceCode, contentHash, sequence; unique(reviewId, sequence); immutable. |
| Issue | id, reviewId, versionId, source, ruleId nullable, severity, category, range nullable, message, explanation, evidence, assumptions, verificationStatus. |
| Suggestion | id, issueId, baseVersionId, startOffset, endOffset, originalText, replacementText, status, validationSummary, candidateHash. |
| Sample | id, language, runtime, code, expectedBehavior, expectedIssues, difficulty; read-only JSON fixture P0. |
| AIUsage | requestId, reviewId nullable, model, tokens if available, duration, outcome; no code/key. |
| User (P1) | id, authSubject unique, level, createdAt; DB migration riêng. |
P0: TTL store giới hạn 100 active reviews và 10 MiB tổng snapshot (configurable); reject 503 khi đầy sau khi dọn expired, không evict phiên đang chạy tùy tiện. P1: Prisma/PostgreSQL, FK cascade, index owner+createdAt, reviewId+versionId, retention 30 ngày mặc định có cấu hình. Xác thực OIDC P1; chỉ save khi opt-in. Không tự chuyển dữ liệu guest vào account.
## Issue contract
- source: static | ai | hybrid; severity: error | warning | suggestion | info; category: syntax | correctness | logic | type | security | performance | readability | maintainability | best_practice.
- verificationStatus: rule_detected | ai_suspected | needs_context. Static rule configured severity không chứng minh crash. AI không được nâng mức thành critical; AI-only mặc định warning/suggestion/info. range=null chỉ cho file-level; không tạo tọa độ giả.
- explanation: {summary, why, impact, hint, concept, assumptions[]} hoặc null. Giữ message/rule/range static bất biến. Dedup theo version + rule + range, hoặc AI tham chiếu issueId; không gộp khác loại chỉ vì cùng dòng.
## Patch pipeline
Một patch contiguous cho một issue; start/end offset 0-based UTF-16, end exclusive; originalText khớp snapshot, giới hạn replacement ≤ 10 KiB, không vượt giới hạn code sau sửa. Server tự tính offset từ range + exact text; AI không là nguồn tin cho offset. Từ chối nếu vị trí mơ hồ.
Validate: candidate = prefix + replacement + suffix; lint cùng runtime/ruleset, so sánh issues bằng rule/category + range mapping qua patch; không dùng chỉ số lượng lỗi. Nếu vị trí không ánh xạ được, báo ambiguous và khóa Apply. Block khi có syntax fatal hoặc static error/warning mới; nếu issue static mục tiêu còn tồn tại → không đạt. AI-only giữ needs_context, cho Apply có cảnh báo nếu không sinh lỗi tĩnh mới. Apply kiểm tra owner, version, hash, validation candidate hash, ruleset và transaction/CAS; tạo version mới, không cập nhật snapshot cũ. Undo tại UI; review lại khi code đổi.

