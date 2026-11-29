# TECHNICAL SPECIFICATION: HYBRID NAIL SALON TURN ENGINE
*(Tài liệu đặc tả thuật toán & kiến trúc dữ liệu chi tiết để AI Agent / Developer triển khai)*

---

## 1. System Overview & Core Design Principles

Hệ thống quản lý chia turn tiệm Nails (**Hybrid Turn Engine**) kết hợp **Phân loại Dịch vụ (Service Classification)** ở thời điểm bắt khách (Check-in / Assign) và **Tự động quy đổi theo Tổng tiền thực nhận của từng thợ trên Ticket (Dynamic Tech-Subtotal Recalculation)** ở thời điểm thêm món / chỉnh giá / thanh toán (Checkout).

### Core Invariants (Các bất biến cốt lõi của thuật toán)
1. **Tech-Scoped Ticket Evaluation:** Turn không cộng tuyến tính theo từng dòng dịch vụ (`Line Item`), mà được tính trên **Tổng tiền dịch vụ Nails hợp lệ của từng Thợ trong cùng một Ticket (`Tech_Nail_Subtotal`)**.
2. **Unlimited Upsell Cap:** Một lượt khách Walk-in của một thợ có trần tối đa là `1.0 Turn` khi `Tech_Nail_Subtotal >= $35.00` (dù upsell lên `$100+` vẫn chỉ ghi nhận `1.0 Turn`).
3. **Non-Nail Isolation:** Các dịch vụ ngoài Nails (`is_turn_eligible = false`, ví dụ Waxing, Facial, Eyelash) được cộng vào hóa đơn thanh toán và lương thợ, nhưng **bị loại trừ hoàn toàn (`Ignored`)** khỏi `Tech_Nail_Subtotal` khi xét ngưỡng `$35.00`.
4. **Bidirectional Min-Tier Queue Selection:**
   - Luôn lọc nhóm thợ đang rảnh (`IDLE`) có điểm turn tích lũy thấp nhất hiện tại (`min_turn`).
   - Dịch vụ dự kiến `1.0 Turn` (`>= $35`) $\rightarrow$ Lấy phần tử **ĐẦU TIÊN (Top-Down)** trong nhóm `min_turn`.
   - Dịch vụ dự kiến `0.5 Turn` (`< $35`) $\rightarrow$ Lấy phần tử **CUỐI CÙNG (Bottom-Up)** trong nhóm `min_turn`.

---

## 2. Data Models & Configuration Schema

