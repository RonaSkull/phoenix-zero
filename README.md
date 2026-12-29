# Phoenix Zero

**Verifiable authenticity for media, with post-quantum signatures — and a
pay-per-execution layer so AI agents can buy that verification on demand.**

Phoenix Zero stamps video, image, and audio with a cryptographic proof
(content fingerprint + signature, optionally embedded as a watermark).
Anyone can verify a copy later, off-platform, without trusting Phoenix
Zero's word for it: the proof format, the algorithm registry, and public
test vectors are in this repository.

Authentication is not the product by itself. It is the trigger for
contextual pricing and predictable financial flow: agents execute only
after confirmed payment (Pix/Asaas, Stripe, or crypto via NOWPayments)
and receive a public, verifiable proof of execution in return.

## Why post-quantum, why now

Classical signatures (Ed25519, ECDSA, RSA) fall to a cryptographically
relevant quantum computer. Regulators have started putting dates on
this: South Korea's FSC presented a post-quantum migration plan for
banks and crypto exchanges on 2026-12-28, with AI/quantum vulnerability
assessment weighing into listing reviews from H2 2027. Phoenix Zero
already signs hybrid — **Ed25519 + SPHINCS+** (hash-based, FIPS 205
family) — so proofs issued today remain verifiable in a post-quantum
world. See [docs/PQC_DISCLOSURE.md](docs/PQC_DISCLOSURE.md) for the
one-page disclosure and [docs/CRYPTO_INVENTORY.md](docs/CRYPTO_INVENTORY.md)
for the full inventory.

## Quickstart (no secrets needed)

Requires Node.js >= 20.

```bash
npm ci
npm --prefix ./apps/web ci
npm run build:core     # build @phoenix-zero/core
npm run test:core      # 20 assertion groups, offline, ephemeral keys
npm run test:vectors   # verify the published test vectors independently
npm run build:web      # build the Next.js app
```

Run the web app locally:

```bash
npm run dev:web        # http://localhost:3000
```

Production boot requires `DATABASE_URL` and `PHOENIX_ZERO_ADMIN_TOKEN`
and fails fast without them — by design. See [.env.example](.env.example)
for every variable the code reads, grouped and commented.

## Verify us without trusting us

```bash
node scripts/verify-test-vectors.mjs
```

This checks the published vectors in
[docs/test-vectors/phoenix-zero-vectors.json](docs/test-vectors/phoenix-zero-vectors.json)
using only Node's built-in crypto and the public `sphincs` package —
no Phoenix Zero code. It covers Ed25519, SPHINCS+, a v1 proof, and a
hybrid v2 proof, including tamper rejection.

## Repository map

| Path | What it is |
|---|---|
| `libs/phoenix-zero` | `@phoenix-zero/core`: proofs, algorithm registry, watermarking, hybrid signatures |
| `apps/web` | Next.js app: stamp/verify APIs, Pay-Per-Execution, payments, admin |
| `apps/mobile` | Expo/React Native client |
| `scripts` | Keygen, stamp/verify CLIs, tests, benchmarks, test-vector tooling |
| `docs` | Architecture, runbooks, security, PQC disclosure, test vectors |
| `keys` | Public creator registry files (private keys are gitignored, never commit them) |

## Proof format and algorithm agility

- **v1 proofs** carry a single Ed25519 signature and remain verifiable
  forever (`verifyPhoenixZeroProof`).
- **v2 proofs** carry a list of algorithm-tagged signatures
  (`ed25519`, `sphincs-plus-shake-256s`), so schemes can rotate without
  invalidating issued proofs. Verification is fail-closed on unknown
  algorithms and can require a checked post-quantum signature
  (`policy.requirePostQuantum`).
- The registry lives in `libs/phoenix-zero/src/algorithms.ts`;
  hybrid creation/verification in `libs/phoenix-zero/src/node/proof-v2.ts`.

## Deployment (Render)

`render.yaml` describes the web service (Node 20, health check at
`/api/health`). Secrets are `sync: false` — set them in the Render
dashboard, never in the repo. Required: `DATABASE_URL` (Postgres),
`PHOENIX_ZERO_ADMIN_TOKEN` (generated), and the signing keys
(`PHOENIX_ZERO_PRIVATE_KEY_B64URL`, `PHOENIX_ZERO_PQ_PRIVATE_KEY_B64URL`,
`PHOENIX_ZERO_PQ_PUBLIC_KEY_B64URL`; generate with `npm run keygen` and
`npm run pq:keygen`). Without signing keys the stamp flows have nothing
to sign with on a fresh deploy. `/api/health` reports presence-only
readiness checks (`checks` / `degraded`) so a misconfigured deploy is
visible. Payment providers are feature-gated by their API keys; the
checked-in defaults are sandbox (Asaas) — switch deliberately for real
money.

## Security

See [SECURITY.md](SECURITY.md) for reporting and the current security
posture, including what is *not* claimed. Audit history:
[docs/AUDIT_FIXES_2026-12-26.md](docs/AUDIT_FIXES_2026-12-26.md).

## Status and license

Actively developed; interfaces may change before a 1.0 release. No
license file is included yet — all rights reserved by the owner until
one is added. For evaluation or licensing, contact the repository owner.
