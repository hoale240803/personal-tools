# QUY TRÌNH LÀM VIỆC CHI TIẾT (`workflow.md`) — `testing-team` (SENIOR TEST ENGINEER & QA REVIEWER)

> **Vai trò:** Đơn vị Kiểm thử Độc lập & Thanh tra Chất lượng Bề mặt thật (Hợp nhất `Test Engineer` và `QA Reviewer`).  
> **Nguyên tắc phối hợp mới:** Trong lúc `dev-team` đang thực hiện **TDD & Self-Test**, `testing-team` chuẩn bị sẵn bộ dữ liệu kiểm thử (`Fixtures`) và các kịch bản biên/phá hoại từ Spec của `ba-team`. Ngay khi `dev-team` bàn giao gói code đã qua `Self-Test`, `testing-team` vào cuộc với **Ngữ cảnh mới tinh (`Fresh Context`)**, kiểm tra độc lập 3 tầng và lái ứng dụng thật như người dùng thực sự để thu thập bằng chứng sống (`Log`, `Screenshot`, `Trace`).

---

## GIAI ĐOẠN 1: TRƯỚC KHI NHẬN TASK (`PRE-TASK`) — Khởi Tạo Độc Lập & Chuẩn Bị Bẫy Kiểm Thử

Trước khi nhận bàn giao code từ `dev-team` (hoặc ngay khi `ba-team` vừa chốt Spec), `testing-team` thực hiện 4 bước chuẩn bị:

1. **Khởi Tạo Ngữ Cảnh Độc Lập (`Fresh Context Initialization`):**
   - Bắt đầu phiên làm việc độc lập với `dev-team` (`independent_from: ["developer"]`). Không để lời giải thích chủ quan của Developer làm ảnh hưởng đến phán đoán kiểm thử.
2. **Đọc Hợp Đồng Nghiệp Vụ & Tiêu Chí Nghiệm Thu Từ `ba-team`:**
   - Đọc bảng `REQ-001..010`, cấu trúc `Data Contract`, **Ma trận 5 Trạng thái UX** và **Kịch bản BDD `Given / When / Then` 3 tầng** trong file `specs/<index>-<project>-spec.md`.
3. **Chuẩn Bị Dữ Liệu Kiểm Thử Tất Định (`Deterministic Test Fixtures`):**
   - Trong lúc chờ `dev-team` hoàn tất TDD & Self-Test, `testing-team` tạo sẵn bộ dữ liệu mẫu bao phủ cả 3 tầng:
     - *Dữ liệu Tầng 1 (Happy Path):* Dữ liệu người dùng thực tế hay nhập nhất.
     - *Dữ liệu Tầng 2 (Negative / Error):* Dữ liệu thiếu trường, sai kiểu, ngoại tệ bị cấm (`USD`/`USDT`), gói tin lỗi `429`/`500`, timeout `> 15s`.
     - *Dữ liệu Tầng 3 (Rare Edge / Adversarial):* Giá trị `0`, `-1`, `MAX_SAFE_INTEGER`, chuỗi rỗng `""`, chuỗi Unicode/Emoji, payload XSS `<img src=x onerror=alert(1)>`, văn bản giả mạo trong khung chat P2P, và kịch bản bắn 2 request đồng thời cách nhau `10ms`.
4. **Kiểm Tra Sẵn Sàng Công Cụ Chụp Bằng Chứng (`Evidence Harness Check`):**
   - Đảm bảo thư mục lưu bằng chứng `.aise/evidences/<task_id>/` và các công cụ chạy trình duyệt/CLI (Playwright, Test Runner, Screenshotter) đã sẵn sàng.

---

## GIAI ĐOẠN 2: TRONG KHI THỰC HIỆN TASK (`IN-TASK`) — Soi Diff, Chạy Tháp Test 3 Tầng & Lái Bề Mặt Thật

Khi nhận được gói bàn giao (đã pass TDD & Self-Test) từ `dev-team`, `testing-team` thực thi **Quy trình 6 Bước Kiểm Định Khắt Khe**:

