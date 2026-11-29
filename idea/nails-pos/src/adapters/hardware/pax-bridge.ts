import { ok, err, createPosError, type Result, type PosError } from '../../modules/core/result.js';
import { POS_CONSTANTS, type Cents, type PaxTerminalStatus, type Ticket } from '../../modules/core/types.js';

export type PaxSimulationMode = 'NORMAL_APPROVAL' | 'FREEZE_ON_TIP_SCREEN' | 'CARD_DECLINED' | 'LAN_DISCONNECTED';
export type PaxLanPacketType = 'HEARTBEAT_PING' | 'SALE_REQUEST' | 'ABORT';
export interface PaxLanPacket { readonly packetId: string; readonly packetType: PaxLanPacketType; readonly ticketId: string | null; readonly idempotencyKey: string | null; readonly payload: Readonly<Record<string, string | number | boolean>>; readonly sentAtMs: number; }
export interface PaxHeartbeatReport { readonly alive: boolean; readonly intervalMs: number; readonly checkedAtMs: number; readonly latencyMs: number; readonly terminalStatus: PaxTerminalStatus; }
export interface PaxPaymentReceiptData { readonly ticketId: string; readonly idempotencyKey: string; readonly status: 'APPROVED'; readonly baseAmountCents: Cents; readonly tipAmountCents: Cents; readonly totalChargedCents: Cents; readonly maskedPan: string; readonly cardLast4: string; readonly cardBrand: string; readonly authCode: string; readonly terminalRefId: string; readonly processedAtIso: string; }
export interface PaxAbortReceipt { readonly ticketId: string; readonly idempotencyKey: string; readonly abortPacketSent: true; readonly packetType: 'ABORT'; readonly terminalStatus: 'CANCELLED_BY_POS'; readonly reason: string; readonly cancelledAtIso: string; }
export interface PaxChargeInput { readonly ticket: Ticket; readonly idempotencyKey: string; readonly tipCents?: Cents; readonly cardLast4?: string; readonly cardBrand?: string; readonly simulatedElapsedOnTipScreenMs?: number; }

export function maskCardDigitsForPci(rawDigits: string): Result<{ maskedPan: string; last4: string }, PosError> {
  const digits = rawDigits.replace(/\D/g, '');
  if (digits.length < 4) return err(createPosError('INVALID_CARD_DIGITS', 'Card digits must have >= 4 digits', true));
  const last4 = digits.slice(-4);
  return ok({ maskedPan: `**** **** **** ${last4}`, last4 });
}

export class PaxA920Bridge {
  private readonly heartbeatIntervalMs = POS_CONSTANTS.PAX_HEARTBEAT_INTERVAL_MS;
  private readonly tipScreenTimeoutMs = POS_CONSTANTS.PAX_TIP_SCREEN_TIMEOUT_MS;
  private mode: PaxSimulationMode = 'NORMAL_APPROVAL'; private terminalStatus: PaxTerminalStatus = 'IDLE';
  private activeTicketId: string | null = null; private activeKey: string | null = null; private packetSeq = 0;
  private readonly sentPackets: PaxLanPacket[] = [];
  private readonly sessions = new Map<string, 'IN_PROGRESS' | 'APPROVED' | 'DECLINED' | 'FROZEN_TIMEOUT' | 'CANCELLED_BY_POS'>();
  private readonly ticketLocks = new Map<string, string>();

  public setSimulationMode(mode: PaxSimulationMode): void { this.mode = mode; }
  public getTerminalStatus(): PaxTerminalStatus { return this.terminalStatus; }
  public getSentPackets(): readonly PaxLanPacket[] { return [...this.sentPackets]; }

  public sendHeartbeat(nowMs = Date.now()): Result<PaxHeartbeatReport, PosError> {
    this.pushPacket('HEARTBEAT_PING', this.activeTicketId, this.activeKey, { intervalMs: this.heartbeatIntervalMs }, nowMs);
    if (this.mode === 'LAN_DISCONNECTED') return err(createPosError('PAX_LAN_UNREACHABLE', 'PAX unreachable on LAN', true));
    return ok({ alive: true, intervalMs: this.heartbeatIntervalMs, checkedAtMs: nowMs, latencyMs: 4, terminalStatus: this.terminalStatus });
  }

  public checkTipScreenFreeze(elapsedMs: number): Result<PaxTerminalStatus, PosError> {
    if (elapsedMs < this.tipScreenTimeoutMs) return ok(this.terminalStatus);
    this.terminalStatus = 'FROZEN_TIMEOUT';
    return err(createPosError('PAX_TIP_SCREEN_FROZEN', `PAX froze on Tip screen for ${elapsedMs}ms`, true));
  }

