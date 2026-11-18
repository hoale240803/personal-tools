# HỒ SƠ KỸ NĂNG & CÔNG CỤ TÁC CHIẾN (`SKILL.md`) — `dev-team`

---
name: dev-team-skills
description: Bộ công cụ lập trình TDD (Red-Green-Refactor), tách cặp Service/Helper, thực thi Self-Test và bàn giao kết quả của Đội Kỹ sư Lập trình Senior (Front-end & Back-end).
---

## 1. TỔNG QUAN VAI TRÒ & SƠ ĐỒ GIAO TIẾP LIÊN ĐỘI (`INTER-AGENT PROTOCOL`)

`dev-team` (gồm nhánh **[`front-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/front-end.md)** và **[`back-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/back-end.md)**) nhận Hợp đồng Kỹ thuật từ `ba-team`, sử dụng bộ công cụ trong `SKILL.md` này để lập trình theo phong cách **TDD + Self-Test**, rồi mới chuyển giao sản phẩm sạch sang cho `testing-team` kiểm định độc lập.

```mermaid
flowchart LR
    BA["🤝 ba-team / 📋 pm-team"] -->|"Input 1: Data Contract + Constants +\n5-State UX + Atomic TASK-xx"| Dev["💻 dev-team\n(Front-end & Back-end)\n[TDD -> Self-Test]"]
    OpsIn["🏰 devops-team"] -->|"Input 2: Git Worktree cô lập +\nLệnh 'verify' một chạm"| Dev
    TestFail["🧪 testing-team"] -->|"Input 3 (Nếu FAIL): Defect Report +\nLog lỗi + Bước tái hiện"| Dev
    
    Dev -->|"Output A (Sau khi TDD & Self-Test XANH):\nCode + TDD Unit Tests + Log Self-Test"| Test["🧪 testing-team\n(Chạy Test 3 tầng & Chụp Evidence)"]
    Dev -->|"Output B: Cập nhật settings.example.json\n& yêu cầu chạy CI/Security Scan"| OpsOut["🏰 devops-team"]
    Dev -->|"Output C (Nếu phát hiện xung đột Spec):\nBáo cáo SPEC_CONFLICT"| BA
```

---

## 2. DANH MỤC CÔNG CỤ CHUYÊN DỤNG CỦA `dev-team` (`TOOLS & CAPABILITIES`)

| Tên Công cụ / Skill | Cách thức hoạt động (giúp làm việc hiệu quả hơn) | Áp dụng cho nhánh nào? |
| :--- | :--- | :--- |
| **`1. Codebase & Shared-Service Reuse Finder`** (`grep_search`, `find_by_name`, `read_file`) | Tìm kiếm các hàm tiện ích đã có sẵn trong dự án hoặc trong **7 Shared Core Services** (`SettingsLoader`, `TelegramNotifier`, `GmailSync`, `DedupStore`...) trước khi viết code mới. | Cả **Front-end** & **Back-end** (Thực thi Luật số 7 - Strict DRY). |
| **`2. TDD Red-Green Harness`** (`run_command`: `vitest`, `node --test`, `pytest`) | Cho phép chạy riêng lẻ đúng 1 file unit test vừa viết trong `< 1 giây` để kiểm chứng tức thì nhịp **ĐỎ (`FAIL` trước khi code)** và nhịp **XANH (`PASS` sau khi code)**. | Cả **Front-end** & **Back-end** (Thực thi Điều 1 trong `CHARTER.md`). |
| **`3. Service & Helper Surgical Editor`** (`write_file`, `edit_file`) | Tạo và chỉnh sửa code chính xác trên từng file được giao (`*Service` và `*ServiceHelper`), giữ nguyên định dạng, docstring và bảng hằng số `CONSTANTS`. | Cả **Front-end** & **Back-end**. |
| **`4. Front-end 5-State & DOM Sanitizer Skill`** | Khuôn mẫu dựng giao diện đủ 5 trạng thái (`Ideal, Loading, Empty, Error, Overflow`), khóa nút chống double-click và dùng `createElement`/`textContent` thay cho `innerHTML`. | Chuyên biệt cho **[`front-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/front-end.md)**. |
| **`5. Back-end Resilience & Atomic I/O Skill`** | Khuôn mẫu xử lý `Timeout`, `finally` đóng tab/giải phóng RAM, `Hysteresis` chống nhiễu, `Circuit Breaker` khi gặp lỗi `429`, và ghi file nguyên tử (`.tmp` $\rightarrow$ `rename`). | Chuyên biệt cho **[`back-end.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/back-end.md)**. |
| **`6. Pre-Handoff Self-Test & Diff Inspector`** (`git diff`, `git status`, `verify` CLI) | Tự động chạy kiểm tra cú pháp, linter, bộ TDD test, chạy thử (Smoke run) và soi từng dòng `git diff` để đảm bảo không sót lỗi ngớ ngẩn trước khi bàn giao. | Bắt buộc ở bước cuối của mọi Developer. |

