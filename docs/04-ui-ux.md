# 05 · UI/UX specification & design rationale

## Design system
Phong cách developer workspace tối giản, light/dark; tiếng Việt mặc định, thuật ngữ kỹ thuật tiếng Anh giữ nguyên khi hữu ích. Font UI system sans; editor monospace; spacing 4/8/12/16/24/32 px; radius 8–12px. Light: background #F8FAFC, surface #FFFFFF, text #0F172A, primary #2563EB; dark: #101620, #171F2D, #E2E8F0, #83AAFF. Severity có icon + chữ + màu, không chỉ màu. Kiểm tra contrast thực tế trước release.
| Screen / vùng | Thành phần và hành vi | Vì sao thiết kế |
|---|---|---|
| / | Hero ngắn, CTA “Review code”, sample | Vào chức năng chính nhanh, không marketing dài. |
| /workspace | Toolbar: language/runtime/level, sample, mode; expected behavior thu gọn; Review | Input có ngữ cảnh, giảm thao tác. |
| Editor 60% | File tab, line number, markers, gutter, undo, resize | Vị trí code là trọng tâm. |
| Issues 40% | Counts, filters, list, source, severity, rule, line, details | Tách phát hiện và giải thích; hạn chế quá tải. |
| Diff drawer/tab | Before/After, static validation, new issues, Accept/Reject | Không ghi đè trước khi xem và đồng ý. |
| /samples | Filter theo language/category; mở sample | Học theo ví dụ có ground truth. |
| /history, /learning | P1: list, delete, rule trends | Chỉ hiện khi có chức năng thật. |
## Responsive & accessibility
Desktop ≥1024px: split editor/issues, resize bằng chuột và bàn phím. Tablet 768–1023px: panel có thể thu gọn. Mobile <768px: Code/Issues/Diff tabs, CodeMirror adapter, inline diff, nút Review không che code, tap target mục tiêu 44px, editor scroll riêng. Giữ code/selection khi đổi tab; không mount 2 editor đồng thời. Lazy load editor/diff; worker đúng bundler; kiểm tra IME tiếng Việt và keyboard navigation. Không dùng horizontal page scroll.
## UI states bắt buộc
| State | Hành vi |
|---|---|
| Idle / invalid | Hướng dẫn nhập code, validation inline, CTA hợp lý. |
| Queued / static / AI | Hiện phase, không phần trăm giả; static result có trước AI. |
| Completed / clean | “Không phát hiện vấn đề theo phạm vi phân tích”; không nói code đúng tuyệt đối. |
| Partial / failed | Giữ static nếu có; phân biệt 429, timeout, safety, analyzer fail; retry phù hợp. |
| Stale | Banner “Code đã thay đổi”; tắt Apply và marker cũ; Review lại. |
| Diff ready / blocked | Hiện kết quả kiểm tra; nếu blocked nêu nguyên nhân và disable Accept. |
## Component contracts
EditorAdapter: get/set text, revealRange, setMarkers, clearMarkers, undo, focus. ReviewToolbar → draft store; IssueList → selectedIssueId; IssueDetail → explain/fix mutation; DiffPanel → suggestion validate/apply; StatusBar → server state. Không gọi API trong render. Dùng snapshot + request generation để bỏ response cũ.

