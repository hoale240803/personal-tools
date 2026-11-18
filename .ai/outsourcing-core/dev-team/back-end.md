# QUY CHUẨN KỸ THUẬT CHUYÊN SÂU — BACK-END & AUTOMATION DEVELOPER (`back-end.md`)

> **Phạm vi áp dụng:** Mọi công việc liên quan đến **Node.js / TypeScript Services**, **Python Bots & Scrapers**, **Chrome Extension Background Service Worker (`background.js`)**, **Google Apps Script (`.gs`)**, **Serverless API (`api/`)**, và **Database / Local Storage / Google Sheets CRUD**.  
> **Luật thượng tôn:** Tuân thủ [`CHARTER.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/CHARTER.md) — **Bắt buộc viết TDD Unit/Integration Test trước, xử lý chặt các ca lỗi mạng/trùng lặp/rác bộ nhớ, và tự chạy Self-Test xanh 100% trước khi bàn giao sang `testing-team`**.

---

## 1. 6 LUẬT KỸ THUẬT SỐNG CÒN CỦA BACK-END DEVELOPER

### 1.1. Kiểm tra Dữ liệu Nghiêm ngặt tại Biên (`Strict Boundary Validation`)
- Mọi dữ liệu đến từ bên ngoài (Request body, JSON từ API bên thứ ba, nội dung Email, HTML cào về, cấu hình từ `settings.json`, hay kết quả trả về từ AI Gemini) đều bị coi là **Không đáng tin cậy (`Untrusted Input`)**.
- Phải viết hàm kiểm tra kiểu dữ liệu, giới hạn độ dài, đơn vị tiền tệ và lọc ký tự độc hại (ví dụ: chặn **Formula Injection** bắt đầu bằng `=`, `+`, `-`, `@` trước khi ghi vào Google Sheets hoặc CSV; làm sạch markdown fence ```` ```json ```` trước khi `JSON.parse`).

### 1.2. Chống Xử Lý Trùng Lặp & Chống Gọi Đúp (`Idempotency & Deduplication Law`)
- **Chống bắn thông báo trùng (Telegram / Gmail):** Phải kiểm tra `messageId` / `jobUrl` / `listingId` trong `DeduplicationStore` trước. **Chỉ đánh dấu "Đã gửi" SAU KHI lệnh gửi Telegram/Email trả về thành công (`Commit-After-Notify`)** — nếu mạng đứt lúc đang gửi thì lần quét sau vẫn gửi lại được, không bị mất tin.
- **Chống chạy chồng chéo (`Concurrency Lock`):**
  - Với Background Tab Queue (`02-best-buy`): Dùng cờ khóa `isProcessingLoaded` cho từng `tabId` để sự kiện `chrome.tabs.onUpdated` bắn nhiều lần không làm chạy lặp kịch bản cào.
  - Với API Sync / Google Apps Script (`05-expense-tool`, `13-expense-app`): Dùng khóa đồng bộ (`SyncLock` / `LockService`) để khi Cron và Webhook `doPost(e)` chạy cùng lúc không chèn 2 dòng giống hệt nhau vào Sheet.

### 1.3. Bảo Vệ Bộ Nhớ, Timeout & Cầu Dao Tự Ngắt (`Resource & Circuit-Breaker Law`)
- **Mọi lời gọi mạng hoặc mở tab ngầm bắt buộc có `Timeout` cứng** (đọc từ `settings.json`, ví dụ `REQUEST_TIMEOUT_MS = 15000`).
- **Luôn dọn dẹp tài nguyên trong khối `finally`:** Nếu mở tab ẩn (`chrome.tabs.create({ active: false })`) để lấy giá, dù thành công hay lỗi/timeout cũng **bắt buộc đóng tab (`chrome.tabs.remove`)** trong khối `finally` để không làm tràn RAM máy người dùng.
- **Xử lý dữ liệu lớn:** Với các API trả về payload nặng (như `data.json` 8.9MB của `trading-tool`), phải bật nén `gzip`, kiểm tra trần dung lượng (`MAX_PAYLOAD_BYTES`) và lọc lấy đúng trường cần thiết rồi giải phóng bộ nhớ ngay.
- **Circuit Breaker & Cooldown khi gặp lỗi `429` / `503`:** Khi API bên ngoài báo quá tải hoặc hết hạn mức (`429`), lập tức đưa key/endpoint đó vào trạng thái nghỉ (`Cooldown 60s - 900s`), tuyệt đối không retry điên cuồng trong vòng lặp `while(true)`.

