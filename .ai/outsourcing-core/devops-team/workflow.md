# QUY TRÌNH LÀM VIỆC CHI TIẾT (`workflow.md`) — `devops-team` (MINIMAL INFRA, CI/CD & SECURITY AUTOMATION)

> **Vai trò:** Đội Hạ tầng Tối thiểu, Tự động hóa Kiểm chứng (`Single Verify Command`) và Bảo mật Tuyến đầu (`Tier-0 Security Scanner`).  
> **Triết lý vận hành:** Đáp ứng hiệu năng tối đa trên cơ sở hạ tầng tối thiểu (ưu tiên **$0/tháng**). Tự động hóa 90% các bước kiểm tra cú pháp, bảo mật và đóng gói bằng script tất định để `dev-team` và `testing-team` dùng ngay mà không mất thời gian chờ đợi.

---

## GIAI ĐOẠN 1: TRƯỚC KHI NHẬN TASK (`PRE-TASK`) — Khảo Sát Hạ Tầng, Khóa Config & Chuẩn Bị Sân Bãi

Ngay khi một dự án trong [`00A-MASTER-PRIORITY-ROADMAP.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/specs/00A-MASTER-PRIORITY-ROADMAP.md) được kích hoạt, `devops-team` thực hiện 4 bước chuẩn bị (chạy song song từ thời điểm $T = 0$):

1. **Khảo sát Loại Hình Sản Phẩm & Ngân Sách Hạ Tầng (`Infra Footprint Check`):**
   - Kiểm tra dự án thuộc loại nào để chọn phương án triển khai tốn **$0/tháng** (hoặc tối thiểu nhất):
     - `1. Extension`: Đóng gói Manifest V3 cục bộ (`.zip`), không tốn phí server.
     - `2. Small Tool / Bot`: Chạy bằng Node.js/Python local, Google Apps Script miễn phí, hoặc GitHub Actions Cron miễn phí.
     - `3. Web`: Chạy trên GitHub Pages, Cloudflare Pages hoặc Vercel Hobby Free.
     - `4. App`: Dùng SQLite/JSON cục bộ trước khi đề xuất bất kỳ dịch vụ trả phí nào.
2. **Thiết lập Danh Sách File Bảo Vệ (`Protected Paths & WIP Guard`):**
   - Ghi nhận các file cấm Worker tự ý chỉnh sửa (như `tsconfig.json`, `eslint.config.*`, `.env` thật, và các file WIP đang được bảo vệ) để đưa vào script kiểm tra `git status` / `git diff`.
3. **Chuẩn bị Mẫu Cấu Hình An Toàn (`settings.example.json`):**
   - Kiểm tra dự án đã có file mẫu `settings.example.json` (chứa cấu trúc rỗng, không chứa mật khẩu/API key thật) và `.gitignore` đã chặn commit file `settings.json` / `.env` chứa secret thật hay chưa.
4. **Dựng Lệnh Kiểm Chứng Một Chạm (`Single Verify Entrypoint`):**
   - Chuẩn bị sẵn lệnh `verify` chuẩn cho dự án để `dev-team` dùng khi chạy **Self-Test** và `testing-team` dùng khi nghiệm thu.

---

## GIAI ĐOẠN 2: TRONG KHI THỰC HIỆN TASK (`IN-TASK`) — Quét Bảo Mật, Kiểm Soát Hiệu Năng & Đóng Gói

Trong suốt quá trình `dev-team` và `testing-team` làm việc, cũng như khi nhận bàn giao gói sản phẩm đã `PASS` từ `testing-team`, `devops-team` thực hiện 5 bước kỹ thuật:

```mermaid
flowchart TD
    D1["Bước 1: Chạy Chốt Chặn Tự Động 'verify'\n(Format + Lint + Typecheck + Protected Config Check)"] --> D2["Bước 2: Quét Bảo Mật Tuyến Đầu (Tier-0 Security Scan)\n(Chặn lộ Secret, chặn CVE High/Critical, chặn innerHTML XSS)"]
    D2 --> D3["Bước 3: Kiểm Toán Hiệu Năng & Tài Nguyên Tối Thiểu\n(RAM/Tab Cleanup, Gzip Payload, Timeout 15s, Circuit Breaker 429)"]
    D3 --> D4["Bước 4: Đóng Gói Bản Build & Thiết Lập Kịch Bản Rollback < 60s\n(Tạo bản snapshot khôi phục tức thì nếu có sự cố)"]
    D4 --> D5["Bước 5: Triển Khai Staging / Dry-Run & Trình Cổng Duyệt Production"]
```

### Bước 1: Thực Thi Lệnh `verify` Toàn Diện & Chống Sửa Trộm Config
- Chạy script kiểm tra tự động xác nhận:
  - Mã nguồn biên dịch/chạy kiểm tra cú pháp không lỗi (`exit code 0`).
  - Không có bất kỳ file cấu hình linter, compiler hay file WIP bảo vệ nào bị sửa trái phép trong `git diff`.
  - Không có các từ khóa gian lận kiểm tra (`@ts-ignore`, `eslint-disable`, `.only`, `.skip`).

### Bước 2: Quét Bảo Mật Tự Động (`Tier-0 Security & Supply-Chain Audit`)
- **Quét lộ thông tin nhạy cảm (`Secret Scanner`):** Quét toàn bộ các file sẽ commit để đảm bảo 0% API key, Telegram Bot Token, Gmail OAuth Secret hay mật khẩu nằm trong code hoặc trong file log/bằng chứng.
- **Quét lỗ hổng thư viện (`Dependency & CVE Audit`):** Nếu dự án có dùng thư viện ngoài (`package.json` / `requirements.txt`), kiểm tra không có package nào dính lỗ hổng bảo mật mức `High` hoặc `Critical`.
- **Quét mẫu code nguy hiểm (`SAST Check`):** Chặn `innerHTML`, `eval()`, `shell=True` khi gọi lệnh hệ thống, hoặc proxy mở cổng `0.0.0.0` không có token bảo vệ.

### Bước 3: Kiểm Toán "Hạ Tầng Tối Thiểu – Hiệu Năng Tối Đa" (`Performance & Resource Audit`)
- Kiểm tra đảm bảo ứng dụng vận hành nhẹ nhàng, không làm treo máy người dùng:
  - Các công cụ mở tab trình duyệt ngầm phải tự động đóng tab (`chrome.tabs.remove`) ngay sau khi lấy xong dữ liệu hoặc sau `15 giây` timeout.
  - Các công cụ tải dữ liệu lớn phải dùng nén `gzip` và giải phóng biến nhớ ngay sau khi trích xuất.
  - Các tiến trình chạy định kỳ (`24/7 interval` / `Cron`) phải có cầu dao tự ngắt (**Circuit Breaker**) khi gặp lỗi `429` (Rate limit) hoặc `503` để không spam request làm khóa IP.

### Bước 4: Đóng Gói Bản Build & Kiểm Chứng Kịch Bản `Rollback < 60 giây`
- Đóng gói sản phẩm sạch (file `.zip` cho Extension, bundle cho Web, hoặc cấu hình lịch chạy cho Bot).
- **Thiết lập và chạy thử lệnh `Rollback`:** Đảm bảo nếu bản mới phát sinh bất kỳ lỗi gì khi chạy thật, chỉ cần chạy **1 lệnh duy nhất** là khôi phục toàn bộ code và cấu hình về phiên bản ổn định liền trước trong vòng **dưới 60 giây**.

### Bước 5: Chạy Thử Nghiệm (`Staging / Dry-Run`) & Dừng Ở Cổng Phê Duyệt Con Người
- Chạy kiểm tra sức khỏe (`Healthcheck / Doctor`) trên môi trường Staging hoặc chế độ `Dry-Run` (không gửi tin nhắn rác thật cho khách hàng, không trừ tiền thật).
- Chuẩn bị tờ trình phát hành ngắn gọn kèm bằng chứng gửi lên Chủ dự án (`product_owner`). **Tuyệt đối dừng lại chờ Chủ dự án bấm duyệt trước khi đẩy lên Production thật!**

---

## GIAI ĐOẠN 3: SAU KHI HOÀN THÀNH TASK (`POST-TASK`) — Phát Hành, Giám Sát & Tự Động Hóa Bài Học

Sau khi hoàn tất đóng gói (và được Chủ dự án duyệt nếu là Production deploy), `devops-team` thực hiện 4 bước khóa sổ:

1. **Thực thi Phát hành & Ghi Nhận Phiên Bản (`Release & Audit Log`):**
   - Ghi lại dấu thời gian, mã commit/nhánh, kết quả quét bảo mật và lệnh Rollback tương ứng vào nhật ký vận hành.
2. **Chuyển Hóa Bài Học Thành Luật Tự Động (`Encode Lessons in Structure`):**
   - Nếu trong quá trình làm task vừa rồi, `dev-team` từng vấp phải một lỗi lặp lại tới lần thứ 2 (ví dụ: quên đóng tab ẩn hoặc dùng nhầm `innerHTML`), `devops-team` viết thêm 1 dòng kiểm tra tự động vào script `verify` để từ dự án sau máy tự bắt lỗi đó trong 1 giây!
3. **Bàn giao Trạng Thái Vận Hành Cho `pm-team` & Chủ Dự Án:**
   - Cung cấp trạng thái sức khỏe hệ thống (`Uptime`, `RAM/CPU footprint`, `Monthly Cost = $0.00`).
4. **Giải Phóng Slot (`IDLE Hibernation`):**
   - Đưa phiên Agent về trạng thái ngủ đông `IDLE` (tốn $0 token), chỉ để các script/cron tất định nhẹ nhàng canh gác hệ thống.
