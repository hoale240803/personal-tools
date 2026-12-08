# 📥 HỘP THƯ DUYỆT BÀI ("QUẸT THẺ 5 PHÚT" — `REVIEW_INBOX.md`)

> **Chế độ hiện tại:** `MONTH_1_CONTROLLED` (Tự động hóa có kiểm soát — Không nghẽn hàng đợi)  
> **Quy tắc PR Micro-Slice:** Mỗi PR tối đa **1 Commit**, tối đa **3 Files**, mỗi file **$\le 100$ lines**, tự động bắn thông báo qua **Telegram** ngay khi vượt qua Hard Gate + Independent QA Veto.

---

## 🟢 1. DANH SÁCH PULL REQUEST ĐANG CHỜ BẠN DUYỆT (`AWAITING_HUMAN_REVIEW`)

### [NP-003] Offline-First Local WAL Storage & Outbox Sync Queue — Branch: `wt/nails-pos/NP-003`
- **GitHub Pull Request (1 Commit, 3 Files, $\le 100$ lines/file):** https://github.com/hoale240803/personal-tools/pull/26
- **Telegram Notification:** ✅ Đã gửi tới Telegram của bạn (`message_id=7`, `chat_id=8909023426`)
- **Trạng thái cổng kiểm duyệt:** 🔒 Hard Gate: `PASS (98L, 99L, 78L)` | 🧪 Unit/Integration Tests: `PASS` | ⚖️ Independent QA Veto: `APPROVED`
- **Files trong PR (3 files, $\le 100$ lines):**
  1. [offline-storage-helper.ts](file:///d:/Workspace/personal-tools/idea/nails-pos/src/db/offline-storage-helper.ts) (`98 lines`)
  2. [offline-storage.ts](file:///d:/Workspace/personal-tools/idea/nails-pos/src/db/offline-storage.ts) (`99 lines`)
  3. [offline-storage.test.ts](file:///d:/Workspace/personal-tools/idea/nails-pos/tests/offline-storage.test.ts) (`78 lines`)
- **Hành động của Chủ (Quẹt thẻ 5 giây):** Review & Merge trực tiếp tại https://github.com/hoale240803/personal-tools/pull/26 hoặc gõ `"Duyệt NP-003"`

### [NP-004] Hardware Bridge: PAX A920 Anti-Freeze Terminal & ESC/POS Receipt Printer — Branch: `wt/nails-pos/NP-004`
- **GitHub Pull Request (1 Commit, 3 Files, $\le 100$ lines/file):** https://github.com/hoale240803/personal-tools/pull/27
- **Telegram Notification:** ✅ Đã gửi tới Telegram của bạn (`message_id=7`, `chat_id=8909023426`)
- **Trạng thái cổng kiểm duyệt:** 🔒 Hard Gate: `PASS (85L, 97L, 70L)` | 🧪 Unit/Integration Tests: `PASS` | ⚖️ Independent QA Veto: `APPROVED`
- **Files trong PR (3 files, $\le 100$ lines):**
  1. [pax-bridge.ts](file:///d:/Workspace/personal-tools/idea/nails-pos/src/adapters/hardware/pax-bridge.ts) (`85 lines`)
  2. [escpos-printer.ts](file:///d:/Workspace/personal-tools/idea/nails-pos/src/adapters/hardware/escpos-printer.ts) (`97 lines`)
  3. [hardware-bridge.test.ts](file:///d:/Workspace/personal-tools/idea/nails-pos/tests/hardware-bridge.test.ts) (`70 lines`)
- **Hành động của Chủ (Quẹt thẻ 5 giây):** Review & Merge trực tiếp tại https://github.com/hoale240803/personal-tools/pull/27 hoặc gõ `"Duyệt NP-004"`

---

## 🔍 2. DANH SÁCH KIỂM TRA NGẪU NHIÊN THÁNG 2 (`SPOT_CHECK_AUDIT` — 10% PRs)

*(Sẽ tự động kích hoạt khi hệ thống đạt chuẩn mở khóa Tháng 2: $\ge 20$ tasks hoàn thành, tỷ lệ First-Pass QA $\ge 90\%$ và tỷ lệ Chủ duyệt $\ge 90\%$. Cứ 10 task được Auto-Merge sẽ có 1 task được rút ngẫu nhiên vào đây để bạn hậu kiểm).*

---

## ✅ 3. LỊCH SỬ ĐÃ DUYỆT & MERGE GẦN ĐÂY (`RECENTLY_MERGED`)

| Ngày | Mã Task | Tên Task | Số vòng Retry | Thời gian chạy | Người duyệt |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-11-29 | `NP-001` | Initialize Strict TypeScript Scaffold & Zero-Secret Settings | 0 (First-Pass) | 12.0s | Human (`APPROVED`) |
| 2026-11-29 | `NP-002` | Rust-Style Result<T, PosError> & Core Domain Types (Cents-Based) | 0 (First-Pass) | 15.0s | Human (`APPROVED`) |