### 1.4. Ghi Dữ Liệu Nguyên Tử & Bảo Vệ Cấu Trúc Gốc (`Atomic Persistence & Layout Safety`)
- **Ghi file JSON cục bộ (`Atomic File Write`):** Để tránh mất sạch dữ liệu khi máy sập nguồn giữa lúc đang lưu (như `signal_state.json`), bắt buộc ghi ra file tạm `.tmp` trước rồi mới dùng lệnh đổi tên nguyên tử (`fs.renameSync` / `os.replace`) đè lên file chính.
- **Bảo vệ công thức Google Sheets:** Khi chèn dòng giao dịch mới vào bảng tính có sẵn vùng tổng kết (như Hàng `1–85` trong `05-expense-management-tool`), chỉ được chèn từ đúng hàng quy định (`insertRowAfter(85)`) và sao chép định dạng dòng mẫu, tuyệt đối không ghi đè làm hỏng công thức `=SUM(...)` của người dùng.

### 1.5. Toán Học Tất Định & Chống Sai Số Số Thực (`Deterministic Math & Anti-Flapping`)
- **Tính tiền tệ:** Chuyển về đơn vị nguyên nhỏ nhất (`cents` hoặc `VND` nguyên) khi cộng trừ chia tỷ lệ (như chia lương `60/40`, trừ phí thẻ, tính TCO xe hơi) để không bị lỗi làm tròn số thực `0.1 + 0.2 = 0.30000000000000004`.
- **Chống nhiễu tín hiệu (`Hysteresis & Confirmation Window`):** Với các bot canh ngưỡng giá/thanh khoản (`03-trading-tool`, `08-cheap-flight-tool`), phải áp dụng biên trễ (`Hysteresis`) hoặc mức giảm tối thiểu (`Price Drop Delta`) để không spam thông báo liên tục khi giá giật lên xuống quanh vạch ranh giới.

### 1.6. Quy Tắc Riêng Cho Môi Trường Đặc Thù (Như Google Apps Script `.gs`)
- Trong môi trường Google Apps Script (`05-expense-management-tool`), các file `.gs` dùng chung Global Scope $\rightarrow$ **Cấm dùng `require()`, `import`, `module.exports`** của Node.js làm lỗi trình biên dịch GAS.

---

## 2. QUY TRÌNH TDD & SELF-TEST BẮT BUỘC CỦA BACK-END DEV

Trước khi chuyển giao bất kỳ task Back-end nào sang cho `testing-team`, Back-end Dev bắt buộc thực hiện:

1. **Bước 1 — Viết Unit Test TDD cho `*ServiceHelper` và `*Service` (ĐỎ $\rightarrow$ XANH):**
   - Viết bài test kiểm tra:
     - `(a)` Đầu vào hợp lệ chuẩn (Happy Path).
     - `(b)` Đầu vào thiếu trường, sai kiểu, hoặc chứa ký tự độc hại / ngoại tệ sai quy định.
     - `(c)` Lỗi mạng `429`/`500`/Timeout (đảm bảo không mất dữ liệu và không đánh dấu nhầm là đã gửi).
     - `(d)` Ca biên: giá trị `0`, `-1`, trùng lặp ID 2 lần liên tiếp.
   - Chạy test chứng minh **ĐỎ (`FAIL`)** trước $\rightarrow$ Viết code cho đến khi **XANH (`100% PASS`)**.
2. **Bước 2 — Chạy CLI / Integration Self-Test Thực Tế:**
   - Chạy trực tiếp hàm/script trên terminal với dữ liệu mẫu (dry-run/mock endpoint) để xác nhận code chạy trơn tru từ đầu đến cuối, tạo đúng file/output và trả về `exit code 0`.
3. **Bước 3 — Bàn giao sang `testing-team`:**
   - Đính kèm kết quả chạy TDD test + log Self-Test thực tế để `testing-team` tiến hành kiểm thử độc lập và nghiệm thu.
