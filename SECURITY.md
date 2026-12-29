# Security Policy

## Reporting a vulnerability

Please report suspected vulnerabilities privately to the repository
owner through GitHub (Security tab → "Report a vulnerability", if
enabled, or a private message to the owner). Do not open a public issue
with exploit details, and never include real keys, tokens, or customer
data in a report. We will acknowledge and work on a fix before any
public disclosure.

## Current posture (honest summary)

- **Signatures:** hybrid Ed25519 + SPHINCS+-SHAKE-256s-robust for
  proofs; see [docs/PQC_DISCLOSURE.md](docs/PQC_DISCLOSURE.md) and
  [docs/CRYPTO_INVENTORY.md](docs/CRYPTO_INVENTORY.md).
- **Fail-closed configuration:** production refuses to boot without
  `DATABASE_URL` and `PHOENIX_ZERO_ADMIN_TOKEN`; token checks compare
  in constant time and deny when the expected token is unset.
- **Webhooks:** Stripe and NOWPayments webhooks verify HMAC signatures
  with constant-time comparison; Pix webhook uses a shared secret.
- **SSRF:** verify-by-url requires a domain allowlist in production.
- **Secrets:** never committed. `.gitignore` covers `.env*`, `*.pem`,
  `*.key`, and `keys/*.json` (public registry files excepted). The keys
  in `docs/test-vectors/` are published throwaway test keys — they sign
  nothing real, ever.
- **CI:** core tests are blocking; `npm audit` runs report-only.

## What is not claimed

- No third-party security audit or certification has been completed.
- No formal verification of the proof format or watermarking robustness
  guarantees beyond the tests in this repository.
- The `sphincs` dependency is a WASM build of SPHINCS+; it has not been
  independently audited by us. Signing is slow (~5s in WASM, measured);
  verification is fast (~8ms, measured).
- Payment flows default to sandbox providers in `render.yaml`; enabling
  real-money providers is an explicit operator decision.

Audit history and fixes: [docs/AUDIT_FIXES_2026-12-26.md](docs/AUDIT_FIXES_2026-12-26.md).
Threat model: [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md).
