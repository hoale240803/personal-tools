# HỒ SƠ KỸ NĂNG & CÔNG CỤ TÁC CHIẾN (`SKILL.md`) — `devops-team`

---
name: devops-team-skills
description: Bộ công cụ tự động hóa lệnh kiểm chứng duy nhất (Single Verify Command), quét bảo mật tuyến đầu (Secret/CVE/SAST), kiểm soát hiệu năng trên hạ tầng tối thiểu ($0 Free-Tier) và quản trị Rollback < 60s của Đội DevOps & Security.
---

## 1. TỔNG QUAN VAI TRÒ & SƠ ĐỒ GIAO TIẾP LIÊN ĐỘI (`INTER-AGENT PROTOCOL`)

`devops-team` là **Lá Chắn Bảo Mật & Hệ Thống Đường Ray Tự Động Hóa** của toàn công ty AISE. Đội cung cấp công cụ kiểm tra tức thì cho `dev-team` và `testing-team`, đồng thời là chốt chặn cuối cùng về **An toàn Bảo mật, Tối ưu Hạ tầng ($0 Cost) và Khả năng Hoàn nguyên (`Rollback`)** trước khi trình lên Chủ dự án.

```mermaid
flowchart LR
    BA["🤝 ba-team"] -->|"Input 1 (Tại T=0): settings.json Schema\n+ Risk Tags (payment/auth/pii)"| Ops["🏰 devops-team\n(CI/CD, Security & Minimal Infra)"]
    Dev["💻 dev-team"] -->|"Input 2: Gọi lệnh 'verify' khi Self-Test\n+ Cập nhật settings.example.json"| Ops
    Test["🧪 testing-team"] -->|"Input 3 (Sau khi QA PASS):\nGói Code + Evidence Package"| Ops
    
    Ops -->|"Output A (Tại T=0): Git Worktree sạch\n+ Lệnh 'verify' một chạm"| Dev & Test
    Ops -->|"Output B (Nếu phát hiện Secret/CVE/Tamper):\nCảnh báo đỏ VERIFY_SECURITY_BLOCK"| Dev
    Ops -->|"Output C (Khi mọi thứ XANH 100%):\nBản Build sạch + Rollback Runbook < 60s"| Human["👑 Chủ dự án (Product Owner)\n& 📋 pm-team (Duyệt Release)"]
```

---

## 2. DANH MỤC CÔNG CỤ CHUYÊN DỤNG CỦA `devops-team` (`TOOLS & CAPABILITIES`)

| Tên Công cụ / Skill | Cách thức hoạt động (giúp làm việc hiệu quả hơn) | Chi phí & Tốc độ |
| :--- | :--- | :--- |
| **`1. Single Verify CLI Harness`** (`run_command`) | Đóng gói chuỗi kiểm tra `Format + Lint + Typecheck/Syntax + Protected Config Guard + Unit Tests` vào **1 lệnh chạy duy nhất** để mọi Agent không bao giờ phải đoán lệnh. | **$0 Token** (Chạy bằng script tất định trong `1–5 giây`). |
| **`2. Tier-0 Secret & SAST Scanner`** (`grep_search`, regex script) | Quét tự động toàn bộ diff để chặn đứng việc lộ API key, Token, mật khẩu trong code/log; chặn các hàm nguy hiểm (`innerHTML`, `eval`, `shell=True`, proxy mở `0.0.0.0`). | **$0 Token** (Chính xác 100%, chạy trong `< 2 giây`). |
| **`3. Dependency & CVE Gatekeeper`** (`npm audit`, `pip-audit`, manifest check) | Kiểm tra `package.json` / `requirements.txt` để chặn các thư viện có lỗ hổng bảo mật mức `High` / `Critical` hoặc các package lạ chưa được duyệt. | **$0 Token**. |
| **`4. Minimal-Infra & Resource Profiler`** | Kiểm tra việc giải phóng RAM/tab ẩn (`finally { chrome.tabs.remove }`), giới hạn dung lượng payload (`gzip`), timeout `15s` và cầu dao tự ngắt (`Circuit Breaker` khi gặp lỗi `429`). | Đảm bảo hạ tầng **$0/tháng** chịu được tải tối đa mà không treo máy. |
| **`5. Rollback & Release Packager`** (`git`, archive script) | Tạo bản đóng gói sạch (`.zip` cho Extension / bundle cho Web) kèm câu lệnh hoàn nguyên tức thì (`Rollback < 60s`) về trạng thái ổn định trước đó. | Phục hồi trong **dưới 60 giây** nếu có sự cố. |

---

## 3. ĐẶC TẢ CHI TIẾT INPUT — CÁCH XỬ LÝ — OUTPUT — BÀN GIAO (`I/O & HANDOFF MATRIX`)

### 📥 A. `devops-team` NHẬN / CHỜ NHẬN INPUT TỪ AI? ĐỂ LÀM VIỆC GÌ TIẾP THEO?