```typescript
// 1. Cấu hình quy tắc Turn của Tiệm (Salon Turn Config)
export interface SalonTurnConfig {
  fullTurnThresholdAmount: number;       // Mặc định: 35.00 ($35)
  fullTurnWeight: number;                // Mặc định: 1.0
  halfTurnWeight: number;                // Mặc định: 0.5
  appointmentTurnWeight: number;         // Chủ tiệm cài đặt: 0 | 0.25 | 0.5 | 1.0
  appointmentApplyThreshold: boolean;    // Nếu true: khách hẹn < $35 có thể giảm một nửa trọng số
  appointmentHoldWindowMinutes: number;  // Mặc định: 20 (giữ chỗ W/A trước giờ hẹn 20 phút)
  lateArrivalMode: 'MIN_ACTIVE_TURN' | 'AVERAGE_TURN'; // Mặc định: 'MIN_ACTIVE_TURN'
}

// 2. Cấu hình Dịch vụ trong Menu (Menu Service Item)
export type ServiceCategoryType = 'NAIL_MAIN' | 'NAIL_ADDON' | 'NON_NAIL';

export interface CatalogService {
  id: string;
  name: string;
  categoryType: ServiceCategoryType;
  defaultPrice: number;
  // Cờ quyết định tiền của món này có cộng vào ngưỡng $35 hay không:
  // true cho NAIL_MAIN & NAIL_ADDON (Fullset, Pedi, Polish Change, Design, French, Take-off...)
  // false cho NON_NAIL (Waxing, Eyelash, Facial...)
  isTurnEligible: boolean;
  // Kỹ năng yêu cầu để lọc thợ khi chia turn tự động (vd: 'ACRYLIC', 'DIP', 'PEDI_MANI', 'WAX')
  requiredSkillTag?: string;
}

// 3. Hồ sơ Thợ trong Ca làm việc (Active Technician State)
export type TechStatus = 'IDLE' | 'WORKING' | 'WAITING_APPOINTMENT' | 'ON_BREAK' | 'OFFLINE';

export interface ActiveTechnician {
  techId: string;
  name: string;
  checkInOrder: number;          // Thứ tự chấm công đầu ngày (1, 2, 3...) - bất biến trong ngày
  checkInTimestamp: number;
  status: TechStatus;
  skills: string[];              // Danh sách skill tags thợ làm được
  // Điểm turn dùng để xếp hàng (Queue Turn Score):
  // Chỉ cộng các turn tính vào vòng xoay (Walk-in 0.5, 1.0, Penalty Skip, Catch-up, và APP nếu > 0)
  queueTurnScore: number;
  // Thống kê hiển thị trên bảng Turn:
  completedFullTurns: number;
  completedHalfTurns: number;
  bonusTurnsCount: number;
  appointmentTurnsCount: number;
  totalNailRevenue: number;
}

// 4. Cấu trúc Ticket & Nhóm Dịch vụ theo Thợ (Ticket & Tech Group)
export type TurnAssignmentType = 'WALK_IN' | 'APPOINTMENT' | 'BONUS_HELP';

export interface TicketLineItem {
  lineItemId: string;
  serviceId: string;
  serviceName: string;
  price: number;                 // Giá thực tế sau khi chỉnh sửa trên POS (Service Price)
  isTurnEligible: boolean;       // Kế thừa từ CatalogService.isTurnEligible
}

export interface TicketTechGroup {
  groupId: string;
  ticketId: string;
  techId: string;
  assignmentType: TurnAssignmentType; // 'WALK_IN' | 'APPOINTMENT' | 'BONUS_HELP'
  isManualTurnOverride: boolean;      // True nếu Manager khóa cứng số turn bằng tay
  manualTurnValue?: number;
  items: TicketLineItem[];
  // Các trường được tính toán tự động (Computed Fields):
  computedNailSubtotal: number;       // Tổng tiền các món có isTurnEligible === true
  computedTotalSubtotal: number;      // Tổng tiền mọi món của thợ này (kể cả Wax)
  computedTurnWeight: number;         // 0 | 0.25 | 0.5 | 1.0
  turnHistoryCellId: string;          // Liên kết tới ô trên Bảng Chia Turn để cập nhật real-time
}
```

---

## 3. Core Algorithms (Thuật toán Chi tiết)

### 3.1. Thuật toán 1: Tính `Tech_Nail_Subtotal` và `Turn_Weight` trên Ticket (Real-time)

Hàm này được kích hoạt mỗi khi có sự kiện: `ADD_SERVICE`, `REMOVE_SERVICE`, `UPDATE_SERVICE_PRICE`, `CHANGE_ASSIGNMENT_TYPE` (`Walk-in` / `APP` / `Bonus Help`).

