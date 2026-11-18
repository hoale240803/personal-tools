# HỒ SƠ KỸ NĂNG & CÔNG CỤ TÁC CHIẾN (`SKILL.md`) — `ba-team`

---
name: ba-team-skills
description: Bộ công cụ phân tích yêu cầu, thiết kế Data Contract, lập Ma trận 5 trạng thái UX và phản biện độc lập của BA Agent.
---

## 1. TỔNG QUAN VAI TRÒ & SƠ ĐỒ GIAO TIẾP LIÊN ĐỘI (`INTER-AGENT PROTOCOL`)

`ba-team` là **Trạm Khởi Nguồn Kỹ Thuật** của toàn bộ dây chuyền sản xuất. Công cụ trong `SKILL.md` này giúp `ba-team` biến các yêu cầu thô thành các hợp đồng kỹ thuật (`Contracts`) có thể thực thi và kiểm thử tự động.

```mermaid
flowchart LR
    Human["Chủ dự án (Product Owner)\nhoặc Feedback lỗi từ Production"] -->|"Input 1: Yêu cầu thô /requirement.md\nInput 2: Quyết định chọn Option A/B/C"| BA["🤝 ba-team\n(Intake + BA + Challenger)"]
    DevFeedback["💻 dev-team / 🧪 testing-team"] -->|"Input 3: Phát hiện xung đột nghiệp vụ\nhoặc thiếu Edge Case khi đang code/test"| BA
    
    BA -->|"Output A: Data Contract + Constants + Atomic Tasks\n(Để viết TDD Unit Test & Code)"| Dev["💻 dev-team\n(Front-end & Back-end)"]
    BA -->|"Output B: BDD 3-Tier Scenarios + 5-State UX Matrix\n(Để chuẩn bị Test Suite độc lập)"| Test["🧪 testing-team\n(Tester & QA Reviewer)"]
    BA -->|"Output C: settings.json Schema + Risk Tags\n(Để dựng lệnh 'verify' & Security Scan)"| Ops["🏰 devops-team\n(CI/CD & Security)"]
```

---

## 2. DANH MỤC CÔNG CỤ CHUYÊN DỤNG CỦA `ba-team` (`TOOLS & CAPABILITIES`)

| Tên Công cụ / Skill | Cách thức hoạt động (giúp làm việc hiệu quả hơn) | Khi nào sử dụng? |
| :--- | :--- | :--- |
| **`1. Codebase Reality Scanner`** (`read_file`, `grep_search`, `list_dir`) | Quét nhanh cấu trúc thư mục, `package.json`, `settings.json` và các file `*Service` đang có sẵn trong `idea/<project>` trước khi viết Spec. | Luôn chạy ở **2 phút đầu tiên** để đảm bảo Spec viết ra khớp 100% với code cũ và tận dụng tối đa các hàm có sẵn (DRY). |
| **`2. Fact-vs-Assumption Extractor`** | Phân tách từng câu trong `requirement.md` thành 3 giỏ: `Stated Fact` (Sự thật khách nói), `Explicit Assumption` (Giả định kỹ thuật an toàn), và `Blocking Unknown` (Cần hỏi kèm Option A/B/C). | Dùng ngay khi tiếp nhận yêu cầu mới để chống bệnh "AI tự suy diễn rồi tưởng là yêu cầu của khách". |
| **`3. Contract & Zero-Magic Schema Builder`** | Thiết kế sẵn `TypeScript Interfaces / JSON Schema`, cấu trúc `settings.json` và bảng hằng số `CONSTANTS` / `ENUMS` trước khi mô tả luồng. | Dùng để khóa chặt tên hàm, tên biến và kiểu dữ liệu giúp `dev-team` và `testing-team` không bao giờ lệch pha nhau. |
| **`4. 5-State UX Matrix Generator`** | Tự động lập bảng 5 trạng thái bắt buộc (`Ideal`, `Loading`, `Empty`, `Error`, `Overflow`) cho mọi màn hình, popup hoặc extension overlay. | Dùng cho mọi dự án có giao diện (`front-end.md`) để Dev không bao giờ quên làm màn hình báo lỗi hay khóa nút khi đang tải. |
| **`5. Adversarial Challenger Engine`** | Chạy bộ câu hỏi tấn công ngược vào bản Spec vừa viết: *Bấm đúp 2 lần? Mất mạng giữa chừng? Dữ liệu bằng 0 hoặc âm? Kẻ gian chèn mã độc XSS/DOM Spoofing? Từ ngữ nào còn chung chung?* | Chạy ở bước cuối trước khi phát hành Spec để chặn đứng 90% bug logic ngay trên mặt giấy. |

