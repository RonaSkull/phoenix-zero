/**
 * Production configuration guard (audit 2026-12-26).
 *
 * In production the app must not silently fall back to ephemeral JSON files in
 * the tmp dir: without DATABASE_URL every deploy/restart loses payment
 * intents, tenants, proofs and ledgers. Fail fast with a clear error instead.
 *
 * Escape hatch for ephemeral demos/smoke tests only:
 *   PHOENIX_ZERO_ALLOW_EPHEMERAL_STORAGE=1
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function ephemeralStorageAllowed(): boolean {
  return (process.env.PHOENIX_ZERO_ALLOW_EPHEMERAL_STORAGE || '').trim() === '1';
}

export function assertProductionConfig(): void {
  if (!isProduction()) return;
  const missing: string[] = [];
  if (!(process.env.PHOENIX_ZERO_ADMIN_TOKEN || '').trim()) missing.push('PHOENIX_ZERO_ADMIN_TOKEN');
  if (!(process.env.DATABASE_URL || '').trim() && !ephemeralStorageAllowed()) {
    missing.push('DATABASE_URL (or set PHOENIX_ZERO_ALLOW_EPHEMERAL_STORAGE=1 for an ephemeral demo)');
  }
  if (missing.length) {
    throw new Error(`Missing required production configuration: ${missing.join(', ')}`);
  }
}

/** Called on any persistence access so misconfigured production fails loudly at first use, not silently. */
export function assertPersistenceConfig(): void {
  if (!isProduction()) return;
  if ((process.env.DATABASE_URL || '').trim()) return;
  if (ephemeralStorageAllowed()) return;
  throw new Error(
    'DATABASE_URL is required in production: refusing to persist to ephemeral tmp JSON. ' +
      'Set DATABASE_URL, or PHOENIX_ZERO_ALLOW_EPHEMERAL_STORAGE=1 for an ephemeral demo.'
  );
}
