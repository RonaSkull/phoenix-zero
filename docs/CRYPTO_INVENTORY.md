# Cryptographic Inventory — Phoenix Zero

Generated 2026-12-28 from a source scan (`npm run crypto:inventory`,
`scripts/crypto-inventory.mjs`) plus manual classification. Regenerate
the evidence table any time; occurrence counts are textual mentions in
source, not runtime calls. Companion: [PQC_DISCLOSURE.md](PQC_DISCLOSURE.md).

## Algorithms in use

| Algorithm | Where | Purpose | Key / signature size | Quantum risk |
|---|---|---|---|---|
| Ed25519 (RFC 8032) | `libs/phoenix-zero/src/core.ts`, stamp/verify APIs, issuer & registry signing, mobile app | Proof signatures (v1 and v2 classical leg), payload/attestation signatures | 32 B private seed, 32 B public, 64 B signature | **Broken by Shor** on a cryptographically relevant quantum computer |
| SPHINCS+-SHAKE-256s-robust (FIPS 205 family) | `libs/phoenix-zero/src/node/pq-sphincs.ts`, `hybrid.ts`, `proof-v2.ts`, watermarked stamp/verify APIs | Post-quantum proof signatures (hybrid leg) | 128 B private, 64 B public, 29,794 B signature (measured) | Hash-based; believed quantum-resistant |
| SHA-256 | core fingerprinting, proof IDs, time anchors, ledgers | Content fingerprint in every proof, identifiers, hash chaining | 32 B digest | Grover halves strength; acceptable, migratable via proof version |
| SHA-512 (HMAC) | NOWPayments webhook verification | Webhook authenticity, constant-time compared | 64 B digest | Grover halves strength; acceptable |
| SHA3-256 | `apps/web/src/lib/hardening-report.ts` (single call site) | Hardening report hash | 32 B digest | Grover halves strength; acceptable |
| HMAC-SHA256 | Stripe webhook verification | Webhook authenticity, constant-time compared | 32 B digest | Grover halves strength; acceptable |
| HMAC (shared secret) | Pix/Asaas webhook, token checks | Webhook/token authenticity | secret-dependent | Symmetric; acceptable with strong secrets |
| CSPRNG | key generation, tokens, IDs (`randomBytes`/`getRandomValues`) | Key material and unguessable identifiers | — | — |
| Constant-time comparison | `timingSafeEqual` in token/webhook checks | Prevent timing oracles | — | — |

Tenant API keys and session tokens are stored only as SHA-256 hashes
(`apps/web/src/lib/tenants.ts`), compared in constant time. The Pix/Asaas
webhook authenticates with a static header token compared in constant
time (no HMAC). `Math.random` appears only in non-cryptographic spots
(demo IDs, UI keys), never for secrets.

**Operational caveats found in the scan:**

- Legacy hybrid stamp routes default to `compat` mode (a missing PQ
  signature does not invalidate), and in `strict` mode without a
  configured PQ key they generate an **ephemeral SPHINCS+ keypair** —
  valid signature, but not anchored in the creator registry unless
  registry enforcement is on. Long-term probative value depends on
  anchoring, not just on the algorithm.
- Ed25519-only flows remain: v1 proofs, issuer attestation, registry
  signing, payment proofs, and the mobile app.
- Postgres TLS does not verify the server certificate by default
  (`rejectUnauthorized: false` in `apps/web/src/lib/pg-kv.ts`, for
  hosted-Postgres compatibility). Set `PHOENIX_ZERO_PG_SSL_STRICT=1`
  to verify and close that MITM gap.
- `sphincs` is an optional, dynamically imported dependency: an
  environment without it degrades to Ed25519-only in `compat` mode
  and fails closed in `strict` mode.

**Not found in the scan:** RSA, ECDSA/secp256k1, AES, SHA-1, MD5,
PBKDF2/scrypt/argon2, bcrypt, JWT. (The single "RSA" textual hit is a
negative test asserting an unknown algorithm is rejected.) There is no
password storage and no symmetric encryption of user data in the app;
data at rest relies on the database/hosting platform.

## Libraries

| Library | Version (declared) | Used for |
|---|---|---|
| `@noble/curves` | ^1.4.0 | Ed25519 |
| `@noble/hashes` | ^1.4.0 | SHA-256 |
| `@scure/base` | ^1.1.3 | base64url encoding (padded) |
| `sphincs` | ^3.0.4 (core optional dep, root dev dep) | SPHINCS+ WASM build, default parameter set SHAKE-256s-robust |
| `node:crypto` | Node >= 20 built-in | hashes, HMAC, CSPRNG, timingSafeEqual |