---

## 3. ĐẶC TẢ CHI TIẾT INPUT — CÁCH XỬ LÝ — OUTPUT — BÀN GIAO (`I/O & HANDOFF MATRIX`)

### 📥 A. `dev-team` NHẬN / CHỜ NHẬN INPUT TỪ AI? ĐỂ LÀM VIỆC GÌ TIẾP THEO?

| Nguồn gửi Input đến `dev-team` | Định dạng Input nhận vào | Khi nào nhận / chờ nhận? | `dev-team` dùng Input đó để làm việc gì tiếp theo? |
| :--- | :--- | :--- | :--- |
| **1. Đội Phân tích (`ba-team`) & Điều phối (`pm-team`)** | Mã `TASK-xx` trong file `specs/<index>-<project>-spec.md` kèm:<br>- Đường dẫn file mục tiêu<br>- Chữ ký hàm & Schema dữ liệu<br>- Bảng `CONSTANTS` & `settings.json`<br>- Ma trận 5 trạng thái UX & Kịch bản `Given/When/Then` | Khi bắt đầu một task mới ở trạng thái `READY`. | - **Front-end Dev** và **Back-end Dev** có thể nhận các task độc lập và **chạy song song cùng lúc** trên các file khác nhau.<br>- Dùng Contract này để viết ngay bài **Test TDD (Nhịp RED)** rồi viết code thực thi (**Nhịp GREEN & REFACTOR**). |
| **2. Đội Kiểm thử (`testing-team`)** | **Phiếu Báo Lỗi (`Defect / FAIL Report`)** gồm:<br>- Bước tái hiện lỗi chính xác<br>- Log lỗi / Ảnh chụp màn hình lỗi<br>- Kết quả mong đợi vs Kết quả thực tế | Khi một task sau khi bàn giao bị `testing-team` phát hiện lỗi ở tầng E2E / Edge Case / Bề mặt thật. | 1. Tái hiện lại đúng lỗi đó.<br>2. **Viết thêm 1 bài Regression Test TDD mới** tái hiện đúng lỗi đó (chứng minh test ĐỎ trước).<br>3. Sửa code tối thiểu cho đến khi test XANH.<br>4. Chạy lại **Self-Test** toàn bộ rồi gửi lại cho `testing-team`. |
| **3. Đội Hạ tầng (`devops-team`)** | Cảnh báo `VERIFY_FAILED` (Lỗi Linter, lộ Secret, thư viện dính CVE, hoặc đụng vào file config bị khóa). | Ngay khi chạy lệnh `verify` cục bộ hoặc trên CI. | Khắc phục ngay vi phạm bảo mật/cấu trúc (tuyệt đối không tắt linter để lách luật) trước khi được phép chuyển sang `testing-team`. |

---

### 📤 B. `dev-team` XUẤT OUTPUT GÌ? CHUYỂN GIAO CHO AGENT NÀO? ĐỂ HỌ LÀM GÌ TIẾP THEO?

**Quy tắc vàng:** `dev-team` **CHỈ ĐƯỢC PHÉP** xuất Output bàn giao sau khi đã hoàn tất **TDD (`Red -> Green -> Refactor`)** và tự chạy **Self-Test XANH 100%**.

