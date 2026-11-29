/**
 * Helper utilities for Offline-First Local WAL Storage & Outbox Sync Queue (<= 100 lines).
 */
import fs from 'node:fs';
import path from 'node:path';
import { ok, err, createPosError, type Result, type PosError } from '../modules/core/result.js';
import type { Cents, Technician, Ticket, ServiceItem } from '../modules/core/types.js';

export const STORAGE_CONSTANTS = { SNAPSHOT_TMP_SUFFIX: '.tmp', WAL_ENCODING: 'utf-8', INITIAL_RECORD_VERSION: 1 } as const;

export interface GiftCardRecord {
  readonly id: string; readonly qrCode: string; readonly balanceCents: Cents;
  readonly initialBalanceCents: Cents; readonly isActive: boolean; readonly issuedAtIso: string; readonly version: number;
}
export interface CustomerRecord {
  readonly id: string; readonly name: string; readonly phone: string;
  readonly lifetimeSpendCents: Cents; readonly rewardBalanceCents: Cents; readonly updatedAtIso: string;
}
export type OutboxEventType = 'CLOUD_BACKUP' | 'SMS_REMINDER';
export type OutboxEventStatus = 'PENDING' | 'DELIVERED';
export interface OutboxEventRecord {
  readonly idempotencyKey: string; readonly eventType: OutboxEventType; readonly payload: Readonly<Record<string, unknown>>;
  readonly status: OutboxEventStatus; readonly attemptCount: number; readonly createdAtIso: string;
  readonly deliveredAtIso: string | null; readonly lastError: string | null;
}
export type WalEntry =
  | { readonly seq: number; readonly timestampIso: string; readonly action: 'UPSERT_TECHNICIAN'; readonly entityId: string; readonly record: Technician }
  | { readonly seq: number; readonly timestampIso: string; readonly action: 'UPSERT_SERVICE'; readonly entityId: string; readonly record: ServiceItem }
  | { readonly seq: number; readonly timestampIso: string; readonly action: 'UPSERT_TICKET'; readonly entityId: string; readonly record: Ticket }
  | { readonly seq: number; readonly timestampIso: string; readonly action: 'UPSERT_CUSTOMER'; readonly entityId: string; readonly record: CustomerRecord }
  | { readonly seq: number; readonly timestampIso: string; readonly action: 'UPSERT_GIFT_CARD'; readonly entityId: string; readonly record: GiftCardRecord }
  | { readonly seq: number; readonly timestampIso: string; readonly action: 'UPSERT_OUTBOX_EVENT'; readonly entityId: string; readonly record: OutboxEventRecord };

export interface StorageSnapshotData {
  readonly lastWalSeq: number; readonly updatedAtIso: string;
  readonly technicians: readonly Technician[]; readonly services: readonly ServiceItem[];
  readonly tickets: readonly Ticket[]; readonly customers: readonly CustomerRecord[];
  readonly giftCards: readonly GiftCardRecord[]; readonly outboxEvents: readonly OutboxEventRecord[];
}
export interface InMemoryCollections {
  readonly technicians: Map<string, Technician>; readonly services: Map<string, ServiceItem>;
  readonly tickets: Map<string, Ticket>; readonly customers: Map<string, CustomerRecord>;
  readonly giftCards: Map<string, GiftCardRecord>; readonly outboxEvents: Map<string, OutboxEventRecord>;
}

export function validateNextVersion(cur: number | undefined, exp: number | undefined, entity: string, id: string): Result<number, PosError> {
  if (cur === undefined) {
    if (exp !== undefined && exp !== 1) return err(createPosError('CONCURRENT_MODIFICATION', `${entity} '${id}' missing`, true));
    return ok(1);
  }
  if (exp === undefined || cur !== exp) return err(createPosError('CONCURRENT_MODIFICATION', `${entity} '${id}' version mismatch`, true));
  return ok(cur + 1);
}

export function formatWalLine(entry: WalEntry): string { return `${JSON.stringify(entry)}\n`; }

export function appendWalEntryToFile(walPath: string, entry: WalEntry): Result<void, PosError> {
  try {
    fs.mkdirSync(path.dirname(walPath), { recursive: true });
    fs.appendFileSync(walPath, formatWalLine(entry), 'utf-8');
    return ok(undefined);
  } catch (e) { return err(createPosError('WAL_APPEND_FAILED', String(e), false)); }
}

export function parseWalLines(rawContent: string): Result<WalEntry[], PosError> {
  const entries: WalEntry[] = [];
  for (const line of rawContent.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try { entries.push(JSON.parse(line.trim()) as WalEntry); }
    catch (e) { return err(createPosError('WAL_PARSE_CORRUPTED', String(e), false)); }
  }
  return ok(entries);
}

export function writeSnapshotAtomically(snapshotPath: string, serializedJson: string): Result<void, PosError> {
  const tmpPath = `${snapshotPath}.tmp`;
  try {
    fs.mkdirSync(path.dirname(snapshotPath), { recursive: true });
    fs.writeFileSync(tmpPath, serializedJson, 'utf-8');
    fs.renameSync(tmpPath, snapshotPath);
    return ok(undefined);
  } catch (e) { return err(createPosError('SNAPSHOT_ATOMIC_WRITE_FAILED', String(e), false)); }
}

export function readSnapshotFile(snapshotPath: string): Result<StorageSnapshotData | null, PosError> {
  if (!fs.existsSync(snapshotPath)) return ok(null);
  try { return ok(JSON.parse(fs.readFileSync(snapshotPath, 'utf-8')) as StorageSnapshotData); }
  catch (e) { return err(createPosError('SNAPSHOT_READ_FAILED', String(e), false)); }
}

export function applyWalToCollections(c: InMemoryCollections, entry: WalEntry): void {
  if (entry.action === 'UPSERT_TECHNICIAN') c.technicians.set(entry.entityId, entry.record);
  else if (entry.action === 'UPSERT_SERVICE') c.services.set(entry.entityId, entry.record);
  else if (entry.action === 'UPSERT_TICKET') c.tickets.set(entry.entityId, entry.record);
  else if (entry.action === 'UPSERT_CUSTOMER') c.customers.set(entry.entityId, entry.record);
  else if (entry.action === 'UPSERT_GIFT_CARD') c.giftCards.set(entry.entityId, entry.record);
  else if (entry.action === 'UPSERT_OUTBOX_EVENT') c.outboxEvents.set(entry.entityId, entry.record);
}
