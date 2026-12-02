# 02 · User Stories & Acceptance Criteria — Core

P0 là bắt buộc để nghiệm thu MVP; P1/P2 chưa triển khai trừ khi được duyệt. AC viết theo điều kiện → hành động → kết quả quan sát được; mã AC = story + hậu tố.
| Story | User Story (vai trò → nhu cầu → lợi ích) | Acceptance Criteria (Given/When/Then) |
|---|---|---|
| US01 · P0 | Guest muốn nhập code và chọn ngôn ngữ/runtime để review đúng ngữ cảnh. | A: Khi code rỗng/quá giới hạn/unsupported → disable Review và API trả 422/413. B: Khi input hợp lệ → giữ line numbers, syntax highlight, không chạy code. |
| US02 · P0 | Guest muốn nạp ví dụ lỗi để thử hệ thống nhanh. | A: Chọn sample → nạp đúng code, language, runtime, expected behavior. B: Editor đã sửa → hỏi xác nhận trước thay thế. |
| US03 · P0 | Learner muốn mô tả mục tiêu hàm để nhận feedback logic sát yêu cầu. | A: Nhập expected behavior tối đa 1.000 ký tự → chuyển vào request. B: Bỏ trống → AI phải nêu giả định/thiếu ngữ cảnh, không xác nhận lỗi logic chắc chắn. |
| US04 · P0 | Guest muốn phân tích static để biết lỗi có căn cứ. | A: Fixture no-undef → issue đúng rule/vị trí; B: code syntax fatal → issue parse, bỏ review logic; C: code sạch → trạng thái không phát hiện lỗi theo ruleset. |
| US05 · P0 | Learner muốn phân loại và điều hướng lỗi. | A: Filter severity/source/category thay đổi danh sách; B: click issue → focus range tương ứng; C: không có range → hiển thị vấn đề cấp file, không tạo marker giả. |
| US06 · P0 | Learner muốn Gemini giải thích phù hợp trình độ. | A: Đồng ý gửi code, chọn hybrid → AI bổ sung nguyên nhân, tác động, gợi ý, kiến thức; B: level beginner dùng ngôn ngữ đơn giản; C: issue static không bị sửa rule/range gốc. |
| US07 · P0 | Learner muốn nhận nghi vấn logic bổ sung. | A: AI trả bằng chứng/giả định/range hợp lệ → nhãn “AI nghi vấn”; B: issue trùng được hợp nhất, giữ ID static; C: range sai → bỏ issue, ghi metadata lỗi. |
| US08 · P0 | Learner muốn tự học qua Hint Mode. | A: Hint → chỉ gợi ý, không show replacement; B: Explain → nguyên nhân và kiến thức; C: Fix chỉ xuất hiện khi chủ động yêu cầu. |
| US09 · P0 | Guest muốn tiếp tục khi Gemini không khả dụng. | A: 429/timeout/safety block/schema sai → PARTIAL hoặc static-only nếu static xong; B: static vẫn đọc được; C: retry không nhân đôi issue. |
| US10 · P0 | Learner muốn xem tiến trình và tránh kết quả cũ. | A: review chạy → pending/static/AI state; B: code đổi → stale, không gắn marker cũ; C: double click → một request active, stale response bị bỏ. |

# 03 · User Stories & Acceptance Criteria — Fix & data

| Story | User Story (vai trò → nhu cầu → lợi ích) | Acceptance Criteria (Given/When/Then) |
|---|---|---|
| US11 · P0 | Learner muốn đề xuất sửa nhỏ, dễ hiểu. | A: Chọn issue Fix → patch từ ESLint nếu có, nếu không dùng Gemini khi consent; B: patch đúng snapshot, originalText khớp; C: không có cách sửa đáng tin → thông báo, không bịa patch. |
| US12 · P0 | Learner muốn so sánh trước/sau và biết rủi ro. | A: Patch hợp lệ → diff hiển thị thêm/xóa; B: re-lint cùng ruleset → báo resolved/remaining/new; C: lỗi mới hoặc syntax fatal → khóa Apply; D: AI-only không được đánh dấu resolved về logic. |
| US13 · P0 | Learner muốn kiểm soát áp dụng/hoàn tác. | A: Accept patch đã kiểm tra trên đúng version → editor cập nhật, kết quả cũ stale; B: Reject không đổi code; C: Undo phục hồi nguyên bản; D: version conflict → 409, không ghi đè. |
| US14 · P0 | Guest muốn dữ liệu riêng tư. | A: static-only không gọi Gemini; B: secret scanner báo nghi ngờ → block AI; C: guest TTL hết → 404/410 nhất quán; D: phiên khác không đọc/patch review (404). |
| US15 · P0 | Guest muốn thao tác tốt trên mobile. | A: 360px không overflow ngoài editor; B: tabs Code/Issues/Diff có state giữ nguyên; C: keyboard focus, label và tương phản đạt WCAG AA mục tiêu; D: desktop split view resize được. |
| US16 · P0 | Maintainer muốn quản lý quota và theo dõi lỗi. | A: vượt quota → 429 + Retry-After; B: log requestId, thời gian, token, mã lỗi; không code/key; C: thiếu key → static vẫn chạy; D: analyzer timeout → lỗi rõ ràng. |
| US17 · P1 | Learner muốn lưu/xóa lịch sử theo lựa chọn. | A: có tài khoản và opt-in → lưu snapshot; B: xóa review → xóa versions/issues/patch liên quan; C: không opt-in → không ghi source vào DB. |
| US18 · P1 | Learner muốn thống kê lỗi thường gặp. | A: dashboard nhóm rule/category từ lịch sử của chính mình; B: không có dữ liệu → empty state; C: không dùng điểm số AI làm điểm năng lực. |
| US19 · P0 | Maintainer muốn dataset có đáp án để kiểm thử. | A: mỗi fixture có expected issues, range/category, expected behavior nếu logic; B: có cả clean/ambiguous; C: benchmark báo TP/FP/FN, latency và ghi model/ruleset. |
| US20 · P1 | Learner muốn dùng Python/Java và export. | A: chỉ bật ngôn ngữ khi adapter qua contract test; B: export JSON/Markdown từ review sở hữu, không chứa key; C: unsupported trả lỗi rõ ràng. |
## Definition of Done chung
Story chỉ DONE khi tất cả AC liên quan pass, API/schema đồng bộ, có test regression, UI empty/loading/error/success, lint/typecheck/build pass và README cập nhật. Không ghi “pass” nếu chưa chạy test.