```typescript
export function evaluateTechGroupTurn(
  group: TicketTechGroup,
  config: SalonTurnConfig
): { nailSubtotal: number; totalSubtotal: number; turnWeight: number; badgeLabel: string } {
  let nailSubtotal = 0;
  let totalSubtotal = 0;

  for (const item of group.items) {
    totalSubtotal += item.price;
    if (item.isTurnEligible) {
      nailSubtotal += item.price;
    }
  }

  // 1. Nếu Manager/Owner override cứng bằng tay
  if (group.isManualTurnOverride && group.manualTurnValue !== undefined) {
    return {
      nailSubtotal,
      totalSubtotal,
      turnWeight: group.manualTurnValue,
      badgeLabel: `${group.manualTurnValue} Turn (Manual)`
    };
  }

  // 2. Nếu là thợ qua phụ giúp thợ khác đang gấp (Bonus / Help)
  if (group.assignmentType === 'BONUS_HELP') {
    return {
      nailSubtotal,
      totalSubtotal,
      turnWeight: 0,
      badgeLabel: 'Bonus (Help)'
    };
  }

  // 3. Nếu chỉ làm các dịch vụ ngoài Nails (ví dụ chỉ làm Waxing -> nailSubtotal === 0)
  if (nailSubtotal <= 0) {
    return {
      nailSubtotal: 0,
      totalSubtotal,
      turnWeight: 0,
      badgeLabel: '0 Turn (Non-Nail)'
    };
  }

  // 4. Nếu là Khách Hẹn (Appointment - APP)
  if (group.assignmentType === 'APPOINTMENT') {
    let appWeight = config.appointmentTurnWeight; // vd: 0, 0.25, 0.5, 1.0
    if (config.appointmentApplyThreshold && nailSubtotal < config.fullTurnThresholdAmount) {
      appWeight = Math.min(appWeight, config.halfTurnWeight);
    }
    return {
      nailSubtotal,
      totalSubtotal,
      turnWeight: appWeight,
      badgeLabel: appWeight === 0 ? 'APP (Bonus)' : `APP (${appWeight}T)`
    };
  }

  // 5. Mặc định: Khách Walk-in xét theo ngưỡng $35 (Không giới hạn trần trên khi upsell)
  if (nailSubtotal >= config.fullTurnThresholdAmount) {
    return {
      nailSubtotal,
      totalSubtotal,
      turnWeight: config.fullTurnWeight, // 1.0 Turn
      badgeLabel: '1 Turn'
    };
  } else {
    return {
      nailSubtotal,
      totalSubtotal,
      turnWeight: config.halfTurnWeight, // 0.5 Turn
      badgeLabel: '0.5 Turn'
    };
  }
}
```

---

### 3.2. Thuật toán 2: Chọn Thợ Tự Động Khi Khách Walk-in Vào (`Top-Down` vs `Bottom-Up`)

Khi khách Walk-in mới check-in và chọn danh sách dịch vụ ban đầu:
1. Hệ thống tính `estimatedTurnWeight` của yêu cầu đó bằng hàm `evaluateTechGroupTurn`.
2. Nếu `estimatedTurnWeight === 0` (ví dụ chỉ làm Wax): Chọn thợ có kỹ năng `WAX` đang rảnh (không làm thay đổi điểm `queueTurnScore`).
3. Nếu `estimatedTurnWeight > 0` (`0.5 Turn` hoặc `1.0 Turn`):
   - Tìm tất cả thợ đang `IDLE` và **đáp ứng đủ `requiredSkillTag`** của dịch vụ khách chọn.
   - Tìm mức `minTurnScore = Math.min(...eligibleTechs.map(t => t.queueTurnScore))`.
   - Lọc ra danh sách `lowestTierTechs` gồm các thợ có `queueTurnScore === minTurnScore`, sắp xếp tăng dần theo `checkInOrder` (từ trên xuống dưới trên bảng Turn).
   - **Quyết định chọn người:**
     - Nếu `estimatedTurnWeight >= 1.0` (`>= $35`) $\rightarrow$ Chọn **`lowestTierTechs[0]`** (**Từ trên xuống**).
     - Nếu `estimatedTurnWeight === 0.5` (`< $35`) $\rightarrow$ Chọn **`lowestTierTechs[lowestTierTechs.length - 1]`** (**Từ dưới lên**).