| Nguồn gửi Input đến `devops-team` | Định dạng Input nhận vào | Khi nào nhận / chờ nhận? | `devops-team` dùng Input đó để làm việc gì tiếp theo? |
| :--- | :--- | :--- | :--- |
| **1. Đội Phân tích (`ba-team`) & Điều phối (`pm-team`)** | Khối `Infra & Security Tags` trong file `specs/<index>-<project>-spec.md`:<br>- Loại sản phẩm (`1. Extension` .. `4. App`)<br>- Cấu trúc `settings.json`<br>- Danh sách file cấu hình/WIP cần khóa bảo vệ | **Nhận ngay từ đầu ($T = 0$)** khi dự án bắt đầu. | 1. Cấp phát nhánh / Git Worktree cô lập.<br>2. Khởi tạo `settings.example.json` và `.gitignore` chặn lộ secret.<br>3. Cấu hình sẵn lệnh `verify` một chạm để `dev-team` và `testing-team` sử dụng ngay. |
| **2. Đội Lập trình (`dev-team`)** | Yêu cầu kiểm tra nhanh trong bước **Self-Test** hoặc cập nhật trường cấu hình mới trong `settings.example.json`. | Trong lúc `dev-team` đang chạy bước 5 (`Self-Test`) trước khi bàn giao sang `testing-team`. | Chạy bộ quét `Tier-0 Security & Config Guard` trong 2 giây:<br>- Nếu sạch: Báo `PASS` để Dev chuyển bài sang `testing-team`.<br>- Nếu phát hiện lộ secret, dùng thư viện CVE cao, hoặc sửa trộm file config: Báo `BLOCK` ngay tại chỗ bắt Dev sửa. |
| **3. Đội Kiểm thử (`testing-team`)** | **Gói Nghiệm Thu Đạt Chuẩn (`QA PASS & Evidence Package`):**<br>- Xác nhận `PASS` 3 tầng test<br>- Đầy đủ Logs, Screenshots, Traces trong `.aise/evidences/<task_id>/` | Chờ nhận sau khi `testing-team` đã kiểm tra độc lập và đóng dấu `PASS`. | 1. Đóng gói bản phát hành sạch.<br>2. Kiểm tra lần cuối kịch bản `Rollback < 60s` và cấu hình lịch chạy định kỳ (Cron / GitHub Actions / Apps Script Trigger nếu có).<br>3. Đệ trình gói Release lên Chủ dự án phê duyệt. |
| **4. Chủ dự án (`product_owner`)** | Lệnh phê duyệt **`APPROVED_FOR_RELEASE`** (hoặc lệnh khẩn cấp **`ROLLBACK_NOW`**). | Tại cổng phê duyệt phát hành (`production_deployment` gate). | Chỉ khi nhận được lệnh duyệt của Chủ dự án mới kích hoạt chạy thật trên Production; hoặc thực thi hoàn nguyên trong `< 60 giây` nếu có lệnh Rollback. |

---

### 📤 B. `devops-team` XUẤT OUTPUT GÌ? CHUYỂN GIAO CHO AGENT NÀO? ĐỂ HỌ LÀM GÌ TIẾP THEO?

| Output của `devops-team` | Chuyển giao cho Agent / Team nào? | Agent nhận sẽ dùng Output này để làm công việc gì tiếp theo? |
| :--- | :--- | :--- |
| **1. Sân Bãi & Lệnh Kiểm Chứng Một Chạm (`Verify Harness & Sandbox`):**<br>- Nhánh / Worktree sạch<br>- Lệnh `verify` tích hợp đủ Format + Lint + Typecheck + Secret Scan + Test Runner | 👉 **Chuyển giao cho `dev-team` và `testing-team` ngay tại $T = 0$** | - **`dev-team`** dùng lệnh này để chạy **TDD & Self-Test** liên tục.<br>- **`testing-team`** dùng lệnh này để chạy kiểm chứng độc lập. |
| **2. Biên Bản Chặn Bảo Mật / Cấu Hình (`SECURITY_OR_CONFIG_VIOLATION`):**<br>- Chỉ rõ dòng code làm lộ secret, dùng `innerHTML`, dùng thư viện CVE cao, hoặc sửa file config bị cấm | 👉 **Chuyển trả ngay cho `dev-team`** | **`dev-team`** bắt buộc gỡ bỏ ngay đoạn code vi phạm và chạy lại **Self-Test** trước khi được phép gửi sang `testing-team`. |
| **3. Rule Kiểm Tra Mới Tự Động Hóa Từ Lỗi Cũ (`Updated Lint / Verify Rule`):**<br>- Bổ sung kiểm tra tự động vào script `verify` mỗi khi phát hiện lỗi lặp lại lần 2 | 👉 **Áp dụng tự động cho toàn bộ dự án tiếp theo (`dev-team` & `testing-team`)** | Giúp toàn bộ hệ thống ngày càng thông minh hơn mà không tốn thêm token đọc chữ trong prompt (*Encode Lessons in Structure*). |
| **4. Hồ Sơ Sẵn Sàng Phát Hành & Hoàn Nguyên (`Release & Rollback Package`):**<br>- Bản build sạch + Báo cáo Security Scan `0 High/Critical`<br>- Xác nhận chi phí hạ tầng `$0.00`<br>- Lệnh `Rollback < 60s` đã kiểm chứng | 👉 **Chuyển giao cho `pm-team` và Chủ dự án (`product_owner`)** | Chủ dự án nắm rõ độ an toàn 100% và chỉ cần bấm duyệt 1 nút để đưa sản phẩm vào sử dụng thực tế. |

---

## 4. CHECKLIST BẮT BUỘC CỦA `devops-team` TRƯỚC KHI TRÌNH DUYỆT RELEASE

- [x] Đã xác nhận `0` Secret / API Key / Token bị lộ trong mã nguồn, git history, log và ảnh chụp màn hình?
- [x] Đã xác nhận `0` thư viện dính lỗ hổng bảo mật `High` / `Critical` và `0` file cấu hình/WIP bảo vệ bị sửa trộm?
- [x] Đã xác nhận ứng dụng đáp ứng chuẩn **Hạ tầng tối thiểu ($0 Free-Tier) – Hiệu năng tối đa** (có đóng tab ẩn, có timeout 15s, có Circuit Breaker khi lỗi 429)?
- [x] Đã có kèm gói bằng chứng `PASS` của `testing-team` và đã thử nghiệm lệnh `Rollback < 60 giây` hoạt động tốt?
