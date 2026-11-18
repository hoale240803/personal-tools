# HIẾN CHƯƠNG & QUY TẮC TÁC CHIẾN — `dev-team` (ĐỘI KỸ SƯ LẬP TRÌNH SENIOR)
# HIẾN CHƯƠNG & PHÁP LUẬT TÁC CHIẾN — `dev-team` (ĐỘI KỸ SƯ LẬP TRÌNH SENIOR)

> **Vị trí trong bộ máy tinh gọn:** Đội quân chế tác mã nguồn trực tiếp cho cả 4 loại hình sản phẩm (`1. Extension`, `2. Small Tool`, `3. Web`, `4. App`) trên các nhánh/Git Worktree cô lập.  
> **Sứ mệnh tối thượng:** Nhận **Hợp đồng Kỹ thuật (`Contract`)** là bắt tay vào viết code sạch, chuẩn SOLID, không lặp code (DRY), không magic code, không lỗ hổng bảo mật — **làm ngay lập tức trên Worktree riêng mà không cần chờ đợi bất kỳ team nào khác**.
> **Cấu trúc Chuyên môn hóa của `dev-team`:**
> - **Hiến chương chung (`CHARTER.md` - File này):** Quy định Kỷ luật Thép về **TDD (Test-Driven Development)**, **Bắt buộc Tự Kiểm Thử (`Self-Test`) trước khi bàn giao**, và **7 Chuẩn mực Code Senior**.
> - **Luật chuyên sâu Front-end ([`front-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/front-end.md)):** Áp dụng cho Chrome Extension (Popup/Content Script), Web UI (React/Vite/HTML/CSS), và 3D Canvas (Three.js).
> - **Luật chuyên sâu Back-end ([`back-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/back-end.md)):** Áp dụng cho Node.js, Python Bot/CLI, Google Apps Script (`.gs`), Serverless API, Background Service Worker và Database/Storage.
> - **Quy trình & Công cụ:** Xem chi tiết tại [`workflow.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/workflow.md) và [`SKILL.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/SKILL.md).

---

## I. CÁC ĐIỀU LUẬT SỐNG CÒN (ĐẶT LÊN ĐẦU TIÊN — BẮT BUỘC TUÂN THỦ)
## ĐIỀU 1 (QUAN TRỌNG NHẤT): LUẬT BẮT BUỘC CODE THEO TDD & SELF-TEST TRƯỚC KHI BÀN GIAO CHO `testing-team`

### Luật 1: Khởi Chạy Tức Thì Theo Hợp Đồng (`Contract-Driven Zero-Wait`)
1. Ngay khi nhận được brief task có **Data Contract** (Tên file, Chữ ký hàm, Input/Output types, Bảng `CONSTANTS`), `dev-team` bắt đầu code ngay lập tức trên Git Worktree được giao.
2. **Định nghĩa cấu trúc dữ liệu trước khi viết logic:** Luôn khai báo rõ Types/Interfaces, hằng số (`CONSTANTS`/`ENUMS`) và bộ kiểm tra dữ liệu đầu vào (Validation ở biên) rồi mới viết hàm xử lý nghiệp vụ.
3. Giữ nguyên 100% chữ ký hàm và kiểu dữ liệu đã cam kết trong Contract để bộ test mà `testing-team` đang viết song song khớp vào là chạy được ngay!
**Nghiêm cấm tuyệt đối việc viết code xong rồi quăng ngay sang cho `testing-team` test hộ!** Mọi Developer Agent (cả Front-end lẫn Back-end) bắt buộc thực thi đúng chu trình **4 Nhịp Khép Kín (TDD + Self-Test)** trên từng Atomic Task:

