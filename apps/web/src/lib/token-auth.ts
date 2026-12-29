import { timingSafeEqual } from 'node:crypto';

/** Constant-time token comparison. Returns false on length mismatch without leaking via early exit on content. */
export function tokensMatch(got: string, expected: string): boolean {
  const a = Buffer.from(got, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) {
    // Still run a comparison to avoid a trivial length-based timing oracle.
    timingSafeEqual(b, b);
    return false;
  }
  return timingSafeEqual(a, b);
}

export type TokenCheck = { ok: true } | { ok: false; status: number; reason: string };

/**
 * Fail-closed token check: if the env token is not configured the request is
 * rejected (never allowed). `missingStatus` lets admin routes surface a 500
 * misconfiguration while public routes answer a plain 401.
 */
export function checkEnvToken(
  req: Request,
  envName: string,
  headerName: string,
  missingStatus = 401
): TokenCheck {
  const token = (process.env[envName] || '').trim();
  if (!token) {
    return { ok: false, status: missingStatus, reason: missingStatus === 401 ? 'Unauthorized' : `Missing ${envName}` };
  }
  const got = (req.headers.get(headerName) || '').trim();
  if (!got || !tokensMatch(got, token)) return { ok: false, status: 401, reason: 'Unauthorized' };
  return { ok: true };
}
