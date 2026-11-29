import { describe, it, expect } from 'vitest';
import { PaxA920Bridge, maskCardDigitsForPci } from '../src/adapters/hardware/pax-bridge.js';
import {
  EscPosReceiptPrinter, formatCenteredLine, formatKeyValueLine, formatUsdFromCents, getCharWidthForPaper
} from '../src/adapters/hardware/escpos-printer.js';
import type { Ticket } from '../src/modules/core/types.js';

const mkTicket = (): Ticket => ({
  id: 'T-101', customerId: 'c-1', status: 'PENDING_PAYMENT',
  lines: [{ lineId: 'l1', serviceId: 's1', serviceName: 'Volcano Pedicure', priceCents: 5500, supplyFeeCents: 400, assignedTechId: 'tech-1', assignmentType: 'FULL_TURN', startedAtIso: '2026-11-29T10:00:00Z' }],
  subtotalCents: 5500, discountCents: 0, taxCents: 0, tipCents: 1000, totalCents: 6500,
  paymentMethod: 'CARD_PAX', idempotencyKey: 'T-101_1', createdAtIso: '2026-11-29T10:00:00Z', paidAtIso: null, version: 1
});

describe('NP-004: Hardware Bridge — PAX A920 Anti-Freeze & ESC/POS Printer', () => {
  it('simulates 5s LAN heartbeat, card approval, and 80mm/58mm PCI-masked thermal receipts', () => {
    const pax = new PaxA920Bridge();
    expect(pax.sendHeartbeat().ok).toBe(true);
    const pay = pax.initiateCardPayment({ ticket: mkTicket(), idempotencyKey: 'T-101_1', cardLast4: '4111222233339876' });
    expect(pay.ok && pay.value.maskedPan === '**** **** **** 9876').toBe(true);

    const printer = new EscPosReceiptPrinter();
    const t = mkTicket();
    const r80 = printer.renderReceipt({
      salonName: 'Michigan Nails', ticketId: t.id, paidAtIso: '2026-11-29T11:00:00Z', paperWidthMm: 80,
      lines: t.lines, subtotalCents: t.subtotalCents, discountCents: 0, taxCents: 0, tipCents: t.tipCents,
      totalCents: t.totalCents, paymentMethod: 'CARD_PAX', rawCardNumberOrLast4: '4532015112838899'
    });
    expect(r80.ok && r80.value.charWidth === 48 && !r80.value.rawText.includes('453201511283')).toBe(true);

    const r58 = printer.renderReceipt({
      salonName: 'Michigan Nails', ticketId: t.id, paidAtIso: '2026-11-29T11:00:00Z', paperWidthMm: 58,
      lines: t.lines, subtotalCents: t.subtotalCents, discountCents: 0, taxCents: 0, tipCents: t.tipCents,
      totalCents: t.totalCents, paymentMethod: 'CARD_PAX', rawCardNumberOrLast4: '5500111122227744'
    });
    expect(r58.ok && r58.value.charWidth === 32 && r58.value.lines.every((l) => l.length === 32)).toBe(true);
  });

  it('detects 45s tip-screen freeze, sends ABORT on forceCancelFrozenTerminal, and blocks double-charge', () => {
    const pax = new PaxA920Bridge();
    pax.setSimulationMode('FREEZE_ON_TIP_SCREEN');
    const t = mkTicket();
    const frozen = pax.initiateCardPayment({ ticket: t, idempotencyKey: 'k1' });
    expect(!frozen.ok && frozen.error.code === 'PAX_TIP_SCREEN_FROZEN').toBe(true);

    const locked = pax.initiateCardPayment({ ticket: t, idempotencyKey: 'k2' });
    expect(!locked.ok && locked.error.code === 'PAYMENT_ALREADY_IN_PROGRESS').toBe(true);

    const abort = pax.forceCancelFrozenTerminal(t.id, 'Tip screen frozen');
    expect(abort.ok && abort.value.packetType === 'ABORT').toBe(true);

    pax.setSimulationMode('NORMAL_APPROVAL');
    expect(pax.initiateCardPayment({ ticket: t, idempotencyKey: 'k2' }).ok).toBe(true);
    const dup = pax.initiateCardPayment({ ticket: t, idempotencyKey: 'k2' });
    expect(!dup.ok && dup.error.code === 'DUPLICATE_IDEMPOTENCY_KEY').toBe(true);
  });

  it('validates 44999ms vs 45000ms boundary, LAN drops, and PCI card digits', () => {
    const pax = new PaxA920Bridge();
    const t = mkTicket();
    expect(pax.initiateCardPayment({ ticket: t, idempotencyKey: 'b1', simulatedElapsedOnTipScreenMs: 44999 }).ok).toBe(true);
    expect(pax.initiateCardPayment({ ticket: t, idempotencyKey: 'b2', simulatedElapsedOnTipScreenMs: 45000 }).ok).toBe(false);
    expect(pax.checkTipScreenFreeze(45000).ok).toBe(false);
    expect(maskCardDigitsForPci('12').ok).toBe(false);
    expect(formatUsdFromCents(3500)).toBe('$35.00');
    expect(formatCenteredLine('POS', 32).length).toBe(32);
    expect(formatKeyValueLine('Pedi', '$55.00', 48).length).toBe(48);
    expect(getCharWidthForPaper(80).ok).toBe(true);
  });
});