```mermaid
flowchart TD
    T1["Bước 1: Kiểm tra Cổng Vào & Soi 'git diff'\n(Dev đã kèm log Self-Test chưa? Có sửa trộm config/linter không?)"] --> T2["Bước 2: Chạy Độc Lập Unit/TDD Tests của Dev\n+ Bổ sung Integration/Edge-Case Tests độc lập"]
    T2 --> T3["Bước 3 [Tầng 1]: Test Luồng Người Dùng Phổ Biến Nhất\n(P0 High-Frequency Happy Paths)"]
    T3 --> T4["Bước 4 [Tầng 2]: Test Luồng Lỗi, Mất Mạng, Timeout & 5 Trạng Thái UX\n(Ideal, Loading, Empty, Error, Overflow)"]
    T4 --> T5["Bước 5 [Tầng 3]: Test Các Ca Biên Hiếm Gặp, Tương Tranh & Bảo Mật\n(0, -1, Double-Click, XSS, DOM Spoofing)"]
    T5 --> T6["Bước 6: Lái Bề Mặt Thật (Launch -> Doctor -> Drive -> Evidence -> Cleanup)\nThu thập Log + Exit Code + Screenshots + Traces"]
```

### Bước 1: Kiểm Tra Cổng Vào & Thanh Tra `git diff` (`Diff & Rule Audit`)
- **Kiểm tra điều kiện nhận bài:** Nếu `dev-team` gửi code sang mà **chưa có bài test TDD** hoặc **chưa có log `Self-Test PASS`** $\rightarrow$ **Từ chối ngay lập tức (`REJECT`)**, trả về bắt `dev-team` tự làm xong Self-Test trước!
- **Soi từng dòng `git diff`:**
  - Có dùng `@ts-ignore`, `eslint-disable`, `as any`, `innerHTML` hay `.skip`/`.only` không?
  - Có còn sót Magic Numbers/Strings hay hàm thiếu Docstring không?
  - Có sửa nhầm vào các file cấu hình bị khóa hoặc file WIP được bảo vệ không?

### Bước 2: Chạy Lại Độc Lập Bộ Test Của Dev & Bổ Sung Test Độc Lập
- Tự tay chạy lại lệnh test trên máy kiểm thử (không tin vào log do Dev gửi).
- Viết thêm các bài kiểm thử độc lập (Integration / E2E / Boundary tests) mà Developer có thể chưa nghĩ tới.
- **Quy tắc bất khả xâm phạm:** `testing-team` chỉ được ghi vào thư mục `tests/` và `.aise/evidences/`, **tuyệt đối cấm sửa bất kỳ dòng code nào trong `src/` (`product_code_write: false`)**.

### Bước 3: Thực Thi Tầng 1 — Các Trường Hợp Người Dùng Hay Xài Trước (`Priority 1: Common User Flows`)
- Kiểm chứng các luồng chính mà người dùng sử dụng hàng ngày (ví dụ: quét mã QR ngân hàng hợp lệ, cào danh sách 3 URL sản phẩm chuẩn, nhận thông báo khi tín hiệu BTC đổi hướng thật sự).
- Đối chiếu kết quả thực tế với từng mã `REQ-xxx` trong Spec của `ba-team`.

### Bước 4: Thực Thi Tầng 2 — Luồng Ngoại Lệ & Ma Trận 5 Trạng Thái UX (`Priority 2: Negative & 5-State UI`)
- Lần lượt ép ứng dụng rơi vào cả **5 trạng thái giao diện**:
  1. `Ideal`: Hiển thị chuẩn.
  2. `Loading`: Đang tải có khóa nút bấm (`disabled`) không?
  3. `Empty`: Danh sách rỗng có hiển thị hướng dẫn đẹp mắt không hay bị crash?
  4. `Error`: Ngắt mạng / trả về lỗi `429` hoặc `500` xem thông báo lỗi có rõ ràng và giữ nguyên dữ liệu người dùng đã nhập không?
  5. `Overflow`: Truyền chuỗi cực dài / danh sách lớn xem giao diện có bị vỡ khung không?

