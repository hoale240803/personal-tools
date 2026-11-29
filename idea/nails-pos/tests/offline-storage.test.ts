import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { OfflineStorage, type GiftCardRecord } from '../src/db/offline-storage.js';
import { formatWalLine, validateNextVersion, writeSnapshotAtomically, type WalEntry } from '../src/db/offline-storage-helper.js';
import { ok, err, createPosError } from '../src/modules/core/result.js';
import type { Technician, Ticket } from '../src/modules/core/types.js';

const mkTech = (overrides: Partial<Technician> = {}): Technician => ({
  id: 'tech-1', name: 'Hannah', phone: '7145550101', skills: ['PEDICURE'], commissionBps: 6000,
  status: 'AVAILABLE', clockInTimeIso: '2026-11-29T09:00:00Z', clockInOrder: 1, fullTurnCount: 0,
  bonusTurnCount: 0, requestCount: 0, estimatedAvailableAtIso: null, version: 1, ...overrides
});
const mkTicket = (overrides: Partial<Ticket> = {}): Ticket => ({
  id: 't-100', customerId: 'c-1', status: 'OPEN', lines: [], subtotalCents: 4500, discountCents: 0,
  taxCents: 0, tipCents: 900, totalCents: 5400, paymentMethod: null, idempotencyKey: 't-100_1',
  createdAtIso: '2026-11-29T09:15:00Z', paidAtIso: null, version: 1, ...overrides
});
const mkGc = (overrides: Partial<GiftCardRecord> = {}): GiftCardRecord => ({
  id: 'gc-1', qrCode: 'QR-1', balanceCents: 5000, initialBalanceCents: 5000, isActive: true,
  issuedAtIso: '2026-11-29T08:00:00Z', version: 1, ...overrides
});

describe('NP-003: Offline-First Local WAL Storage & Outbox Sync Queue', () => {
  let tempDir: string; let snapshotPath: string; let walPath: string;
  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pos-wal-'));
    snapshotPath = path.join(tempDir, 'snap.json'); walPath = path.join(tempDir, 'wal.jsonl');
  });
  afterEach(() => { if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true }); });

  it('persists WAL + atomic snapshot offline and enforces Optimistic Locking', () => {
    const db = new OfflineStorage({ snapshotPath, walPath });
    expect(db.initialize().ok).toBe(true);
    expect(db.upsertTechnician(mkTech()).ok).toBe(true);
    expect(db.upsertTicket(mkTicket()).ok).toBe(true);
    expect(db.upsertGiftCard(mkGc()).ok).toBe(true);
    expect(fs.existsSync(walPath) && fs.existsSync(snapshotPath)).toBe(true);

    const v2 = db.upsertTechnician(mkTech({ fullTurnCount: 1 }), 1);
    expect(v2.ok && v2.value.version === 2).toBe(true);
    const stale = db.upsertTechnician(mkTech({ status: 'BUSY' }), 1);
    expect(!stale.ok && stale.error.code === 'CONCURRENT_MODIFICATION').toBe(true);

    const staleTicket = db.upsertTicket(mkTicket({ status: 'PAID' }), 99);
    expect(!staleTicket.ok && staleTicket.error.code === 'CONCURRENT_MODIFICATION').toBe(true);
    const staleGc = db.upsertGiftCard(mkGc({ balanceCents: 2000 }), 99);
    expect(!staleGc.ok && staleGc.error.code === 'CONCURRENT_MODIFICATION').toBe(true);
  });

  it('queues and replays outbox events idempotently with retry on network drop', async () => {
    const db = new OfflineStorage({ snapshotPath, walPath });
    db.initialize();
    expect(db.enqueueOutboxEvent({ idempotencyKey: 'k1', eventType: 'SMS_REMINDER', payload: {} }).ok).toBe(true);
    expect(db.enqueueOutboxEvent({ idempotencyKey: 'k2', eventType: 'CLOUD_BACKUP', payload: {} }).ok).toBe(true);

    const r1 = await db.replayOutbox(async (e) => e.idempotencyKey === 'k2' ? err(createPosError('OFFLINE', 'Drop', true)) : ok(undefined));
    expect(r1.ok && r1.value.deliveredCount === 1 && r1.value.failedCount === 1).toBe(true);

    const r2 = await db.replayOutbox(async () => ok(undefined));
    expect(r2.ok && r2.value.deliveredCount === 1 && r2.value.remainingPendingCount === 0).toBe(true);
  });

  it('recovers unwritten WAL entries after crash and rejects invalid inputs', () => {
    const db = new OfflineStorage({ snapshotPath, walPath });
    db.initialize(); db.saveSnapshot();
    const entry: WalEntry = { seq: 50, timestampIso: '2026-11-29T12:00:00Z', action: 'UPSERT_TECHNICIAN', entityId: 't-9', record: mkTech({ id: 't-9', name: 'Linda' }) };
    fs.appendFileSync(walPath, formatWalLine(entry), 'utf-8');

    const recovered = new OfflineStorage({ snapshotPath, walPath });
    expect(recovered.initialize().ok && recovered.getTechnician('t-9')?.name === 'Linda').toBe(true);
    expect(recovered.upsertGiftCard(mkGc({ balanceCents: -10 })).ok).toBe(false);
    expect(recovered.enqueueOutboxEvent({ idempotencyKey: ' ', eventType: 'SMS_REMINDER', payload: {} }).ok).toBe(false);
    expect(validateNextVersion(1, 1, 'Tech', '1').ok).toBe(true);
    expect(writeSnapshotAtomically(path.join(tempDir, 'sub', 'a.json'), '{"ok":true}').ok).toBe(true);
  });
});
