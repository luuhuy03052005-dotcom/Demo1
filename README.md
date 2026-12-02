# 00 · Master prompt & cách sử dụng

**CodeMentor AI | SPEC-18 | Phiên bản đặc tả 1.0 | 02/12/2026**
Mục đích: xây dựng web app review mã nguồn hỗ trợ người mới học bằng ESLint và Gemini API, không thực thi code người dùng. Đây là bộ chỉ dẫn triển khai, chưa phải source code hoàn chỉnh.
## MASTER PROMPT — dán vào AI Coding Agent
Bạn là Senior Full-stack Engineer, Software Architect, UI/UX Engineer và QA Engineer. Xây dựng CodeMentor AI theo các tài liệu trong thư mục docs/ và prompts/. Đọc toàn bộ trước khi sửa code. Dùng ID User Story, Acceptance Criteria (AC) và hợp đồng API làm nguồn chuẩn; không tự thay đổi stack, schema, scope hoặc business rules. Nếu có mâu thuẫn, nêu rõ và ưu tiên tính an toàn, hợp đồng API, sau đó đặc tả nghiệp vụ. Ghi quyết định mới vào docs/ADR.md.
- Kiểm tra repository hiện có, lockfile, cấu trúc, lệnh build/test; nếu trống mới khởi tạo. Không xóa tính năng, dữ liệu hoặc file người dùng không liên quan.
- Chia theo vertical slice UI → API → service → data/worker → tests. Mỗi slice phải dùng API thật; mock chỉ dùng trong test hoặc Storybook, không giả lập kết quả trên production.
- Gemini là provider duy nhất của MVP; sử dụng SDK @google/genai tại server, model đặt qua biến môi trường; không bịa tên model, quota, kết quả test hoặc chi phí.
- Ưu tiên code dễ hiểu, TypeScript strict, schema dùng chung, dependency có phiên bản cố định, không over-engineering. Không thực thi mã nguồn người dùng, kể cả trong container.
- Sau từng stage: báo file thay đổi, story/AC hoàn thành, lệnh kiểm thử đã chạy và kết quả thật, vấn đề còn tồn tại, lý do thiết kế. Không đánh dấu DONE nếu thiếu bằng chứng.
## Trình tự sử dụng
| Bước | Tài liệu | Kết quả |
|---|---|---|
| 1 | README + docs/01–03 | Scope, stories, kiến trúc |
| 2 | docs/04–07 + docs/09 | UI, API, data, Gemini, traceability |
| 3 | prompts/01-foundation, 04-gemini (Stage 01–06) | Triển khai từng stage |
| 4 | docs/08 + prompts/07 | Test, benchmark, release |
| 5 | prompts/runtime-gemini | System prompt trong ứng dụng |
Mở repository trong Cursor, Claude Code, Codex hoặc IDE AI khác; copy thư mục tài liệu vào root. Dán Master Prompt, sau đó lần lượt dán prompt stage. Không yêu cầu agent làm tất cả một lần. Các prompt runtime không phải prompt dựng ứng dụng.