### Bước 5: Thực Thi Tầng 3 — Các Ca Biên Hiếm Gặp & Tấn Công Giả Lập (`Priority 3: Rare Edge & Adversarial Cases`)
- Thử nghiệm các kịch bản hiểm hóc nhất:
  - Bấm đúp nút bấm hoặc phím tắt `Ctrl+Shift+Q` 5 lần liên tiếp trong `50ms`.
  - Truyền số `0`, số âm `-1`, đơn vị tiền tệ ngoại tệ (`$100 USD`, `USDT`), tên ngân hàng dễ nhầm (`cimb` vs `mb`).
  - Giả lập kẻ gian nhắn số tài khoản ngân hàng vào khung chat P2P xem Extension có bị lừa quét nhầm không.
  - Đối với task sửa lỗi (`Bug Fix`): Kiểm tra chắc chắn bài Regression Test **ĐỎ** khi chưa có đoạn code fix và **XANH** khi có đoạn code fix.

### Bước 6: Lái Bề Mặt Thật 5 Nhịp & Chụp Bằng Chứng Sống (`Real-Surface Evidence Loop`)
Thực hiện đúng 5 nhịp như một người dùng thực sự:
1. **`Launch`:** Khởi chạy ứng dụng/extension/script thật.
2. **`Doctor`:** Kiểm tra ứng dụng lên khỏe mạnh, Console 0 lỗi đỏ, không rò rỉ RAM/tab ẩn.
3. **`Drive`:** Dùng trình duyệt tự động (Playwright) hoặc CLI thao tác thật lên các nút bấm/đầu vào.
4. **`Evidence`:** Chụp và lưu toàn bộ bằng chứng vào `.aise/evidences/<task_id>/`:
   - Câu lệnh chính xác đã chạy + `exit code`.
   - File log terminal đầy đủ.
   - **Hình ảnh (`Screenshots` Before/After)**, DOM snapshot hoặc Network trace.
5. **`Cleanup`:** Đóng tab, xóa dữ liệu rác tạo ra trong lúc test, giữ nguyên thư mục bằng chứng.

---

## GIAI ĐOẠN 3: SAU KHI HOÀN THÀNH TASK (`POST-TASK`) — Ra Phán Quyết & Chuyển Giao

Dựa trên bằng chứng thu thập được ở Giai đoạn 2, `testing-team` đưa ra 1 trong 3 phán quyết rõ ràng:

1. **Trường hợp 1 — `PASS` (Đạt 100% Tiêu chí & Đủ Bằng chứng):**
   - Xuất báo cáo **`QA Verification Report (PASS)`** đính kèm đường dẫn tới toàn bộ Log, Hình ảnh (`Screenshots`), và Kết quả Test 3 tầng.
   - **Chuyển giao cho `devops-team` & `pm-team`:** Để đóng gói bản build, kiểm tra an toàn phát hành và báo cáo hoàn thành (`DONE`) lên Chủ dự án.
2. **Trường hợp 2 — `FAIL` (Phát hiện bất kỳ lỗi nào hoặc thiếu trạng thái UX):**
   - Xuất **`Defect Report (FAIL)`** ghi rõ: *(a) Mã REQ bị vi phạm, (b) Các bước tái hiện lỗi 1-2-3, (c) Log lỗi và Ảnh chụp màn hình chỗ bị lỗi*.
   - **Chuyển trả ngay lập tức về cho `dev-team`:** Để `dev-team` viết thêm bài test TDD tái hiện lỗi đó, sửa code và chạy lại Self-Test.
   - Trong lúc `dev-team` sửa lỗi ở task này, `testing-team` lập tức chuyển sang kiểm thử task `REVIEW` tiếp theo (không ngồi chờ!).
3. **Trường hợp 3 — `BLOCKED` / Có Hạng Mục Chưa Kiểm Chứng Được (`Unverified Disclosure`):**
   - Nếu có hạng mục cần thiết bị phần cứng thật (như máy cà thẻ PAX A920 vật lý tại tiệm) mà môi trường hiện tại chỉ có Mock, `testing-team` bắt buộc liệt kê rõ vào mục **`Known Limitations & Unverified Items`** trong báo cáo để Chủ dự án nắm rõ trước khi duyệt.
