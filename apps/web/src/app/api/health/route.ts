export const runtime = 'nodejs';
// Health must reflect the running process, not build-time prerendering.
export const dynamic = 'force-dynamic';

function env(name: string): string {
  return String(process.env[name] || '').trim();
}

function jsonUtf8Headers(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    ...extra
  };
}

export async function GET() {
  const commit = env('RENDER_GIT_COMMIT') || env('GIT_COMMIT') || env('VERCEL_GIT_COMMIT_SHA');
  const service = env('RENDER_SERVICE_NAME') || env('RENDER_SERVICE_ID');
  // Presence-only readiness signals (never values), so a deploy that boots
  // without its database or signing keys is visible instead of silently
  // "healthy". HTTP stays 200: this is the platform health check, and the
  // production guard already refuses to boot without the critical vars.
  const checks = {
    databaseConfigured: Boolean(env('DATABASE_URL')),
    adminTokenConfigured: Boolean(env('PHOENIX_ZERO_ADMIN_TOKEN')),
    ed25519SigningKeyConfigured: Boolean(env('PHOENIX_ZERO_PRIVATE_KEY_B64URL')),
    sphincsSigningKeyConfigured: Boolean(env('PHOENIX_ZERO_PQ_PRIVATE_KEY_B64URL'))
  };
  const degraded = Object.entries(checks)
    .filter(([, ok]) => !ok)
    .map(([name]) => name);
  return Response.json(
    {
      ok: true,
      ts: new Date().toISOString(),
      commit: commit || null,
      service: service || null,
      checks,
      degraded
    },
    {
      status: 200,
      headers: jsonUtf8Headers({ 'Cache-Control': 'no-store' })
    }
  );
}
