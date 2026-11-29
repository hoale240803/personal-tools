/**
 * Rust-style explicit Result<T, E> pattern.
 * Eliminates unhandled exceptions and forces callers to handle errors explicitly.
 */

export interface PosError {
  readonly code: string;
  readonly message: string;
  readonly recoverable: boolean;
}

export type Result<T, E = PosError> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

/**
 * Wraps a successful value in an Ok Result.
 */
export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

/**
 * Wraps a structured PosError in an Err Result.
 */
export function err<E = PosError>(error: E): Result<never, E> {
  return { ok: false, error };
}

/**
 * Creates a standard PosError object.
 */
export function createPosError(
  code: string,
  message: string,
  recoverable = true
): PosError {
  return { code, message, recoverable };
}