## Measured cost (2026-12-28, this repo, WASM SPHINCS+)

| Operation | Ed25519 | SPHINCS+-SHAKE-256s |
|---|---|---|
| Key generation | sub-ms (32 B seed) | ~0.4 s |
| Sign | sub-ms | ~5.1 s |
| Verify | sub-ms | ~8 ms |
| Signature size | 64 B | 29,794 B |

SPHINCS+ signing is randomized (two signatures over the same message
differ) and slow in WASM; verification is fast. Operational consequence:
stamp paths that sign with SPHINCS+ must budget seconds, while public
verification stays cheap. A native module is the obvious optimization
and is tracked in the disclosure.

## Key management

- Signing keys come from environment variables
  (`PHOENIX_ZERO_PRIVATE_KEY_B64URL`, `PHOENIX_ZERO_PQ_*_B64URL`,
  issuer/registry keys) with a legacy fallback to gitignored
  `keys/*.json` files for local development. Production deploys must
  set the env vars (`render.yaml` declares them `sync: false`).
- Public registry artifacts in `keys/` (creator registry, its
  signature, transparency log, fraud watchlist) are intentionally
  tracked; private keys never are (`.gitignore`: `*.pem`, `*.key`,
  `keys/*.json` with public-file exceptions).
- Published test-vector keys in `docs/test-vectors/` are throwaway and
  sign nothing real.
- No HSM/KMS integration yet; keys live in the host's secret store.

## Algorithm agility

Proof v2 (`libs/phoenix-zero/src/algorithms.ts`) tags every signature
with a registry identifier (`ed25519`, `sphincs-plus-shake-256s`;
legacy `sphincs` is aliased). Adding a scheme = one registry entry +
signer/verifier; retiring one = mark `deprecated` for signing while
keeping verification. Verifiers fail closed on unknown identifiers and
can require a checked post-quantum signature. v1 proofs remain
verifiable and are rejected under post-quantum-required policy.

## Evidence table (source scan)

Scanned 280 source files under: apps/web/src, apps/mobile, libs/phoenix-zero/src, scripts

| Primitive | Occurrences | Files | Example files |
|---|---:|---:|---|
| Ed25519 | 113 | 35 | apps/mobile/App.tsx<br>apps/web/src/app/api/live-stream/route.ts<br>apps/web/src/app/api/phoenix-zero/stamp-audio-watermarked/route.ts |
| SPHINCS+ | 140 | 22 | apps/web/src/app/.well-known/ai-service.json/route.ts<br>apps/web/src/app/api/live-stream/route.ts<br>apps/web/src/app/api/phoenix-zero/stamp-audio-watermarked/route.ts |
| SHA-256 | 218 | 52 | apps/web/src/app/.well-known/ai-service.json/route.ts<br>apps/web/src/app/api/admin/fallback-paid/route.ts<br>apps/web/src/app/api/agents/[agentId]/execute/route.ts |
| SHA-512 | 7 | 3 | apps/web/src/app/api/webhooks/nowpayments/route.ts<br>apps/web/src/app/enterprise-demo/page.tsx<br>scripts/external-agent-client.ts |
| SHA-1 | 0 | 0 | — |
| MD5 | 0 | 0 | — |
| HMAC | 10 | 5 | apps/web/src/app/api/webhooks/nowpayments/route.ts<br>apps/web/src/app/api/webhooks/stripe/route.ts<br>apps/web/src/app/enterprise-demo/page.tsx |
| AES | 0 | 0 | — |
| RSA | 1 | 1 | scripts/phoenix-zero-test.ts |
| ECDSA / secp256k1 | 0 | 0 | — |
| PBKDF2 / scrypt / argon2 | 0 | 0 | — |
| bcrypt | 0 | 0 | — |
| JWT | 0 | 0 | — |
| CSPRNG (randomBytes/getRandomValues) | 89 | 29 | apps/mobile/App.tsx<br>apps/web/src/app/api/admin/fallback-paid/route.ts<br>apps/web/src/app/api/live-stream/route.ts |
| timingSafeEqual | 11 | 5 | apps/web/src/app/api/live-stream/route.ts<br>apps/web/src/app/api/webhooks/nowpayments/route.ts<br>apps/web/src/app/api/webhooks/stripe/route.ts |
| createHash (node:crypto) | 30 | 14 | apps/web/src/app/api/admin/fallback-paid/route.ts<br>apps/web/src/app/api/agents/[agentId]/execute/route.ts<br>apps/web/src/app/api/demo-request/route.ts |
| WebCrypto subtle | 2 | 2 | apps/web/src/app/creator/panel/page.tsx<br>apps/web/src/app/live-stream/page.tsx |

