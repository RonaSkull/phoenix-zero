# Post-Quantum Disclosure — Phoenix Zero

One page, updated 2026-12-28. Written in the spirit of the AI/quantum
vulnerability disclosure that South Korea's FSC plan (2026-12-28) will
weigh in listing reviews from H2 2027. Full evidence:
[CRYPTO_INVENTORY.md](CRYPTO_INVENTORY.md). Verify our signatures
yourself: `node scripts/verify-test-vectors.mjs`.

## Exposure

- **Classical signatures in use:** Ed25519 signs proofs, payloads, and
  registry/issuer attestations. Ed25519 is broken by Shor's algorithm on
  a cryptographically relevant quantum computer. Any proof relying on
  Ed25519 alone must be treated as forgeable in that future.
- **Hash functions:** SHA-256 fingerprints content; SHA-512 appears in
  webhook HMACs. Grover's algorithm halves their effective strength;
  both remain acceptable for current use, and fingerprints can migrate
  with the proof format.
- **No RSA, ECDSA, DH, AES, JWT, or password hashing** was found in the
  source scan (see inventory). Transport security (TLS) is provided by
  the hosting platform and is not yet post-quantum — that exposure is
  the platform's migration, tracked below.

## What is already post-quantum

- **SPHINCS+-SHAKE-256s-robust** (hash-based, FIPS 205 family) via the
  `sphincs` package: 64-byte public keys, 128-byte private keys,
  29,794-byte signatures (measured). Hybrid stamp/verify flows already
  produce and check SPHINCS+ signatures alongside Ed25519.
- **Proof format v2 (2026-12-28):** algorithm-tagged signature lists
  with a registry (`libs/phoenix-zero/src/algorithms.ts`). A proof can
  carry Ed25519 + SPHINCS+ over identical payload bytes; verifiers can
  require a checked post-quantum signature and fail closed on unknown
  algorithms. v1 (Ed25519-only) proofs remain verifiable and are
  explicitly rejected under a post-quantum-required policy.
- **Public test vectors** for Ed25519, SPHINCS+, v1, and hybrid v2
  proofs, verifiable with an independent script.

## Known gaps and dates

| Gap | Plan | Target |
|---|---|---|
| Stamp routes still issue v1/hybrid-legacy proofs, not v2; legacy hybrid defaults to `compat` and can sign with an ephemeral, unanchored PQ key | Migrate stamp/verify APIs to v2 hybrid by default, anchored keys only | Before any external listing review; internal target Q2 2027 |
| Postgres TLS certificate not verified by default | `PHOENIX_ZERO_PG_SSL_STRICT=1` once the provider CA chain verifies | Operator decision, available now |
| SPHINCS+ signing ~5s in WASM (measured) | Evaluate native/FIPS-validated module; cache nothing secret | Q2 2027 |
| TLS not post-quantum | Follow hosting platform's PQC TLS rollout | Platform-dependent, monitor quarterly |
| No third-party audit/certification | Commission external review of proof format + key handling | Before claiming compliance anywhere |
| Long-lived v1 proofs | Re-stamp/re-anchor high-value proofs as v2 hybrid | On request; tooling exists in core |

## Bottom line

Phoenix Zero's core attestation can already be post-quantum end to end
(hybrid v2 proof + independent verification). The remaining work is
migration of the production stamp paths and external audit — not new
cryptography. Nothing in this document is a certification claim.
