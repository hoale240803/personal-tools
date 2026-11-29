import fs from 'node:fs';
import { ok, err, createPosError, type Result, type PosError } from '../modules/core/result.js';
import type { Technician, Ticket } from '../modules/core/types.js';
import {
  appendWalEntryToFile, applyWalToCollections, parseWalLines, readSnapshotFile,
  validateNextVersion, writeSnapshotAtomically,
  type CustomerRecord, type GiftCardRecord, type InMemoryCollections,
  type OutboxEventRecord, type OutboxEventType, type StorageSnapshotData, type WalEntry
} from './offline-storage-helper.js';

export type { CustomerRecord, GiftCardRecord, OutboxEventRecord, OutboxEventType, StorageSnapshotData, WalEntry };
export interface OfflineStorageConfig { readonly snapshotPath: string; readonly walPath: string; }
export interface EnqueueOutboxInput { readonly idempotencyKey: string; readonly eventType: OutboxEventType; readonly payload: Readonly<Record<string, unknown>>; readonly createdAtIso?: string; }
export interface OutboxReplayReport { readonly deliveredCount: number; readonly failedCount: number; readonly remainingPendingCount: number; }
export type OutboxDispatcher = (event: OutboxEventRecord) => Promise<Result<void, PosError>>;

export class OfflineStorage {
  private readonly snapshotPath: string; private readonly walPath: string; private walSeq = 0;
  private readonly state: InMemoryCollections = { technicians: new Map(), services: new Map(), tickets: new Map(), customers: new Map(), giftCards: new Map(), outboxEvents: new Map() };

  public constructor(config: OfflineStorageConfig) { this.snapshotPath = config.snapshotPath; this.walPath = config.walPath; }

  public initialize(): Result<void, PosError> {
    const snapRes = readSnapshotFile(this.snapshotPath);
    if (!snapRes.ok) return snapRes;
    if (snapRes.value !== null) {
      this.walSeq = snapRes.value.lastWalSeq;
      for (const i of snapRes.value.technicians) this.state.technicians.set(i.id, i);
      for (const i of snapRes.value.tickets) this.state.tickets.set(i.id, i);
      for (const i of snapRes.value.giftCards) this.state.giftCards.set(i.id, i);
      for (const i of snapRes.value.outboxEvents) this.state.outboxEvents.set(i.idempotencyKey, i);
    }
    if (!fs.existsSync(this.walPath)) return ok(undefined);
    const walRes = parseWalLines(fs.readFileSync(this.walPath, 'utf-8'));
    if (!walRes.ok) return walRes;
    for (const entry of walRes.value) { if (entry.seq > this.walSeq) { applyWalToCollections(this.state, entry); this.walSeq = entry.seq; } }
    return ok(undefined);
  }

  public upsertTechnician(tech: Technician, expectedVersion?: number): Result<Technician, PosError> {
    const vRes = validateNextVersion(this.state.technicians.get(tech.id)?.version, expectedVersion, 'Technician', tech.id);
    if (!vRes.ok) return vRes;
    const record: Technician = { ...tech, version: vRes.value };
    return this.commit({ seq: this.walSeq + 1, timestampIso: new Date().toISOString(), action: 'UPSERT_TECHNICIAN', entityId: record.id, record }, record);
  }

  public upsertTicket(ticket: Ticket, expectedVersion?: number): Result<Ticket, PosError> {
    const vRes = validateNextVersion(this.state.tickets.get(ticket.id)?.version, expectedVersion, 'Ticket', ticket.id);
    if (!vRes.ok) return vRes;
    const record: Ticket = { ...ticket, version: vRes.value };
    return this.commit({ seq: this.walSeq + 1, timestampIso: new Date().toISOString(), action: 'UPSERT_TICKET', entityId: record.id, record }, record);
  }

  public upsertGiftCard(gc: GiftCardRecord, expectedVersion?: number): Result<GiftCardRecord, PosError> {
    if (gc.balanceCents < 0 || gc.initialBalanceCents < 0) return err(createPosError('INVALID_GIFT_CARD_BALANCE', 'Negative balance', true));
    const vRes = validateNextVersion(this.state.giftCards.get(gc.id)?.version, expectedVersion, 'GiftCard', gc.id);
    if (!vRes.ok) return vRes;
    const record: GiftCardRecord = { ...gc, version: vRes.value };
    return this.commit({ seq: this.walSeq + 1, timestampIso: new Date().toISOString(), action: 'UPSERT_GIFT_CARD', entityId: record.id, record }, record);
  }

  public enqueueOutboxEvent(input: EnqueueOutboxInput): Result<OutboxEventRecord, PosError> {
    const key = input.idempotencyKey.trim();
    if (!key) return err(createPosError('INVALID_IDEMPOTENCY_KEY', 'Empty idempotencyKey', true));
    const existing = this.state.outboxEvents.get(key);
    if (existing) return ok(existing);
    const record: OutboxEventRecord = { idempotencyKey: key, eventType: input.eventType, payload: input.payload, status: 'PENDING', attemptCount: 0, createdAtIso: input.createdAtIso ?? new Date().toISOString(), deliveredAtIso: null, lastError: null };
    return this.commit({ seq: this.walSeq + 1, timestampIso: new Date().toISOString(), action: 'UPSERT_OUTBOX_EVENT', entityId: key, record }, record);
  }

  public async replayOutbox(dispatcher: OutboxDispatcher): Promise<Result<OutboxReplayReport, PosError>> {
    let deliveredCount = 0; let failedCount = 0;
    for (const evt of this.listPendingOutboxEvents()) {
      const res = await dispatcher(evt);
      const record: OutboxEventRecord = res.ok
        ? { ...evt, status: 'DELIVERED', attemptCount: evt.attemptCount + 1, deliveredAtIso: new Date().toISOString(), lastError: null }
        : { ...evt, status: 'PENDING', attemptCount: evt.attemptCount + 1, lastError: `${res.error.code}: ${res.error.message}` };
      const cRes = this.commit({ seq: this.walSeq + 1, timestampIso: new Date().toISOString(), action: 'UPSERT_OUTBOX_EVENT', entityId: record.idempotencyKey, record }, record);
      if (!cRes.ok) return cRes;
      if (res.ok) deliveredCount++; else failedCount++;
    }
    return ok({ deliveredCount, failedCount, remainingPendingCount: this.listPendingOutboxEvents().length });
  }

  public saveSnapshot(): Result<void, PosError> {
    return writeSnapshotAtomically(this.snapshotPath, JSON.stringify({ lastWalSeq: this.walSeq, updatedAtIso: new Date().toISOString(), technicians: [...this.state.technicians.values()], services: [...this.state.services.values()], tickets: [...this.state.tickets.values()], customers: [...this.state.customers.values()], giftCards: [...this.state.giftCards.values()], outboxEvents: [...this.state.outboxEvents.values()] }));
  }

  public getTechnician(id: string): Technician | undefined { return this.state.technicians.get(id); }
  public listPendingOutboxEvents(): OutboxEventRecord[] { return [...this.state.outboxEvents.values()].filter((e) => e.status === 'PENDING'); }

  private commit<T>(entry: WalEntry, value: T): Result<T, PosError> {
    const wRes = appendWalEntryToFile(this.walPath, entry);
    if (!wRes.ok) return wRes;
    applyWalToCollections(this.state, entry); this.walSeq = entry.seq;
    const sRes = this.saveSnapshot();
    return sRes.ok ? ok(value) : sRes;
  }
}