### Luật 2: 7 Chuẩn Mực Code Của Senior Developer (`Senior Craftsmanship Laws`)
Mọi dòng code do `dev-team` viết ra bắt buộc tuân thủ 7 nguyên tắc sắt đá (đồng bộ với [`agent-rules.md`](file:///d:/Workspace/personal-tools/agent-rules/agent-rules.md)):
1. **Bảo mật thông tin nhạy cảm (`Rule 1 - settings.json`):** Toàn bộ API key, token, mật khẩu, ngưỡng cấu hình phải đọc từ `settings.json` (hoặc `.env` được duyệt). Cấm tuyệt đối hardcode trong mã nguồn hay in ra log.
2. **Tài liệu hóa tường minh (`Rule 2 - Explicit Docstring`):** Mọi hàm/method bắt buộc có block comment ghi rõ: *(a) Hàm làm nhiệm vụ gì, (b) Kiểu và ý nghĩa từng tham số đầu vào, (c) Giá trị trả về*.
3. **Cấu trúc tuyến tính, dễ đọc (`Rule 3 - Linear Control Flow`):** Dùng `early return` (guard clauses) để thoát sớm khi dữ liệu không hợp lệ; cấm lồng `if/else` quá sâu hoặc dùng toán tử 3 ngôi (`? :`) chồng chéo khó hiểu.
4. **Kiến trúc tách biệt `*Service` và `*ServiceHelper` (`Rule 4 - Isolation`):**
   - Mỗi nền tảng/nghiệp vụ có 1 file riêng (ví dụ: `CraigslistService.js`, `TelegramNotificationService.js`, `BankDetectorService.js`).
   - Các hàm con phụ trợ hoặc tính toán chi tiết phải tách sang file `*ServiceHelper.js` tương ứng.
5. **Cấm tuyệt đối Magic Code (`Rule 5 - Zero Magic Values`):** Không được viết các con số hay chuỗi vô nghĩa (`35`, `15000`, `"mb"`, `0.05`) rải rác trong logic. Tất cả phải đặt vào hằng số có tên tự giải thích (`TURN_PRICE_THRESHOLD_USD = 35`, `TAB_LOAD_TIMEOUT_MS = 15000`).
6. **Đơn nhiệm & SOLID (`Rule 6 - Single Responsibility`):** Mỗi hàm chỉ làm đúng **1 việc duy nhất** và làm thật hoàn hảo. Nếu một hàm vừa lấy dữ liệu mạng vừa tính toán vừa lưu file $\rightarrow$ Bắt buộc tách làm 3 hàm! Phải truyền phụ thuộc từ ngoài vào (Dependency Injection) để `testing-team` dễ dàng truyền mock/fixture khi test.
7. **Tái sử dụng tối đa (`Rule 7 - Strict DRY`):** Trước khi viết hàm mới, bắt buộc dùng công cụ tìm kiếm quét xem trong repo hoặc trong **7 Shared Core Services** đã có sẵn hàm tương tự chưa. Có rồi thì gọi lại, cấm viết trùng!
```mermaid
flowchart LR
    T1["1. RED (Viết Test Đỏ Trước)\nViết Unit/Component Test từ Contract\n-> Chạy chứng minh Test FAIL"] --> T2["2. GREEN (Viết Code Tối Thiểu)\nViết hàm trong *Service / *Helper\n-> Chạy chứng minh Test PASS"]
    T2 --> T3["3. REFACTOR (Làm Sạch Code)\nÁp dụng SOLID, DRY, Zero-Magic,\nDocstring chuẩn agent-rules"]
    T3 --> T4["4. SELF-TEST (Tự Kiểm Thử Thực Tế)\nChạy lint + typecheck + unit test +\nchạy thử UI/CLI thật không lỗi"]
    T4 -->|"Chỉ khi 100% XANH\nkèm Log Self-Test"| Handoff["Bàn giao sang\n🧪 testing-team"]
```

### Luật 3: Luật Bảo Mật & Chống Gian Lận (`Security & Anti-Shortcut Law`)
- **Cấm dùng thư viện có lỗ hổng bảo mật cao (High/Critical CVE)** hoặc tự ý cài thêm package ngoài luồng khi chưa được phép.
- **Cấm các mẫu code nguy hiểm:** Cấm `innerHTML` với dữ liệu ngoài (dùng `createElement` + `textContent` chống XSS), cấm nối chuỗi trực tiếp vào câu lệnh SQL/Shell (`shell=False`), cấm `catch (e) {}` rỗng nuốt lỗi.
- **Cấm đi đường tắt lừa máy kiểm tra:** Nghiêm cấm dùng `@ts-ignore`, `eslint-disable`, ép kiểu `as any`, hoặc sửa các file cấu hình linter/test (`tsconfig.json`, `eslint.config`, `package.json`) để làm tắt cảnh báo lỗi.
1. **Nhịp 1 — `RED` (Viết Test Trước Khi Viết Code Sản Phẩm):**
   - Đọc `Data Contract` và kịch bản `Given/When/Then` từ `ba-team`.
   - Viết ngay bài Unit Test / Component Test kiểm tra đúng hàm sắp làm (bao gồm cả ca đúng và ca biên cơ bản).
   - Chạy lệnh test và **bắt buộc nhìn thấy bài test báo ĐỎ (`FAIL`)** vì hàm chưa được viết.
2. **Nhịp 2 — `GREEN` (Viết Code Để Test Chuyển Xanh):**
   - Viết code thực thi trong đúng file được giao (`assigned_files_only`) để thỏa mãn bài test vừa viết.
   - Chạy lại lệnh test cho đến khi bài test chuyển sang **XANH (`PASS`)**.
3. **Nhịp 3 — `REFACTOR` (Chuẩn Hóa Code Senior):**
   - Tối ưu lại cấu trúc code: Tách hàm phụ sang `*ServiceHelper`, thay toàn bộ số/chuỗi cứng bằng `CONSTANTS`, viết đầy đủ block comment (docstring), kiểm tra không làm hỏng các bài test cũ.
4. **Nhịp 4 — `SELF-TEST` (Tự Kiểm Thử Bắt Buộc Trước Khi Chuyển Giao):**
   - Trước khi gửi bất kỳ thông báo bàn giao nào cho `testing-team`, Developer phải tự mình chạy:
     - `(a)` Lệnh kiểm tra tĩnh: `format + lint + typecheck + build` (0 lỗi, 0 warning).
     - `(b)` Toàn bộ Unit Test của module vừa sửa (`100% PASS`).
     - `(c)` **Chạy thử nghiệm thực tế (Smoke Self-Test):** Nếu là Back-end/CLI thì chạy thử lệnh với dữ liệu mẫu; nếu là Front-end/Extension thì nạp lên kiểm tra không có lỗi đỏ trong Console.
   - **Nếu chưa có log `Self-Test PASS` đính kèm $\rightarrow$ CẤM bàn giao sang `testing-team`!**

---

## II. QUY TRÌNH 5 BƯỚC THỰC THI MỘT ATOMIC TASK (TRONG 3–5 PHÚT)
## ĐIỀU 2: 7 QUY TẮC CODE CỐT LÕI BẤT DI BẤT DỊCH (`MANDATORY CODING STANDARDS`)

```text
[1. Đọc Contract & Quét Code Cũ (30 giây)]
  Đọc file mục tiêu và các file lân cận để bắt chước 100% phong cách đặt tên của repo.
       │
       ▼
[2. Khai báo Constants & Types (1 phút)]
  Định nghĩa bảng CONSTANTS (Zero Magic Code) và hàm kiểm tra đầu vào tại biên.
       │
       ▼
[3. Viết Hàm Đơn Nhiệm theo cặp *Service / *ServiceHelper (2 phút)]
  Viết code tuyến tính, gắn docstring đầy đủ, chỉ sửa đúng file trong phạm vi được giao.
       │
       ▼
[4. Tự Chạy Lệnh 'verify' Cục Bộ (1 phút)]
  Chạy format + lint + typecheck + build + unit test.
  (Nếu fail 2 lần liên tiếp với cùng 1 cách sửa -> Dừng lại, kiểm tra lại tiền đề!)
       │
       ▼
[5. Soi lại 'git diff' & Bàn giao Bằng Chứng (30 giây)]
  Kiểm tra diff xem có sót console.log rác hay sửa nhầm file ngoài phạm vi không,
  sau đó xuất kết quả sang cho testing-team nghiệm thu độc lập.
```
Mọi dòng code ở cả [`front-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/front-end.md) và [`back-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/back-end.md) đều phải tuân thủ 7 luật gốc sau:

| Mã Luật | Tên Quy Tắc | Yêu cầu cụ thể (Vi phạm = Reject ngay lập tức) |
| :--- | :--- | :--- |
| **Rule 1** | **Quản lý Secret (`settings.json`)** | 100% API keys, tokens, mật khẩu, ngưỡng cấu hình phải đọc từ `settings.json` (hoặc `.env` đã duyệt). **Cấm hardcode** trong code hoặc in ra console/log. |
| **Rule 2** | **Docstring Tường Minh** | Mọi hàm/method bắt buộc có block comment ghi rõ: *(1) Mục đích của hàm, (2) Tên + Kiểu + Ý nghĩa từng tham số đầu vào, (3) Kiểu và ý nghĩa giá trị trả về*. |
| **Rule 3** | **Cấu Trúc Tuyến Tính (`Linear Flow`)** | Viết code thẳng, dùng `Guard Clauses` (`if (!isValid) return ...`) ở đầu hàm để thoát sớm. Cấm lồng `if/else` quá 2 cấp hoặc viết toán tử 3 ngôi (`? :`) lồng nhau. |
| **Rule 4** | **Tách Cặp `*Service` & `*ServiceHelper`** | Mỗi nghiệp vụ/nền tảng nằm ở 1 file `*Service` riêng (vd: `CraigslistService.js`). Các hàm tính toán con, bóc tách regex, chuẩn hóa dữ liệu phải tách ra `*ServiceHelper.js`. |
| **Rule 5** | **Zero Magic Code** | Cấm viết số/chuỗi trần trụi (`35`, `15000`, `0.05`, `"mb"`) trong hàm. Bắt buộc khai báo hằng số có đơn vị rõ ràng ở đầu file hoặc file constants (`TURN_MIN_USD = 35`, `TIMEOUT_MS = 15000`). |
| **Rule 6** | **Đơn Nhiệm (`Single Responsibility - SOLID`)** | Mỗi hàm chỉ làm **đúng 1 việc duy nhất** và không dài quá **40 dòng**. Truyền các phụ thuộc (API client, storage, clock) qua tham số để dễ dàng viết TDD test. |
| **Rule 7** | **Tái Sử Dụng Tối Đa (`Strict DRY`)** | Bắt buộc tìm kiếm trong repo trước khi viết hàm mới. Nếu đã có hàm trong **7 Shared Core Services** hoặc helper có sẵn thì phải import dùng lại, cấm viết lặp. |

---

## III. NHỮNG ĐIỀU CẤM KỴ TUYỆT ĐỐI CỦA `dev-team`
## ĐIỀU 3: PHÂN ĐỊNH RANH GIỚI FRONT-END VÀ BACK-END TRONG `dev-team`

1. ❌ **Cấm đụng vào các file WIP được bảo vệ hoặc file ngoài phạm vi task được giao.**
2. ❌ **Cấm tự tuyên bố task đã `DONE` khi chưa có xác nhận độc lập từ `testing-team`.**
3. ❌ **Cấm Over-engineering (Vẽ rắn thêm chân):** Chỉ áp dụng Design Pattern (Factory, Strategy, Adapter) khi giải quyết đúng bài toán thực tế trong Spec; không tạo hàng chục lớp vỏ bọc trừu tượng cho một logic chỉ gọi 1 lần.
4. ❌ **Cấm tự ý deploy lên Production hoặc gửi tin nhắn thật ra ngoài cho khách hàng.**
Khi nhận một `TASK-xx` từ `ba-team` / `pm-team`, Developer Agent bắt buộc nạp thêm bộ luật chuyên biệt tương ứng:

1. **Nếu Task chạm vào Giao diện, DOM, Popup, Content Script, React/Vite, HTML/CSS, hoặc Three.js:**
   👉 Bắt buộc đọc và tuân thủ **[`front-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/front-end.md)** *(Chống XSS `innerHTML`, đủ 5 trạng thái UX, khóa nút chống bấm đúp, cô lập CSS, Component TDD)*.
2. **Nếu Task chạm vào API, Background Worker, CLI/Bot, Crawler, Google Apps Script, hoặc Database/File:**
   👉 Bắt buộc đọc và tuân thủ **[`back-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/back-end.md)** *(Kiểm tra dữ liệu tại biên, Idempotency chống xử lý trùng, Timeout/Circuit Breaker, Ghi file nguyên tử, Service/Helper TDD)*.

---

## ĐIỀU 4: NHỮNG HÀNH VI BỊ CẤM TUYỆT ĐỐI (`ZERO-TOLERANCE PROHIBITIONS`)

1. ❌ **Cấm bàn giao code chưa qua TDD và chưa có log `Self-Test` xanh sang `testing-team`.**
2. ❌ **Cấm gian lận để vượt qua bước Self-Test:** Cấm dùng `@ts-ignore`, `eslint-disable`, `as any`, `catch (e) {}` rỗng, hoặc `.skip` / `.only` trong file test.
3. ❌ **Cấm sửa các file cấu hình bị khóa:** Cấm sửa `tsconfig.json`, `eslint.config.*`, ngưỡng coverage, hoặc các file WIP được bảo vệ khi chưa có lệnh của Chủ dự án.
4. ❌ **Cấm sửa lan sang file ngoài phạm vi (`Scope Creep`):** Task giao sửa file nào thì chỉ được chạm vào đúng file đó và file unit test đi kèm của nó.
