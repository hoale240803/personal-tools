/**
 * ESC/POS Thermal Receipt Printer Adapter (`escpos-printer.ts`, <= 100 lines).
 */
import { ok, err, createPosError, type Result, type PosError } from '../../modules/core/result.js';
import { POS_CONSTANTS, type Cents, type PaymentMethod, type TicketLineItem } from '../../modules/core/types.js';
import { maskCardDigitsForPci } from './pax-bridge.js';

export type ReceiptPaperWidthMm = 80 | 58;
export interface EscPosReceiptInput {
  readonly salonName: string; readonly salonPhone?: string; readonly ticketId: string; readonly paidAtIso: string;
  readonly paperWidthMm: ReceiptPaperWidthMm; readonly lines: readonly TicketLineItem[];
  readonly technicianNamesById?: Readonly<Record<string, string>>;
  readonly subtotalCents: Cents; readonly discountCents: Cents; readonly taxCents: Cents;
  readonly tipCents: Cents; readonly totalCents: Cents; readonly paymentMethod: PaymentMethod;
  readonly rawCardNumberOrLast4?: string; readonly cardBrand?: string; readonly authCode?: string;
}
export interface RenderedThermalReceipt {
  readonly ticketId: string; readonly paperWidthMm: ReceiptPaperWidthMm; readonly charWidth: number;
  readonly maskedCardPan: string | null; readonly lines: readonly string[]; readonly rawText: string; readonly escPosPayload: string;
}

export function formatUsdFromCents(cents: Cents): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(cents));
  return `${sign}$${Math.floor(abs / 100)}.${(abs % 100).toString().padStart(2, '0')}`;
}

export function getCharWidthForPaper(widthMm: ReceiptPaperWidthMm): Result<number, PosError> {
  if (widthMm === 80) return ok(POS_CONSTANTS.RECEIPT_WIDTH_80MM_CHARS);
  if (widthMm === 58) return ok(POS_CONSTANTS.RECEIPT_WIDTH_58MM_CHARS);
  return err(createPosError('UNSUPPORTED_PAPER_WIDTH', `Unsupported width: ${String(widthMm)}`, true));
}

export function formatCenteredLine(text: string, width: number): string {
  const clipped = text.trim().slice(0, width);
  const left = Math.floor((width - clipped.length) / 2);
  return `${' '.repeat(left)}${clipped}${' '.repeat(width - clipped.length - left)}`;
}

export function formatKeyValueLine(leftText: string, rightText: string, width: number): string {
  const right = rightText.trim().slice(0, width - 2);
  const left = leftText.trim().slice(0, Math.max(1, width - right.length - 1));
  return `${left}${' '.repeat(width - left.length - right.length)}${right}`;
}

export class EscPosReceiptPrinter {
  private readonly printedReceipts: RenderedThermalReceipt[] = [];

  public renderReceipt(input: EscPosReceiptInput): Result<RenderedThermalReceipt, PosError> {
    const wRes = getCharWidthForPaper(input.paperWidthMm);
    if (!wRes.ok) return wRes;
    if (!input.salonName.trim()) return err(createPosError('INVALID_SALON_NAME', 'Empty salonName', true));
    if (input.lines.length === 0) return err(createPosError('EMPTY_RECEIPT_LINES', 'Zero receipt lines', true));

    let maskedPan: string | null = null;
    if (input.paymentMethod === 'CARD_PAX' || input.rawCardNumberOrLast4) {
      const mRes = maskCardDigitsForPci(input.rawCardNumberOrLast4 ?? '');
      if (!mRes.ok) return mRes;
      maskedPan = mRes.value.maskedPan;
    }

    const w = wRes.value;
    const div = '-'.repeat(w); const eqDiv = '='.repeat(w);
    const out: string[] = [eqDiv, formatCenteredLine(input.salonName.toUpperCase(), w)];
    if (input.salonPhone?.trim()) out.push(formatCenteredLine(`TEL: ${input.salonPhone.trim()}`, w));
    out.push(formatKeyValueLine(`TICKET: ${input.ticketId}`, input.paidAtIso.slice(0, 10), w), div);

    for (const item of input.lines) {
      out.push(formatKeyValueLine(item.serviceName, formatUsdFromCents(item.priceCents), w));
      const tech = input.technicianNamesById?.[item.assignedTechId] ?? item.assignedTechId;
      out.push(formatKeyValueLine(`  Tech: ${tech}`, `[${item.assignmentType}]`, w));
    }

    out.push(
      div,
      formatKeyValueLine('SUBTOTAL', formatUsdFromCents(input.subtotalCents), w),
      formatKeyValueLine('TAX', formatUsdFromCents(input.taxCents), w),
      formatKeyValueLine('TIP', formatUsdFromCents(input.tipCents), w),
      eqDiv,
      formatKeyValueLine('TOTAL', formatUsdFromCents(input.totalCents), w),
      div,
      formatKeyValueLine('METHOD', input.paymentMethod, w)
    );
    if (maskedPan !== null) out.push(formatKeyValueLine((input.cardBrand ?? 'CARD').toUpperCase(), maskedPan, w));
    out.push(div, formatCenteredLine('THANK YOU - PLEASE VISIT AGAIN', w), eqDiv);

    const rawText = out.join('\n');
    const rendered: RenderedThermalReceipt = {
      ticketId: input.ticketId, paperWidthMm: input.paperWidthMm, charWidth: w,
      maskedCardPan: maskedPan, lines: out, rawText, escPosPayload: `\x1B@${rawText}\n\x1DVA\x00`
    };
    this.printedReceipts.push(rendered);
    return ok(rendered);
  }

  public getPrintedReceipts(): readonly RenderedThermalReceipt[] { return [...this.printedReceipts]; }
}
