# QUY CHUẨN KỸ THUẬT CHUYÊN SÂU — FRONT-END DEVELOPER (`front-end.md`)

> **Phạm vi áp dụng:** Mọi công việc liên quan đến **Chrome Extension (`popup`, `content.js`, overlay)**, **Web App (`React`, `TypeScript`, `Vite`, `HTML/CSS`)**, **Desktop GUI (`Tkinter`)**, và **Đồ họa 3D (`Three.js` / `Canvas`)**.  
> **Luật thượng tôn:** Tuân thủ [`CHARTER.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/CHARTER.md) — **Bắt buộc viết TDD Test trước, code đủ 5 trạng thái UX, và tự chạy Self-Test không còn lỗi Console trước khi bàn giao sang `testing-team`**.

---

## 1. LUẬT BẮT BUỘC VỀ 5 TRẠNG THÁI GIAO DIỆN (`THE 5-STATE UI MANDATE`)

Không một màn hình, component hay popup nào được phép bàn giao nếu chỉ code mỗi trạng thái "lúc dữ liệu đẹp nhất". Front-end Dev bắt buộc triển khai đủ **5 trạng thái** theo Contract của `ba-team`:

| Trạng thái | Quy tắc code bắt buộc ở Front-end | Cách viết TDD & Self-Test |
| :--- | :--- | :--- |
| **1. `Ideal State`** *(Đủ dữ liệu)* | Hiển thị đúng định dạng tiền tệ, ngày giờ, đơn vị tính (`VND`, `USD`, `mm²`, `kg`). | Render với dữ liệu chuẩn $\rightarrow$ Kiểm tra đúng text và số lượng phần tử hiển thị. |
| **2. `Loading State`** *(Đang tải / xử lý)* | Hiển thị Spinner/Skeleton rõ ràng VÀ **bắt buộc `disabled = true` trên nút bấm** ngay khi click để chặn người dùng bấm đúp 2 lần liên tiếp (`Double-Submit Guard`). | Giả lập Promise đang chờ $\rightarrow$ Bấm nút 3 lần liên tiếp $\rightarrow$ Assert hàm gửi API chỉ được gọi đúng **1 lần**. |
| **3. `Empty State`** *(Chưa có dữ liệu)* | Khi mảng rỗng `[]`, không được để màn hình trắng trơn hay văng lỗi `undefined.map`. Phải hiện thông báo rõ ràng + nút hướng dẫn hành động đầu tiên. | Truyền mảng `[]` hoặc `null` $\rightarrow$ Assert hiện khung `Empty State` mà không crash. |
| **4. `Error State`** *(Lỗi mạng / API / Quyền)* | Hiển thị thông báo lỗi thân thiện (không in raw stack trace ra màn hình) kèm nút **`[Thử lại / Retry]`** và giữ nguyên dữ liệu người dùng vừa gõ trong form (không làm mất chữ họ đã nhập!). | Giả lập API lỗi `500`/`429`/mất mạng $\rightarrow$ Assert hiện thông báo lỗi + dữ liệu trong ô input vẫn còn nguyên. |
| **5. `Partial / Overflow State`** *(Dữ liệu tràn / cực lớn)* | Cắt chuỗi dài bằng `text-overflow: ellipsis`, phân trang (`PAGE_SIZE = 20`) hoặc giới hạn số node 3D (`LOD <= 500 nodes`) để giao diện không bị vỡ khung hay giật lag. | Truyền chuỗi dài 500 ký tự hoặc danh sách 100 phần tử $\rightarrow$ Assert layout không tràn và trang không đơ. |

---

## 2. LUẬT BẢO MẬT GIAO DIỆN & CHỐNG LỪA ĐẢO DOM (`DOM SECURITY & EXTENSION LAWS`)

Đặc biệt quan trọng đối với các dự án **Chrome Extension** (`01-bank-qr-extension`, `02-best-buy-supplies-tool`, `03-trading-tool`):

1. **Cấm tuyệt đối `innerHTML` với dữ liệu động (Chống DOM XSS):**
   - Nghiêm cấm viết `element.innerHTML = ...` khi hiển thị tên sản phẩm, số tài khoản, tên ngân hàng, hoặc dữ liệu quét từ trang web.
   - **Bắt buộc dùng:** `document.createElement()`, `element.textContent = ...`, và `element.setAttribute()` đã kiểm tra an toàn.
2. **Chống Giả mạo DOM (`DOM Spoofing Protection`):**
   - Khi Content Script quét thông tin trên trang web (như số tài khoản ngân hàng hoặc giá sản phẩm):
     - **Bắt buộc loại trừ** các vùng do người lạ nhập vào như khung chat P2P, phần bình luận, `iframe` quảng cáo, hoặc các phần tử đang bị ẩn (`display: none`, `visibility: hidden`, `opacity: 0`, kích thước `0x0`).
     - Phải tô viền nổi bật (`highlight`) trực tiếp lên phần tử gốc trên trang web nơi vừa lấy dữ liệu để người dùng đối chiếu bằng mắt.
3. **Cô lập Giao diện & Phím tắt (`UI Isolation & Idempotent Toggle`):**
   - Khi chèn popup/overlay vào trang web của bên thứ ba, phải dùng tiền tố class riêng biệt (ví dụ `.aise-qr-modal`) hoặc Shadow DOM để không làm hỏng CSS của trang gốc.
   - Bấm phím tắt (như `Ctrl+Shift+Q`) nhiều lần liên tiếp chỉ được **Bật / Tắt (Toggle)** đúng 1 popup duy nhất, tuyệt đối không tạo chồng 5–10 lớp popup đè lên nhau.

---

## 3. KIẾN TRÚC TÁCH FILE FRONT-END (`SERVICE / HELPER / UI SEPARATION`)

Tuân thủ **Rule 4 & Rule 6** trong [`CHARTER.md`](file:///d:/Workspace/personal-tools/.ai/outsourcing-core/dev-team/CHARTER.md):
- **Không nhồi nhét logic tính toán hay bóc tách Regex vào trong file UI/Component:**
  - *Tầng Pure Logic / Helper (`*ServiceHelper.js` / `.ts`):* Chứa các hàm thuần túy (pure functions) như nhận diện tên ngân hàng, tính toán khoản vay, định dạng tiền tệ, kiểm tra hợp lệ form $\rightarrow$ **Dễ dàng viết Unit Test TDD chạy trong 10 mili-giây mà không cần mở trình duyệt!**
  - *Tầng Giao tiếp DOM / API (`*Service.js` / `.ts`):* Chứa các hàm đọc/ghi DOM, gọi `fetch()` hoặc `chrome.runtime.sendMessage`.
  - *Tầng Hiển thị (`Component.tsx` / `popup.js`):* Chỉ nhận dữ liệu đã xử lý sạch từ Service để vẽ giao diện theo 5 trạng thái.

---

## 4. QUY TRÌNH TDD & SELF-TEST BẮT BUỘC CỦA FRONT-END DEV

Trước khi chuyển bất kỳ task Front-end nào sang cho `testing-team`, Front-end Dev phải hoàn thành bảng kiểm sau:

1. **Bước 1 — Viết TDD Test (ĐỎ $\rightarrow$ XANH):**
   - Viết test cho hàm `*Helper` và Component/DOM logic (kiểm tra đủ: dữ liệu chuẩn, dữ liệu rỗng, chuỗi chứa mã độc `<img src=x onerror=alert(1)>`, bấm nút liên tiếp).
   - Chạy test thấy **ĐỎ** $\rightarrow$ Viết code UI/Helper $\rightarrow$ Chạy lại thấy **XANH 100%**.
2. **Bước 2 — Chạy Visual & Console Self-Test:**
   - Mở trang HTML/Web hoặc nạp Extension vào môi trường chạy thử.
   - Kiểm tra `Console`: **Bắt buộc 0 lỗi (`0 ReferenceError / TypeError / CSP Error`)**.
   - Tự tay thử kích hoạt cả 5 trạng thái (`Ideal`, `Loading`, `Empty`, `Error`, `Overflow`).
3. **Bước 3 — Đóng gói bàn giao cho `testing-team`:**
   - Gửi danh sách file đã sửa + kết quả chạy TDD test + hướng dẫn selector/nút bấm để `testing-team` vào kiểm tra độc lập và chụp Screenshot nghiệm thu.
