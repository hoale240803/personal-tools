# HỒ SƠ KỸ NĂNG & CÔNG CỤ TÁC CHIẾN (`SKILL.md`) — `testing-team`

---
name: testing-team-skills
description: Bộ công cụ thiết kế kiểm thử 3 tầng (Happy Path -> Negative -> Rare Edge Cases), lái ứng dụng trên bề mặt thật (Browser/CLI/API) và thu thập bằng chứng sống (Logs, Screenshots, Traces) của Đội Kiểm thử & QA Độc lập.
---

## 1. TỔNG QUAN VAI TRÒ & SƠ ĐỒ GIAO TIẾP LIÊN ĐỘI (`INTER-AGENT PROTOCOL`)

`testing-team` là **Cơ Quan Tư Pháp & Kiểm Định Độc Lập** của công ty AISE. Đội nhận đặc tả từ `ba-team` để chuẩn bị bẫy kiểm thử từ sớm, và nhận gói code đã qua **TDD + Self-Test** từ `dev-team` để thẩm định độc lập trên bề mặt thật trước khi cho phép chuyển sang `devops-team`.

```mermaid
flowchart LR
    BA["🤝 ba-team"] -->|"Input 1 (Tại T=0): Kịch bản BDD 3 tầng\n+ Ma trận 5 trạng thái UX + Data Contract"| Test["🧪 testing-team\n(Senior Tester & QA Reviewer)\n[Fresh Context]"]
    Dev["💻 dev-team\n(Front-end & Back-end)"] -->|"Input 2 (Sau khi Dev đã TDD & Self-Test XANH):\nCode + TDD Unit Tests + Log Self-Test"| Test
    
    Test -->|"Output A (Nếu PASS 100%):\nGói Bằng Chứng (Logs + Screenshots + Traces)"| Ops["🏰 devops-team & 📋 pm-team\n(Đóng gói Release / Chốt DONE)"]
    Test -->|"Output B (Nếu FAIL):\nDefect Report + Ảnh/Log lỗi + Bước tái hiện"| Dev
    Test -->|"Output C (Nếu phát hiện ca biên mới):\nBáo cáo UNCOVERED_EDGE_CASE"| BA
```

---

## 2. DANH MỤC CÔNG CỤ CHUYÊN DỤNG CỦA `testing-team` (`TOOLS & CAPABILITIES`)

| Tên Công cụ / Skill | Cách thức hoạt động (giúp làm việc hiệu quả hơn) | Đầu ra chứng cứ tạo được |
| :--- | :--- | :--- |
| **`1. Git Diff & Anti-Tamper Inspector`** (`git diff`, `read_file`) | Soi trực tiếp các dòng code thay đổi của `dev-team` trong ngữ cảnh sạch (`Fresh Context`) để bắt các lỗi tắt linter (`@ts-ignore`), dùng `innerHTML`, để sót magic numbers, hoặc chưa chạy Self-Test. | Biên bản kiểm tra toàn vẹn mã nguồn & cấu hình (`Diff Audit Log`). |
| **`2. 3-Tier Test & Fixture Builder`** (`write_file`, `edit_file` trong `tests/`) | Xây dựng các bộ dữ liệu kiểm thử tất định (`Fixtures`) và kịch bản test tự động theo 3 lớp: *Tầng 1 (Luồng người dùng phổ biến)* $\rightarrow$ *Tầng 2 (Lỗi mạng/Validation/5-State UX)* $\rightarrow$ *Tầng 3 (Ca biên hiếm gặp: `0`, `-1`, bấm đúp, XSS, DOM Spoofing)*. | Các file test tự động và bộ dữ liệu mẫu cô lập trong thư mục `tests/`. |
| **`3. Independent Test Suite Runner`** (`run_command`: `vitest`, `pytest`, `node --test`) | Chạy độc lập toàn bộ Unit Test, Integration Test và Regression Test; đo độ phủ các nhánh nghiệp vụ quan trọng. | Log terminal nguyên văn + `exit code` + thống kê số test `PASS / FAIL`. |
| **`4. Real-Surface Browser & UI Driver`** (`browser` subagent / Playwright / `capture-evidence.mjs`) | Mở ứng dụng Web hoặc nạp Chrome Extension vào trình duyệt thật, tự động click, gõ phím tắt (`Ctrl+Shift+Q`), thử kéo thả và kiểm tra Console không có lỗi đỏ. | **Hình ảnh chụp màn hình thật (`Screenshots` Before/After)** cho cả 5 trạng thái giao diện + DOM Snapshot. |
| **`5. Evidence Archiver & Report Generator`** | Gom toàn bộ câu lệnh đã chạy, log, ảnh chụp màn hình, network trace vào `.aise/evidences/<task_id>/` và lập bảng đối chiếu từng mã `REQ-xxx` (`Verified` vs `Unverified`). | Gói bằng chứng nghiệm thu hoàn chỉnh (`QA Verification Package`). |

---

## 3. ĐẶC TẢ CHI TIẾT INPUT — CÁCH XỬ LÝ — OUTPUT — BÀN GIAO (`I/O & HANDOFF MATRIX`)

### 📥 A. `testing-team` NHẬN / CHỜ NHẬN INPUT TỪ AI? ĐỂ LÀM VIỆC GÌ TIẾP THEO?