```typescript
export function selectNextTechnicianForWalkIn(
  allTechs: ActiveTechnician[],
  requestedServices: CatalogService[],
  config: SalonTurnConfig
): { selectedTech: ActiveTechnician | null; estimatedTurnWeight: number; direction: 'TOP_DOWN' | 'BOTTOM_UP' | 'NON_NAIL' } {
  // Bước 1: Tính tổng tiền Nails dự kiến từ các món khách chọn lúc Check-in
  const estimatedNailSubtotal = requestedServices
    .filter(s => s.isTurnEligible)
    .reduce((sum, s) => sum + s.defaultPrice, 0);

  const requiredSkills = requestedServices
    .map(s => s.requiredSkillTag)
    .filter((tag): tag is string => Boolean(tag));

  // Bước 2: Lọc thợ đang rảnh (IDLE) và có đủ kỹ năng làm các món khách yêu cầu
  const eligibleIdleTechs = allTechs
    .filter(tech => tech.status === 'IDLE')
    .filter(tech => requiredSkills.every(skill => tech.skills.includes(skill)))
    .sort((a, b) => a.checkInOrder - b.checkInOrder);

  if (eligibleIdleTechs.length === 0) {
    return { selectedTech: null, estimatedTurnWeight: 0, direction: 'TOP_DOWN' };
  }

  // Trường hợp khách chỉ làm dịch vụ ngoài Nails (vd: Waxing $12 -> estimatedNailSubtotal === 0)
  if (estimatedNailSubtotal <= 0) {
    return {
      selectedTech: eligibleIdleTechs[eligibleIdleTechs.length - 1], // Ưu tiên từ dưới lên cho việc phụ
      estimatedTurnWeight: 0,
      direction: 'NON_NAIL'
    };
  }

  const isFullTurn = estimatedNailSubtotal >= config.fullTurnThresholdAmount;
  const estimatedTurnWeight = isFullTurn ? config.fullTurnWeight : config.halfTurnWeight;

  // Bước 3: Tìm mức điểm Turn thấp nhất trong số các thợ hợp lệ đang rảnh
  const minTurnScore = Math.min(...eligibleIdleTechs.map(t => t.queueTurnScore));

  // Bước 4: Lấy nhóm thợ đang cùng ở mức minTurnScore (đã sort theo checkInOrder từ trên xuống)
  const lowestTierTechs = eligibleIdleTechs.filter(
    t => Math.abs(t.queueTurnScore - minTurnScore) < 1e-6
  );

  // Bước 5: 1 Turn lấy TỪ TRÊN XUỐNG (index 0), 0.5 Turn lấy TỪ DƯỚI LÊN (last index)
  if (isFullTurn) {
    return {
      selectedTech: lowestTierTechs[0],
      estimatedTurnWeight,
      direction: 'TOP_DOWN'
    };
  } else {
    return {
      selectedTech: lowestTierTechs[lowestTierTechs.length - 1],
      estimatedTurnWeight,
      direction: 'BOTTOM_UP'
    };
  }
}
```

---

### 3.3. Thuật toán 3: Đồng bộ Thời gian thực giữa POS Ticket và Bảng Turn (Dynamic Upgrade / Downgrade)

Giải quyết bài toán: **Khách vào chỉ kêu đổ nước sơn tay (`$25` $\rightarrow$ `0.5 Turn`), nhưng lúc ngồi làm lại kêu thêm đổ nước sơn chân (`+$25 = $50` $\rightarrow$ `1.0 Turn`)**.

```mermaid
sequenceDiagram
    participant C as Khách hàng / Lễ tân
    participant POS as POS Ticket Engine
    participant TB as Turn Board (Hàng đợi)

    C->>POS: 1. Check-in: Sơn tay ($25 < $35)
    POS->>TB: Dự kiến 0.5 Turn -> Chọn Thợ cuối nhóm Min_Turn (Bottom-Up)
    TB-->>POS: Giao cho Thợ 3 (Trạng thái: WORKING, Tạm cộng +0.5 Turn)
    Note over TB: Thợ 3 hiển thị ô [0.5T - Working]

    C->>POS: 2. Khách kêu làm thêm Sơn chân (+$25) hoặc vẽ Design (+$10)
    POS->>POS: Tính lại Tech_Nail_Subtotal = $50 (>= $35)
    POS->>TB: Emit Event: TURN_WEIGHT_UPDATED (0.5 -> 1.0 Turn)
    Note over TB: Ô của Thợ 3 tự động đổi thành [1.0T - Working]<br/>queueTurnScore của Thợ 3 tăng thêm +0.5 (thành +1.0)

    C->>POS: 3. Checkout / Thanh toán Ticket
    POS->>TB: Chốt Turn chính thức & Đổi trạng thái Thợ 3 -> IDLE
```

