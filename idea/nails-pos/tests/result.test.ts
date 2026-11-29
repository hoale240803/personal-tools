import { describe, it, expect } from 'vitest';
import { ok, err, createPosError } from '../src/modules/core/result.js';
import { POS_CONSTANTS } from '../src/modules/core/types.js';

describe('Rust-Style Result<T, PosError> & Core POS Constants', () => {
  it('wraps successful values in ok()', () => {
    const res = ok(3500);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value).toBe(3500);
    }
  });

  it('wraps domain failures in err() without throwing exceptions', () => {
    const posErr = createPosError('PAX_FROZEN_TIMEOUT', 'Terminal froze on tip screen', true);
    const res = err(posErr);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('PAX_FROZEN_TIMEOUT');
      expect(res.error.recoverable).toBe(true);
    }
  });

  it('enforces integer cents and basis points constants', () => {
    expect(POS_CONSTANTS.DEFAULT_TURN_THRESHOLD_CENTS).toBe(3500);
    expect(POS_CONSTANTS.DEFAULT_TECH_COMMISSION_BPS + POS_CONSTANTS.DEFAULT_SALON_COMMISSION_BPS).toBe(
      POS_CONSTANTS.BPS_DIVISOR
    );
    expect(POS_CONSTANTS.US_1099_TAX_LEGAL_DISCLAIMER).toContain('1099/W-2');
  });
});