| Output của `dev-team` | Chuyển giao cho Agent / Team nào? | Agent nhận sẽ dùng Output này để làm công việc gì tiếp theo? |
| :--- | :--- | :--- |
| **1. Gói Bàn Giao Đã Qua TDD & Self-Test (`Verified Dev Handoff Package`):**<br>- Code sạch trong `src/` (đã tách `*Service` & `*ServiceHelper`, đủ 5 trạng thái UX)<br>- Bộ file Unit/Component Test TDD trong `tests/`<br>- Bản chụp `git diff` sạch<br>- **Log chạy `Self-Test` thực tế (`exit code 0`)** | 👉 **Chuyển giao cho `testing-team`** | **`testing-team`** nhận gói này để:<br>1. Khởi tạo ngữ cảnh mới (`Fresh Context`), kiểm tra `git diff` xem Dev có tuân thủ đúng `CHARTER.md` không.<br>2. Chạy bộ kiểm thử độc lập 3 tầng (Happy Path $\rightarrow$ Negative $\rightarrow$ Rare Edge Cases) và lái ứng dụng trên **bề mặt thật** (Browser/API/CLI).<br>3. Thu thập bằng chứng sống (Screenshots, Traces, Logs) để ra phán quyết `PASS` hoặc `FAIL`. |
| **2. Khi Back-end Dev hoàn thành API / Background Service Contract:**<br>- File `*Service.js` đã pass TDD Self-Test | 👉 **Chuyển giao nội bộ cho `Front-end Dev` (hoặc khớp nối tự động)** | Nếu Front-end Dev đang dùng Mock Service tạm thời trong lúc code song song, Front-end Dev sẽ nối thẳng UI vào Service thật của Back-end Dev và chạy Integration Self-Test. |
| **3. Gói Cấu Hình & Phụ Thuộc (`Config & Build Artifacts`):**<br>- File `settings.example.json` cập nhật<br>- Kịch bản khởi chạy ứng dụng | 👉 **Chuyển giao cho `devops-team`** | **`devops-team`** dùng để:<br>1. Chạy quét bảo mật Tier-0 (Secret/CVE/SAST).<br>2. Đóng gói bản build (`.zip` cho Extension / bundle cho Web / Cron cho Bot) và kiểm tra kịch bản Rollback `< 60s`. |
| **4. Phiếu Báo Cáo Nghẽn Kỹ Thuật (`SPEC_CONFLICT` / `BLOCKED_REPORT`):**<br>- Mô tả điểm xung đột hoặc 2 giả thuyết đã thử nhưng thất bại | 👉 **Chuyển giao lại cho `ba-team` / `pm-team`** | **`ba-team` / `pm-team`** điều chỉnh lại Data Contract hoặc nâng task lên Model Tier 3 để giải quyết dứt điểm, đồng thời giải phóng slot cho Dev chuyển sang làm task `READY` khác. |

---

## 4. CHECKLIST BẮT BUỘC TRƯỚC KHI `dev-team` BẤM NÚT CHUYỂN GIAO SANG `testing-team`

Không một Developer nào được phép gọi `testing-team` nếu thiếu bất kỳ mục nào dưới đây:
- [x] **TDD Check:** Đã viết Unit/Component Test trước, đã thấy nó ĐỎ rồi mới viết code cho nó XANH?
- [x] **7 Coding Rules Check:** Đã đọc secret từ `settings.json`? Có đủ Docstring cho mọi hàm? Code tuyến tính? Đã tách `*Service` & `*ServiceHelper`? Không có Magic Number/String? Mỗi hàm chỉ làm 1 việc (SRP)? Đã tái sử dụng code cũ (DRY)?
- [x] **Front-end / Back-end Check:** Đã đủ 5 trạng thái UX (nếu là FE)? Đã chống XSS `innerHTML`, có `timeout` và dọn dẹp tài nguyên trong `finally` (nếu là BE)?
- [x] **Self-Test Evidence Check:** Đã tự chạy lệnh test + chạy thử thực tế và đính kèm log `PASS (exit code 0)` vào báo cáo bàn giao?