#### Công thức cập nhật chênh lệch (`Delta Update`) để không bao giờ bị cộng trùng Turn:
Khi một `TicketTechGroup` đang hoạt động có sự thay đổi món hoặc giá:
$$\Delta_{\text{turn}} = \text{newTurnWeight} - \text{previousCommittedTurnWeight}$$
$$\text{tech.queueTurnScore} \leftarrow \text{tech.queueTurnScore} + \Delta_{\text{turn}}$$
$$\text{group.previousCommittedTurnWeight} \leftarrow \text{newTurnWeight}$$

Nhờ công thức $\Delta_{\text{turn}}$ (Delta-based state update):
- Lúc bắt đầu làm món `$25`: `previous = 0`, `new = 0.5` $\rightarrow$ cộng `+0.5` vào `queueTurnScore`.
- Lúc khách thêm món lên `$50`: `previous = 0.5`, `new = 1.0` $\rightarrow$ cộng thêm $\Delta = 1.0 - 0.5 = +0.5$ vào `queueTurnScore` (Tổng cộng đúng `1.0`).
- Nếu lỡ bấm nhầm món `$50` rồi xóa đi còn `$25`: `previous = 1.0`, `new = 0.5` $\rightarrow$ tự động trừ lùi $\Delta = 0.5 - 1.0 = -0.5` (về lại đúng `0.5`).

---

### 3.4. Thuật toán 4: Xử lý Thợ Đi Trễ (`Late Check-in Catch-up`) & Nhường Turn (`Skip`)

```typescript
// 1. Khi một thợ Check-in vào ca sau giờ mở cửa:
export function calculateInitialTurnForLateCheckIn(
  activeTechs: ActiveTechnician[],
  config: SalonTurnConfig
): number {
  if (activeTechs.length === 0) return 0;

  const scores = activeTechs.map(t => t.queueTurnScore);
  if (config.lateArrivalMode === 'MIN_ACTIVE_TURN') {
    // Gán bằng số turn thấp nhất hiện tại trong tiệm để thợ mới vào đứng cuối vòng hiện tại
    return Math.min(...scores);
  } else {
    // Làm tròn về bội số 0.5 gần nhất của mức trung bình
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    return Math.floor(avg * 2) / 2;
  }
}

