# 📥 HỘP THƯ DUYỆT BÀI ("QUẸT THẺ 5 PHÚT" — `REVIEW_INBOX.md`)

> **Chế độ hiện tại:** `MONTH_1_CONTROLLED` (Tự động hóa có kiểm soát — Không nghẽn hàng đợi)  
> **Quy tắc Non-Blocking:** Mọi Task nằm trong bảng chờ duyệt dưới đây đang được giữ trên nhánh/file cô lập (`locked_files_pending_review`). Trong lúc chờ bạn mở máy duyệt, Antigravity **vẫn tiếp tục chạy các Task độc lập khác** (không đụng chung file) cho đến khi chạm trần **90% Quota/ngày**.

---

## ⚡ HƯỚNG DẪN QUẸT THẺ 5 PHÚT MỖI NGÀY

Khi bạn mở Antigravity IDE (dù chỉ 5 phút), bạn chỉ cần xem danh sách dưới đây và gõ **1 câu lệnh ngắn** vào khung chat:
- **Để duyệt và gộp code vào nhánh chính:** `"Duyệt NP-001"` hoặc `"Duyệt tất cả"`
- **Để yêu cầu sửa lại:** `"Reject NP-001: [ghi 1 dòng lý do]"` (Hệ thống sẽ tự động gắn nhãn RCA vào `METRICS.json` và giao Dev sửa lại).
- **Để kích hoạt chạy thêm Batch mới ngay lập tức:** `"Chạy batch tiếp theo"` (kích hoạt skill `aise-dispatch`).

---

## 🟢 1. DANH SÁCH TASK ĐANG CHỜ BẠN DUYỆT (`AWAITING_HUMAN_REVIEW`)

### [NP-001] Initialize Strict TypeScript Scaffold & Zero-Secret Settings — Branch: `wt/nails-pos/NP-001`
- **Trạng thái cổng kiểm duyệt:** 🔒 Hard Gate: `PASS (strict: true, noImplicitAny: true, 0 secrets)` | 🧪 Config Check: `PASS` | ⚖️ Independent QA Veto: `APPROVED`
- **Files bị khóa tạm thời (Non-Blocking Lock):** [package.json](file:///d:/Workspace/personal-tools/idea/nails-pos/package.json), [tsconfig.json](file:///d:/Workspace/personal-tools/idea/nails-pos/tsconfig.json), [settings.json](file:///d:/Workspace/personal-tools/idea/nails-pos/src/config/settings.json)
- **Đo lường & RCA:** Số vòng QA Retry: `0 (First-Pass!)` | Nhãn RCA: `NONE`
- **Hành động của Chủ:** Gõ `"Duyệt NP-001"` hoặc `"Duyệt tất cả"`

### [NP-002] Rust-Style Result<T, PosError> & Core Domain Types (Cents-Based) — Branch: `wt/nails-pos/NP-002`
- **Trạng thái cổng kiểm duyệt:** 🔒 Hard Gate: `PASS (0 any, 0 lint, max depth <= 3)` | 🧪 Unit Tests: `PASS` | ⚖️ Independent QA Veto: `APPROVED`
- **Files bị khóa tạm thời (Non-Blocking Lock):** [result.ts](file:///d:/Workspace/personal-tools/idea/nails-pos/src/modules/core/result.ts), [types.ts](file:///d:/Workspace/personal-tools/idea/nails-pos/src/modules/core/types.ts), [result.test.ts](file:///d:/Workspace/personal-tools/idea/nails-pos/tests/result.test.ts)
- **Đo lường & RCA:** Số vòng QA Retry: `0 (First-Pass!)` | Nhãn RCA: `NONE`
- **Bằng chứng (Evidence):** Đã định nghĩa `Result<T, PosError>`, tiền tệ theo số nguyên `Cents`, `CustomerFormulaRecord` (lưu mã màu, bột/gel, dáng móng, dị ứng hóa chất) và `LegalConsentRecord` (TCPA/1099 Disclaimer).
- **Hành động của Chủ:** Gõ `"Duyệt NP-002"` hoặc `"Duyệt tất cả"`

### Mẫu Thẻ Nghiệm Thu (Sẽ tự động điền khi Task vượt qua QA Veto):
```markdown
### [NP-XXX] Tên Task — Branch: `wt/nails-pos/NP-XXX`
- **Trạng thái cổng kiểm duyệt:** 🔒 Hard Gate: `PASS (0 any, 0 lint, max depth <= 3)` | 🧪 Unit/Integration Tests: `PASS (12/12)` | ⚖️ Independent QA Veto: `APPROVED`
- **Files bị khóa tạm thời (không cho task khác đụng):** `idea/nails-pos/src/...`
- **Đo lường & RCA:** Thời gian: `3m 20s` | Số vòng QA Retry: `0 (First-Pass!)` | Nhãn RCA: `NONE`
- **Tóm tắt thay đổi & Bằng chứng (Evidence):**
  - [Link trực tiếp tới File Code & Test]
  - Log chạy lệnh `verify` thực tế (`exit code 0`)
- **Hành động của Chủ:** Gõ `"Duyệt NP-XXX"` hoặc `"Reject NP-XXX: <lý do>"`
```

---

## 🔍 2. DANH SÁCH KIỂM TRA NGẪU NHIÊN THÁNG 2 (`SPOT_CHECK_AUDIT` — 10% PRs)

*(Sẽ tự động kích hoạt khi hệ thống đạt chuẩn mở khóa Tháng 2: $\ge 20$ tasks hoàn thành, tỷ lệ First-Pass QA $\ge 90\%$ và tỷ lệ Chủ duyệt $\ge 90\%$. Cứ 10 task được Auto-Merge sẽ có 1 task được rút ngẫu nhiên vào đây để bạn hậu kiểm).*

---

## ✅ 3. LỊCH SỬ ĐÃ DUYỆT & MERGE GẦN ĐÂY (`RECENTLY_MERGED`)

| Ngày | Mã Task | Tên Task | Số vòng Retry | Thời gian chạy | Người duyệt |
| :--- | :--- | :--- | :--- | :--- | :--- |
| *Chưa có* | — | — | — | — | — |