  public initiateCardPayment(input: PaxChargeInput): Result<PaxPaymentReceiptData, PosError> {
    const key = input.idempotencyKey.trim();
    if (!key) return err(createPosError('INVALID_IDEMPOTENCY_KEY', 'Empty idempotencyKey', true));
    if (input.ticket.totalCents <= 0) return err(createPosError('INVALID_CHARGE_AMOUNT', 'Invalid totalCents', true));
    const existing = this.sessions.get(key);
    if (existing === 'APPROVED') return err(createPosError('DUPLICATE_IDEMPOTENCY_KEY', 'Already APPROVED', false));
    if (existing !== undefined || this.ticketLocks.has(input.ticket.id)) return err(createPosError('PAYMENT_ALREADY_IN_PROGRESS', 'Ticket locked', true));
    if (this.mode === 'LAN_DISCONNECTED') return err(createPosError('PAX_LAN_UNREACHABLE', 'Cannot reach PAX over LAN', true));
    const maskRes = maskCardDigitsForPci(input.cardLast4 ?? '4242');
    if (!maskRes.ok) return maskRes;

    const nowMs = Date.now(); const tipCents = input.tipCents ?? input.ticket.tipCents;
    const baseAmountCents = Math.max(0, input.ticket.totalCents - input.ticket.tipCents);
    this.sessions.set(key, 'IN_PROGRESS'); this.ticketLocks.set(input.ticket.id, key);
    this.activeTicketId = input.ticket.id; this.activeKey = key; this.terminalStatus = 'WAITING_FOR_TIP';
    this.pushPacket('SALE_REQUEST', input.ticket.id, key, { baseAmountCents, tipCents }, nowMs);

    const waitMs = input.simulatedElapsedOnTipScreenMs ?? (this.mode === 'FREEZE_ON_TIP_SCREEN' ? this.tipScreenTimeoutMs : 1200);
    if (this.mode === 'FREEZE_ON_TIP_SCREEN' || waitMs >= this.tipScreenTimeoutMs) {
      this.terminalStatus = 'FROZEN_TIMEOUT'; this.sessions.set(key, 'FROZEN_TIMEOUT');
      return err(createPosError('PAX_TIP_SCREEN_FROZEN', 'PAX tip screen timed out', true));
    }
    if (this.mode === 'CARD_DECLINED') {
      this.terminalStatus = 'DECLINED'; this.sessions.set(key, 'DECLINED'); this.ticketLocks.delete(input.ticket.id);
      return err(createPosError('PAX_CARD_DECLINED', 'Card declined', true));
    }
    this.terminalStatus = 'APPROVED'; this.sessions.set(key, 'APPROVED'); this.ticketLocks.delete(input.ticket.id);
    return ok({ ticketId: input.ticket.id, idempotencyKey: key, status: 'APPROVED', baseAmountCents, tipAmountCents: tipCents, totalChargedCents: baseAmountCents + tipCents, maskedPan: maskRes.value.maskedPan, cardLast4: maskRes.value.last4, cardBrand: input.cardBrand ?? 'VISA', authCode: `AUTH-${this.packetSeq}`, terminalRefId: `PAX-${this.packetSeq}`, processedAtIso: new Date(nowMs).toISOString() });
  }

  public forceCancelFrozenTerminal(ticketId: string, reason: string): Result<PaxAbortReceipt, PosError> {
    const lockedKey = this.ticketLocks.get(ticketId.trim());
    if (!lockedKey) return err(createPosError('NO_ACTIVE_PAX_TRANSACTION', 'No active PAX transaction', true));
    const nowMs = Date.now(); this.pushPacket('ABORT', ticketId, lockedKey, { reason }, nowMs);
    this.sessions.set(lockedKey, 'CANCELLED_BY_POS'); this.terminalStatus = 'CANCELLED_BY_POS'; this.ticketLocks.delete(ticketId.trim());
    return ok({ ticketId, idempotencyKey: lockedKey, abortPacketSent: true, packetType: 'ABORT', terminalStatus: 'CANCELLED_BY_POS', reason, cancelledAtIso: new Date(nowMs).toISOString() });
  }

  private pushPacket(packetType: PaxLanPacketType, ticketId: string | null, idempotencyKey: string | null, payload: Readonly<Record<string, string | number | boolean>>, sentAtMs: number): void {
    this.packetSeq += 1; this.sentPackets.push({ packetId: `PKT-${this.packetSeq}`, packetType, ticketId, idempotencyKey, payload, sentAtMs });
  }
}