---

## 3. ĐẶC TẢ CHI TIẾT INPUT — CÁCH XỬ LÝ — OUTPUT — BÀN GIAO (`I/O & HANDOFF MATRIX`)

### 📥 A. `ba-team` NHẬN / CHỜ NHẬN INPUT TỪ AI? ĐỂ LÀM VIỆC GÌ TIẾP THEO?

| Nguồn gửi Input đến `ba-team` | Định dạng Input nhận vào | Khi nào nhận / chờ nhận? | `ba-team` dùng Input đó để làm việc gì tiếp theo? |
| :--- | :--- | :--- | :--- |
| **1. Chủ dự án (`product_owner`)** | File `idea/<project>/requirement.md`, tin nhắn yêu cầu mới, hoặc câu trả lời chọn phương án (`"Q1: A, Q2: B"`). | - Khi khởi động dự án mới.<br>- Hoặc khi `ba-team` đang tạm để 1 nhánh ở trạng thái `WAITING_CLARIFICATION` và Chủ dự án phản hồi. | - Với yêu cầu mới: Chạy quy trình phân tích tạo file `specs/<index>-<project>-spec.md`.<br>- Với câu trả lời `Option A/B/C`: Chuyển giả định thành `Confirmed Fact`, mở khóa các task đang `WAITING` sang `READY` cho `dev-team`. |
| **2. Đội Điều Phối (`pm-team`)** | Thứ tự ưu tiên dự án từ [`00A-MASTER-PRIORITY-ROADMAP.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/specs/00A-MASTER-PRIORITY-ROADMAP.md) (`Time -> Effort -> Cost`). | Khi bắt đầu ca làm việc hoặc khi các dự án nhỏ đã xong và đến lúc rảnh (`IDLE`) cần làm mịn các dự án lớn (`18` $\rightarrow$ `22`). | Biết chính xác phải tập trung viết Spec cho dự án nào trước (ví dụ ưu tiên tuyệt đối nhóm `$0/tháng` và `0% AI` trước). |
| **3. Đội Lập trình (`dev-team`)** | Báo cáo `SPEC_CONFLICT` hoặc `TECHNICAL_BLOCKER` (kèm dòng code hoặc giới hạn API thực tế phát hiện khi đang code). | Khi `dev-team` phát hiện 2 quy tắc nghiệp vụ đá nhau hoặc một API bên thứ ba không trả về trường dữ liệu như dự kiến. | Cập nhật lại **Data Contract** và **Acceptance Criteria** trong vòng 2 phút để tháo gỡ nút thắt cho `dev-team` và thông báo đồng bộ sang `testing-team`. |
| **4. Đội Kiểm thử (`testing-team`)** | Báo cáo `UNCOVERED_EDGE_CASE` (Phát hiện một trường hợp biên thực tế chưa được quy định hành vi đúng/sai trong Spec). | Khi `testing-team` chạy kiểm thử bề mặt thật và gặp tình huống chưa rõ kết quả mong đợi. | Bổ sung quy tắc xử lý ca biên đó vào bảng `REQ-ID` và kịch bản `Given/When/Then` tầng 3. |

---

### 📤 B. `ba-team` XUẤT OUTPUT GÌ? CHUYỂN GIAO CHO AGENT NÀO? ĐỂ HỌ LÀM GÌ TIẾP THEO?

Mỗi khi `ba-team` hoàn tất một bản đặc tả tại `d:\Workspace\personal-tools\.ai\outsourcing-core\specs\<index>-<project>-spec.md`, các phần đầu ra sẽ được chuyển giao thẳng cho 3 team thực thi như sau:

| Output của `ba-team` | Chuyển giao cho Agent / Team nào? | Agent nhận sẽ dùng Output này để làm công việc gì tiếp theo? |
| :--- | :--- | :--- |
| **1. Khối `Front-end Contract`:**<br>- Ma trận 5 trạng thái UX (`Ideal, Loading, Empty, Error, Overflow`)<br>- Cấu trúc DOM/Component Props & Hằng số UI<br>- Các `TASK-xx` thuộc phần giao diện | 👉 **Chuyển cho `dev-team` (`front-end.md`)** | **Front-end Dev** dùng ngay để:<br>1. Viết bài test TDD cho 5 trạng thái giao diện (chứng minh test ĐỎ trước).<br>2. Viết code UI/Extension (chống XSS `innerHTML`, khóa nút chống double-click) cho đến khi test XANH.<br>3. Tự chạy **Self-Test** trên trình duyệt trước khi gửi sang `testing-team`. |
| **2. Khối `Back-end Contract`:**<br>- Schema `settings.json` & Bảng `CONSTANTS/ENUMS`<br>- Chữ ký hàm cặp `*Service` & `*ServiceHelper`<br>- Luật chống trùng lặp (`Dedup`), `Timeout`, `Hysteresis`<br>- Các `TASK-xx` thuộc phần xử lý ngầm/API | 👉 **Chuyển cho `dev-team` (`back-end.md`)** | **Back-end Dev** dùng ngay để:<br>1. Viết bài Unit Test TDD kiểm tra hàm `*ServiceHelper` và `*Service` (chứng minh test ĐỎ trước).<br>2. Viết code xử lý tuyến tính, đơn nhiệm (SRP) cho đến khi test XANH.<br>3. Tự chạy **Self-Test** dòng lệnh trước khi bàn giao sang `testing-team`. |
| **3. Khối `Test & QA Specification`:**<br>- Bảng truy vết `REQ-001..010`<br>- Kịch bản `Given / When / Then` 3 tầng (Happy Path $\rightarrow$ Negative $\rightarrow$ Boundary/Edge Cases)<br>- Hướng dẫn 5 bước `Launch -> Doctor -> Drive -> Evidence -> Cleanup` | 👉 **Chuyển cho `testing-team`** | **`testing-team`** dùng để:<br>1. **Không chờ Dev:** Chuẩn bị ngay bộ dữ liệu test (`fixtures`) và khung kiểm thử độc lập.<br>2. **Sau khi Dev đã TDD & Self-Test xong:** Nhận code từ Dev, chạy kiểm thử độc lập 3 tầng trên bề mặt thật và chụp Screenshot/Log/Trace làm bằng chứng nghiệm thu. |
| **4. Khối `Infra, Config & Security Tags`:**<br>- Nhãn rủi ro (`payment`, `auth`, `pii`, `external_api`)<br>- Mẫu `settings.example.json` (không chứa secret)<br>- Danh sách đường dẫn file cấu hình cần khóa bảo vệ | 👉 **Chuyển cho `devops-team`** | **`devops-team`** dùng để:<br>1. Thiết lập lệnh `verify` một chạm cho dự án.<br>2. Bật bộ quét tự động chặn lộ Secret trong `settings.json`, chặn thư viện CVE cao và khóa không cho Worker sửa trộm file config. |

---

## 4. MẪU KIỂM TRA NHANH (`DEFINITION OF DONE`) TRƯỚC KHI `ba-team` BÀN GIAO

Một đầu ra của `ba-team` chỉ được phép chuyển giao cho `dev-team`, `testing-team` và `devops-team` khi tích đủ 6 ô sau:
- [x] Đã ưu tiên phương án **0% AI (hoặc ít AI nhất)** và chi phí **$0/tháng**?
- [x] Đã có đầy đủ Schema `settings.json` và bảng `CONSTANTS` (không còn con số/chuỗi magic nào)?
- [x] Đã tách rõ tên file `*Service` và `*ServiceHelper` kèm chữ ký hàm (Input/Output types)?
- [x] Đã có đủ **Ma trận 5 trạng thái UX** cho phần giao diện?
- [x] Đã có đủ kịch bản `Given / When / Then` cho cả **3 tầng** (Happy Path, Negative, Boundary/Edge Cases)?
- [x] Đã chia thành các `TASK-xx` nhỏ (1 file/task) để Dev có thể áp dụng **TDD + Self-Test** trong vài phút?
