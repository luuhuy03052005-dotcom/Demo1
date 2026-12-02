# 12 · Prompt kiểm thử, nghiệm thu & triển khai

## PROMPT 07 — QA & release gate
Đóng vai QA Lead và DevSecOps. Đọc toàn bộ đặc tả và code hiện tại. Tạo traceability matrix US01–US20 → AC → test ID → file → kết quả thực tế (PASS/FAIL/NOT RUN/OUT OF SCOPE). Tạo ít nhất 60 fixture theo docs/08, phân biệt nhãn đã review và chưa review; chạy static baseline và benchmark AI-only/hybrid opt-in nếu có key/quota. Không tự kết luận chất lượng cao nếu thiếu dữ liệu. Chạy unit, integration, E2E, accessibility, typecheck, lint, build, smoke, load; kiểm tra desktop/mobile, stale, no execute, secret exposure, ownership, invalid JSON, partial. Sửa lỗi theo root cause, tránh thay đổi spec để test pass. Xuất test report có commit, env, model, ruleset, lệnh, số lượng pass/fail, metric và limitation. Bàn giao Docker Compose, .env.example, README chạy dev/prod, OpenAPI, dataset và ADR. Nếu không thể gọi Gemini thật, ghi NOT RUN và hướng dẫn người dùng smoke test; không báo thành công. Không triển khai P1/P2 khi chưa duyệt. Chỉ tuyên bố release ready khi gate P0 đạt.
## Prompt review độc lập (dùng sau mỗi stage)
Bạn là reviewer độc lập. Đối chiếu diff với BR/US/AC, API contracts và design rationale. Tìm lỗi nghiệp vụ, race condition, stale state, auth, injection, privacy, resource leak, mobile/accessibility và test coverage. Báo theo severity, file:line, evidence, impact, cách sửa tối thiểu, AC bị ảnh hưởng. Phân biệt lỗi chắc chắn và nghi vấn. Không sửa code ngay khi chỉ được yêu cầu review; không tự công nhận test chưa chạy. Đề xuất regression test và xác định blocker release.
## Demo nghiệm thu end-to-end
1. Mở sample JS `let price = 100; console.log(prcie);` trong runtime node. Review static: no-undef tại prcie; có thể thêm unused variable theo ruleset. Không gọi Gemini.
2. Hybrid: consent, giải thích beginner bằng tiếng Việt. Hint không trả patch. Yêu cầu Fix, kiểm tra diff đổi prcie → price; static re-analysis cho thấy lỗi mục tiêu biến mất, không sinh lỗi mới.
3. Sửa editor trước Accept → stale/409, không ghi đè. Review lại, Accept rồi Undo. Dùng expected behavior để kiểm tra ví dụ sum dùng phép trừ; AI-only phải là nghi vấn.
4. Tắt Gemini hoặc mock 429 → static result còn dùng được; thử secret giả và cross-session → chặn đúng. Test 360px không tràn trang. Xóa review → không truy cập lại.
## Deliverables
Source + lockfile; .env.example không secret; Docker config; API docs; user stories/AC; ADR; dataset có ground truth; test report + benchmark; demo script; known limitations. Code phải chạy thật hoặc ghi chính xác phần chưa hoàn thành.

