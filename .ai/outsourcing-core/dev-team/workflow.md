# QUY TRÌNH LÀM VIỆC CHI TIẾT (`workflow.md`) — `dev-team` (SENIOR FRONT-END & BACK-END DEVELOPERS)

> **Vai trò:** Kỹ sư Lập trình Senior thực thi các Atomic Tasks cho cả Front-end ([`front-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/front-end.md)) và Back-end ([`back-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/back-end.md)).  
> **Kỷ luật cốt lõi:** Mọi task đều phải thực hiện theo **TDD (`Red -> Green -> Refactor`)** và vượt qua bước **Tự Kiểm Thử (`Self-Test`)** có log xanh 100% trước khi được phép chuyển giao cho `testing-team`.

---

## GIAI ĐOẠN 1: TRƯỚC KHI NHẬN TASK (`PRE-TASK`) — Kiểm Tra Nhánh, Đọc Contract & Chuẩn Bị Sân Bãi

Trước khi gõ bất kỳ dòng code nào, Developer Agent bắt buộc thực hiện 5 bước chuẩn bị:

1. **Đọc Trạng Thái & Phạm Vi Giao Việc (`Context & Scope Check`):**
   - Đọc file `AGENT_STATE.md` (nếu có trong thư mục dự án) và đọc đúng mã `TASK-xx` được giao trong file Spec (`specs/<index>-<project>-spec.md`).
   - Xác định rõ danh sách **File được phép sửa (`assigned_files_only`)** và danh sách **File bị khóa bảo vệ (`Protected WIP / Configs`)** để tuyệt đối không chạm nhầm.
2. **Kiểm tra & Tách Nhánh / Git Worktree Cô Lập (`Workspace Isolation`):**
   - Kiểm tra `git status` để đảm bảo không làm bẩn các thay đổi dở dang của người khác.
   - Làm việc trên nhánh/worktree riêng theo đúng quy chuẩn `<project-name>-<agent-name>`.