// 2. Khi thợ không nhận khách lúc tới lượt:
export function handleTechSkip(
  tech: ActiveTechnician,
  reason: 'SKILL_MISMATCH' | 'WAITING_APPOINTMENT' | 'PERSONAL_REFUSAL'
): void {
  if (reason === 'SKILL_MISMATCH') {
    // Không cộng turn phạt; giữ nguyên queueTurnScore để đón khách kế tiếp phù hợp kỹ năng
    return;
  }
  if (reason === 'WAITING_APPOINTMENT') {
    // Đổi trạng thái sang W/A (Waiting Appointment), không phạt turn Walk-in
    tech.status = 'WAITING_APPOINTMENT';
    return;
  }
  if (reason === 'PERSONAL_REFUSAL') {
    // Tự ý bỏ lượt -> Phạt +1.0 Turn vào điểm xếp hàng để lùi xuống cuối vòng
    tech.queueTurnScore += 1.0;
  }
}
```

---

## 4. Simulation Trace (Kiểm chứng Thuật toán qua Kịch bản Thực tế)

Giả sử đầu ngày có 3 thợ Check-in theo thứ tự: **Thợ 1, Thợ 2, Thợ 3**. Ngưỡng 1 Turn = **`$35.00`**.

| Bước | Sự kiện xảy ra | Trạng thái trước sự kiện | Xử lý của Engine | Trạng thái sau sự kiện |
| :---: | :--- | :--- | :--- | :--- |
| **1** | Khách A vào làm **Sơn tay (`$25`)** | `T1: 0.0`, `T2: 0.0`, `T3: 0.0` (`min = 0.0`) | `$25 < $35` (`0.5T`) $\rightarrow$ Lấy **Bottom-Up** của nhóm `0.0` $\rightarrow$ Chọn **Thợ 3** | `T1: 0.0`, `T2: 0.0`, **`T3: 0.5`** |
| **2** | Khách B vào làm **Sơn chân (`$25`)** | `T1: 0.0`, `T2: 0.0`, `T3: 0.5` (`min = 0.0` gồm `[T1, T2]`) | `$25 < $35` (`0.5T`) $\rightarrow$ Lấy **Bottom-Up** của nhóm `0.0` (`[T1, T2]`) $\rightarrow$ Chọn **Thợ 2** | `T1: 0.0`, **`T2: 0.5`**, `T3: 0.5` |
| **3** | Khách C vào làm **Fullset (`$45`)** | `T1: 0.0`, `T2: 0.5`, `T3: 0.5` (`min = 0.0` gồm `[T1]`) | `$45 >= $35` (`1.0T`) $\rightarrow$ Lấy **Top-Down** của nhóm `0.0` $\rightarrow$ Chọn **Thợ 1** | **`T1: 1.0`**, `T2: 0.5`, `T3: 0.5` |
| **4** | Khách B (đang làm với **Thợ 2**) kêu làm thêm **Sơn tay (`+$25`)** | Thợ 2 đang có `Subtotal = $25` (`0.5T`) | `Subtotal` của Thợ 2 nhảy lên **`$50` (`>= $35`)** $\rightarrow$ Tự động cộng $\Delta = +0.5T$ cho Thợ 2 | `T1: 1.0`, **`T2: 1.0`**, `T3: 0.5` |
| **5** | Khách D vào làm **Pedicure (`$40`)** + **Wax mày (`$12`)** | `T1: 1.0`, `T2: 1.0`, `T3: 0.5` (`min = 0.5` gồm `[T3]`) | Tiền Wax `$12` bị Ignore; `Nail_Subtotal = $40 >= $35` (`1.0T`) $\rightarrow$ Chọn **Thợ 3** | `T1: 1.0`, `T2: 1.0`, **`T3: 1.5`** |
| **6** | Khách E vào làm **Sơn tay (`$25`)** | `T1: 1.0`, `T2: 1.0`, `T3: 1.5` (`min = 1.0` gồm `[T1, T2]`) | `$25 < $35` (`0.5T`) $\rightarrow$ Lấy **Bottom-Up** của nhóm `1.0` (`[T1, T2]`) $\rightarrow$ Chọn **Thợ 2** | `T1: 1.0`, **`T2: 1.5`**, `T3: 1.5` |

---

## 5. UI/UX Requirements trên Màn hình POS & Turn Board

1. **Trên Thẻ Thợ trong Ticket (POS Screen - Ảnh 2):**
   - Hiển thị rõ 2 con số cạnh tên thợ:
     - `Badge Turn`: Ví dụ `[0.5 Turn]`, `[1 Turn]`, `[Bonus - Help]`, hoặc `[APP - 0.25T]`.
     - `Nail Subtotal / Total`: Ví dụ `Nails: $25.00 (Total: $37.00 incl. Wax)` để thợ nhìn vào hiểu ngay tại sao bill `$37` (có `$12` Wax) vẫn chỉ tính `0.5 Turn`.
   - Có nút bấm nhanh `[Help / Bonus]` ngay trên đầu thẻ thợ để khi thợ qua phụ đồng nghiệp, bấm 1 chạm là chuyển thành `0 Turn` mà vẫn giữ nguyên tiền công.
2. **Trên Bảng Chia Turn (Turn Board - Ảnh 1):**
   - Hiển thị gợi ý tự động truyền từ POS sang:
     - Khi Lễ tân chọn món `>= $35`, bảng Turn tự động tô sáng (Highlight màu xanh lá) **người đứng đầu nhóm `Min_Turn`**.
     - Khi Lễ tân chọn món `< $35`, bảng Turn tự động tô sáng (Highlight màu cam) **người đứng cuối nhóm `Min_Turn`**.
