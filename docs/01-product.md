# 01 · Ý tưởng, scope & business rules

## Product vision
CodeMentor AI là workspace hỗ trợ học lập trình: người học nhập code, chọn ngôn ngữ, mô tả hành vi mong đợi (tùy chọn), nhận diagnostics có vị trí, lời giải thích Gemini theo trình độ và bản diff có thể kiểm tra lại. Giá trị chính: hiểu lý do, tự sửa, biết giới hạn kết luận.
| Vai trò | Nhu cầu | Phạm vi |
|---|---|---|
| Guest | Review không cần tài khoản | P0; phiên tạm thời |
| Learner | Lưu lịch sử, tiến độ | P1; tài khoản |
| Maintainer | Quản lý rule, sample, quota | P0 qua cấu hình/CLI; không có admin UI |
## Phạm vi release
- P0: JavaScript và TypeScript (lint không type-aware, không resolve dự án); editor một file, chọn runtime browser/node, sample, static-only/hybrid, Hint/Explain/Fix, Gemini contextual review, patch/diff/re-analysis, feedback trạng thái, test dataset.
- P1: xác thực, lưu lịch sử tự nguyện, dashboard học tập, export, Python/Ruff và Java/PMD thông qua adapter đã kiểm thử. P2: multi-file, GitHub import, type-aware TS, custom rules; không thuộc MVP.
- Ngoài phạm vi: chạy code tùy ý, terminal, AI agent tự sửa cả repo, tự cài package từ source, chấm điểm năng lực tuyệt đối, đảm bảo logic đúng chỉ từ lint.
## Business rules (BR)
| ID | Quy tắc bắt buộc |
|---|---|
| BR01 | Code không rỗng; tối đa 500 dòng, 50 KiB UTF-8; chỉ js/ts; runtime browser/node. |
| BR02 | Analyzer chỉ nhận text; cấu hình/rule/plugin do server quản lý; không inline config. |
| BR03 | Static chạy trước Gemini; syntax fatal thì bỏ contextual review, vẫn có thể giải thích lỗi cú pháp. |
| BR04 | Phân biệt nguồn static/ai/hybrid; AI-only là nghi vấn, không gọi là lỗi đã chứng minh. |
| BR05 | Chỉ gọi Gemini khi chọn hybrid hoặc yêu cầu AI; thông báo code gửi bên thứ ba, đồng ý trước. |
| BR06 | Kết quả gắn snapshot/version/hash; sửa code làm stale; không áp dụng patch trên bản khác. |
| BR07 | Patch phải khớp originalText; re-lint bản sao, không tự ghi đè; người dùng xác nhận. |
| BR08 | Không lưu code guest lâu dài; phiên tạm hết hạn 30 phút từ lần hoạt động hợp lệ cuối. |
| BR09 | Secret nghi ngờ: chặn gửi AI, hướng dẫn xóa; không khẳng định scanner bắt được mọi secret. |
| BR10 | Khi AI hỏng, giữ kết quả static, cho retry rõ ràng, không giả kết quả. |
| BR11 | Mọi truy cập review/suggestion phải kiểm tra chủ phiên; không tin ID từ client. |
| BR12 | Chỉ gọi patch “đã kiểm tra tĩnh”; không gọi “đúng logic” hoặc “an toàn tuyệt đối”. |