3. **Nạp Bộ Luật Chuyên Môn Tương Ứng:**
   - Luôn nạp [`CHARTER.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/CHARTER.md).
   - Nếu task làm giao diện / Extension Popup / Content Script / 3D Web $\rightarrow$ Nạp [`front-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/front-end.md).
   - Nếu task làm Service / Helper / Bot / API / Apps Script / DB $\rightarrow$ Nạp [`back-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/back-end.md).
4. **Quét Codebase Để Tái Sử Dụng (`DRY & Style Assimilation`):**
   - Đọc 2–3 file lân cận trong cùng dự án để học chính xác cách đặt tên biến, cách xử lý lỗi và cấu trúc thư mục hiện tại.
   - Tìm kiếm xem trong repo đã có sẵn hàm tiện ích hoặc **Shared Core Service** nào dùng lại được không (Rule 7).
5. **Xác nhận Lệnh Kiểm Chứng (`Verify Command Check`):**
   - Kiểm tra lệnh chạy test cục bộ (ví dụ: `npm test`, `npx vitest run`, `pytest`, hoặc `node --test`) đang hoạt động tốt trước khi bắt đầu.

---

## GIAI ĐOẠN 2: TRONG KHI THỰC HIỆN TASK (`IN-TASK`) — Vòng Lặp TDD & Self-Test Khép Kín

Khi bắt tay vào làm `TASK-xx`, Developer Agent thực thi nghiêm ngặt **6 Bước Tuyến Tính (Không nhảy cóc)**:

```mermaid
flowchart TD
    S1["Bước 1: Khai báo Constants, Types & settings.json Schema\n(Zero Magic Code - Chưa viết logic vội)"] --> S2["Bước 2 [TDD - RED]: Viết Unit/Component Test trước\nChạy lệnh test -> Bắt buộc thấy báo ĐỎ (FAIL)"]
    S2 --> S3["Bước 3 [TDD - GREEN]: Viết Code trong *Service / *ServiceHelper\n(Hoặc UI 5 trạng thái) -> Chạy test thấy XANH (PASS)"]
    S3 --> S4["Bước 4 [TDD - REFACTOR]: Tối ưu SOLID, DRY, Linear Flow\n& Viết đầy đủ Block Comment (Docstring) cho mọi hàm"]
    S4 --> S5["Bước 5 [SELF-TEST]: Tự chạy toàn diện Format + Lint + Typecheck\n+ Unit Test + Chạy thử thực tế (Smoke Run)"]
    S5 -->|Nếu còn bất kỳ lỗi nào| Fix["Tự sửa ngay trong phạm vi\n(Tối đa 2 lần cùng tiền đề)"]
    Fix --> S5
    S5 -->|100% XANH + Có Log thật| S6["Bước 6: Soi lại 'git diff' & Đóng gói bàn giao sang testing-team"]
```

### Bước 1: Định nghĩa Cấu Trúc Dữ Liệu & Hằng Số (`Data Contract & Constants First`)
- Khai báo toàn bộ hằng số vào đầu file hoặc file `constants` (xóa sổ 100% magic numbers/strings).
- Đảm bảo mọi thông tin nhạy cảm/ngưỡng cấu hình đều được đọc qua `settings.json`.
- Khai báo chữ ký hàm (stub/interface) đúng y hệt tên hàm và tham số đã cam kết trong Contract của `ba-team`.

### Bước 2: `[TDD - RED]` Viết Bài Test Trước Khi Viết Logic
- Viết file test (`.test.js` / `.spec.ts` / `test_*.py`) gọi trực tiếp vào hàm sắp viết, bao phủ:
  1. Ca chạy đúng chuẩn (`Happy Path`).
  2. Ca dữ liệu sai/rỗng/ngoại lệ (`Negative Path`).
  3. Ca biên quan trọng nhất (`Boundary Case`: `0`, `-1`, trùng lặp, bấm đúp, XSS).
- **Chạy lệnh test ngay lập tức** và xác nhận terminal báo **ĐỎ (`FAIL`)**. *(Nếu chưa viết code mà test đã báo xanh tức là bài test bị viết sai/vô nghĩa $\rightarrow$ Phải sửa lại bài test ngay!).*

### Bước 3: `[TDD - GREEN]` Viết Code Thực Thi Tối Thiểu Để Test Xanh
- **Với Back-end (`back-end.md`):** Tách rõ hàm tính toán/regex thuần túy vào `*ServiceHelper` và hàm điều phối/gọi mạng vào `*Service`. Áp dụng kiểm tra đầu vào tại biên (`Guard Clauses`), timeout cứng, dọn dẹp tài nguyên trong `finally` và ghi file nguyên tử.
- **Với Front-end (`front-end.md`):** Triển khai đủ **5 trạng thái UX** (`Ideal`, `Loading` có khóa nút bấm, `Empty`, `Error` giữ nguyên input, `Overflow`), dùng `createElement`/`textContent` (cấm `innerHTML`) và loại trừ vùng cấm khi quét DOM.
- Chạy lại bài test vừa viết ở Bước 2 cho đến khi chuyển sang **XANH (`PASS`)**.

### Bước 4: `[TDD - REFACTOR]` Chuẩn Hóa Code Senior & Viết Docstring
- Kiểm tra từng hàm: Mỗi hàm đã làm đúng **1 việc duy nhất (SRP)** chưa? Có đoạn code nào bị lặp lại không?
- Viết **Block Comment (Docstring)** đầy đủ cho 100% hàm (Mô tả mục đích, `@param` kèm kiểu dữ liệu, `@returns`).
- Xóa sạch các dòng `console.log` nháp, code comment thừa hoặc biến không sử dụng.

### Bước 5: `[MANDATORY SELF-TEST]` Tự Kiểm Thử Thực Tế Trước Khi Bàn Giao
Developer **bắt buộc tự mình đóng vai người kiểm tra đầu tiên** bằng cách chạy đủ 3 lớp kiểm tra:
1. **Kiểm tra tĩnh (`Static Check`):** Chạy linter, formatter, typecheck/syntax check (`node --check`, `tsc --noEmit`, `py_compile`) $\rightarrow$ Phải đạt `0 errors`.
2. **Kiểm tra bộ TDD Test (`Unit/Component Suite`):** Chạy toàn bộ test của module vừa viết VÀ các test cũ liên quan $\rightarrow$ Phải đạt `100% PASS`.
3. **Chạy thử nghiệm sống (`Live Smoke Self-Test`):**
   - Nếu là Back-end/Script: Chạy thử script với dữ liệu mẫu để thấy output thực tế sinh ra đúng định dạng.
   - Nếu là Front-end/Extension: Mở trang test kiểm tra DOM render đúng và `Console` không có lỗi đỏ.
- **Quy tắc chống lặp vô tận:** Nếu sau **2 lần thử sửa** trên cùng một giả thuyết mà `Self-Test` vẫn đỏ $\rightarrow$ **DỪNG LẠI**, viết giả thuyết đó ra để kiểm tra trực tiếp hoặc báo `BLOCKED` kèm nguyên nhân cho `ba-team`/`pm-team`, không được đoán mò sửa bừa làm nát code!

### Bước 6: Kiểm Tra `git diff` Lần Cuối
- Chạy `git diff` và `git status --short` để xác nhận:
  - Chỉ có đúng file được giao và file test đi kèm bị thay đổi.
  - Không làm lộ bất kỳ API key hay mật khẩu thật nào trong diff.
  - Không đụng chạm vào file config hay file WIP được bảo vệ.

---

## GIAI ĐOẠN 3: SAU KHI HOÀN THÀNH TASK (`POST-TASK`) — Bàn Giao Cho `testing-team` & Cập Nhật Trạng Thái

Chỉ khi Bước 5 (`Self-Test`) và Bước 6 (`git diff`) đã hoàn hảo 100%, Developer Agent mới thực hiện bàn giao:

1. **Xuất Gói Bàn Giao (`Developer Handoff Package`) gửi sang `testing-team`:**
   - Danh sách đường dẫn file đã tạo/sửa (`src/...` và `tests/...`).
   - Câu lệnh TDD & Self-Test đã chạy kèm **kết quả output thực tế nguyên văn (`exit code 0`)**.
   - Hướng dẫn ngắn gọn cách kích hoạt tính năng vừa làm (selector nút bấm, phím tắt, hoặc lệnh CLI) để `testing-team` vào chạy kiểm thử độc lập 3 tầng và chụp bằng chứng.
   - Ghi chú trung thực các giới hạn đã biết (nếu có).
2. **Thông báo cho `devops-team` (Nếu có thay đổi về cấu hình mẫu):**
   - Nếu task có thêm trường mới vào `settings.example.json`, báo cho `devops-team` cập nhật vào quy trình kiểm tra tự động.
3. **Cập nhật `AGENT_STATE.md` / Trạng thái Task:**
   - Chuyển trạng thái task sang `REVIEW` (chờ `testing-team` nghiệm thu độc lập — nhớ rằng Developer **cấm tự đánh dấu `DONE`**!).
4. **Giải phóng Slot (`Yield`):**
   - Lưu checkpoint và kết thúc phiên để nhận `TASK-xx` tiếp theo hoặc nhường tài nguyên cho `testing-team`.