| Nguồn gửi Input đến `testing-team` | Định dạng Input nhận vào | Khi nào nhận / chờ nhận? | `testing-team` dùng Input đó để làm việc gì tiếp theo? |
| :--- | :--- | :--- | :--- |
| **1. Đội Phân tích (`ba-team`)** | File `specs/<index>-<project>-spec.md` chứa:<br>- Bảng yêu cầu `REQ-001..010`<br>- Data Contract & Bảng `CONSTANTS`<br>- Ma trận 5 trạng thái UX<br>- Kịch bản `Given / When / Then` 3 tầng | **Nhận ngay từ đầu ($T = 0$)** cùng lúc với `dev-team` (không cần chờ Dev code xong). | Thiết kế ngay **Kế hoạch Kiểm thử 3 tầng**, tạo sẵn các file dữ liệu giả lập (`test fixtures`: trang HTML giả lập có khung chat lừa đảo P2P, gói JSON lỗi `429`, dữ liệu biên `0`/`-1`) để đón lõng code của Dev. |
| **2. Đội Lập trình (`dev-team`: Front-end & Back-end)** | **Gói Bàn Giao Đã Qua TDD & Self-Test (`Verified Dev Handoff Package`):**<br>- Đường dẫn file code trong `src/`<br>- File TDD Unit Test trong `tests/`<br>- **Log chứng minh Dev đã chạy `Self-Test PASS`**<br>- Hướng dẫn cách chạy/selector kiểm thử | Chờ nhận sau khi `dev-team` đã hoàn tất chu trình `TDD (Red -> Green -> Refactor) + Self-Test`.<br>*(Nếu Dev chưa đính kèm log Self-Test, `testing-team` từ chối nhận ngay lập tức).* | 1. Mở phiên `Fresh Context` soi `git diff`.<br>2. Chạy lại TDD test của Dev + chạy bộ Test 3 tầng độc lập của `testing-team`.<br>3. Lái ứng dụng trên bề mặt thật (Browser/CLI), chụp ảnh màn hình từng trạng thái, ghi log và ra phán quyết `PASS` hoặc `FAIL`. |
| **3. Đội Hạ tầng (`devops-team`)** | Môi trường chạy thử nghiệm (`Sandbox / Staging`) và kết quả chạy lệnh `verify` (Lint + Typecheck + Secret/CVE Scan). | Khi chạy kiểm thử tích hợp hoặc nghiệm thu trước khi phát hành. | Kết hợp kết quả quét bảo mật của `devops-team` vào báo cáo nghiệm thu tổng thể. |

---

### 📤 B. `testing-team` XUẤT OUTPUT GÌ? CHUYỂN GIAO CHO AGENT NÀO? ĐỂ HỌ LÀM GÌ TIẾP THEO?

| Output của `testing-team` | Chuyển giao cho Agent / Team nào? | Agent nhận sẽ dùng Output này để làm công việc gì tiếp theo? |
| :--- | :--- | :--- |
| **1. Khi kết quả là `PASS` — Gói Bằng Chứng Nghiệm Thu (`QA PASS & Evidence Package`):**<br>- Báo cáo đối chiếu 100% `REQ-ID` đạt chuẩn<br>- Log chạy lệnh test (`exit code 0`)<br>- **Bộ ảnh chụp màn hình thật (`Screenshots`)** của các trạng thái giao diện & ca biên<br>- Danh sách `Unverified Items` (nếu có giới hạn môi trường) | 👉 **Chuyển giao cho `devops-team` và `pm-team` (báo cáo lên Chủ dự án)** | - **`devops-team`** dùng làm căn cứ mở khóa bước đóng gói phát hành (`Release Packaging`) hoặc cấu hình lịch chạy 24/7.<br>- **`pm-team`** đánh dấu task là `[x] DONE` và đính kèm hình ảnh/log bằng chứng để Chủ dự án nhìn thấy kết quả như một người dùng thực sự. |
| **2. Khi kết quả là `FAIL` — Phiếu Báo Lỗi Có Bằng Chứng (`Reproducible Defect Report`):**<br>- Mã `REQ-ID` hoặc kịch bản tầng 1/2/3 bị gãy<br>- Các bước tái hiện lỗi chính xác 100%<br>- Log lỗi terminal + Ảnh chụp màn hình lúc xảy ra lỗi | 👉 **Chuyển trả trực tiếp về cho `dev-team` (`front-end` hoặc `back-end`)** | **`dev-team`** bắt buộc:<br>1. Viết bổ sung 1 bài Regression Test TDD làm đỏ đúng lỗi mà `testing-team` vừa bắt được.<br>2. Sửa code trong `src/` cho đến khi bài test đó xanh.<br>3. Tự chạy lại **Self-Test** rồi nộp lại cho `testing-team` kiểm tra vòng 2. |
| **3. Khi phát hiện Lỗ Hổng Nghiệp Vụ Mở (`UNCOVERED_EDGE_CASE`):**<br>- Mô tả tình huống thực tế người dùng có thể gặp nhưng chưa được quy định trong Spec | 👉 **Chuyển giao cho `ba-team`** | **`ba-team`** cập nhật bổ sung quy tắc xử lý vào Spec để khóa lỗ hổng nghiệp vụ đó. |

---

## 4. CHECKLIST BẮT BUỘC TRƯỚC KHI `testing-team` ĐÓNG DẤU `PASS`

- [x] Đã xác nhận `dev-team` thực sự viết test TDD và có log `Self-Test` trước khi bàn giao?
- [x] Đã soi `git diff` xác nhận 0 gian lận linter/config và `testing-team` tuyệt đối không sửa hộ code trong `src/`?
- [x] Đã test theo đúng thứ tự: **Tầng 1 (Luồng người dùng hay xài nhất)** $\rightarrow$ **Tầng 2 (Luồng lỗi & đủ 5 trạng thái UX)** $\rightarrow$ **Tầng 3 (Ca biên hiếm gặp: `0`, `-1`, bấm đúp, XSS, lừa đảo DOM)**?
- [x] Đã có đủ **Bằng chứng sống (Lệnh chạy, Exit code, Log, Hình ảnh Screenshot / Trace thực tế)** lưu trong thư mục bằng chứng?
