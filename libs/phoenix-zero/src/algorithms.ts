import { utf8ToBytes } from '@noble/hashes/utils';

import {
  base64UrlToBytes,
  bytesToBase64Url,
  phoenixZeroStableStringify,
  sha256B64Url,
  signPhoenixZeroPayload,
  verifyPhoenixZeroPayloadSignature,
  verifyPhoenixZeroProof,
  type PhoenixZeroFeatures,
  type PhoenixZeroKeyPair,
  type PhoenixZeroProof
} from './core';

/**
 * Algorithm agility for Phoenix Zero proofs.
 *
 * Proof format v1 (legacy, still verifiable forever) carries a single
 * Ed25519 signature in fixed fields. Proof format v2 carries a list of
 * signatures, each tagged with an algorithm identifier from the registry
 * below, so a new scheme can be added (and an old one retired for signing)
 * without invalidating proofs that were already issued.
 *
 * Verification is fail-closed: an unknown algorithm identifier, an empty
 * signature list, or a signature that does not verify makes the whole
 * proof invalid. Callers can additionally require that at least one
 * post-quantum signature was actually checked (`requirePostQuantum`).
 */

export type PhoenixZeroSignatureAlgId = 'ed25519' | 'sphincs-plus-shake-256s';

export type PhoenixZeroAlgorithmStatus = 'current' | 'legacy' | 'deprecated';

export type PhoenixZeroAlgorithmDescriptor = {
  id: PhoenixZeroSignatureAlgId;
  name: string;
  kind: 'signature';
  /** True when the scheme is believed to resist a cryptographically relevant quantum computer. */
  quantumResistant: boolean;
  publicKeyBytes: number;
  privateKeyBytes: number;
  signatureBytes: number;
  status: PhoenixZeroAlgorithmStatus;
  introducedInProofVersion: 1 | 2;
  notes: string;
};

export const PHOENIX_ZERO_SIGNATURE_ALGORITHMS: Record<
  PhoenixZeroSignatureAlgId,
  PhoenixZeroAlgorithmDescriptor
> = {
  ed25519: {
    id: 'ed25519',
    name: 'Ed25519 (RFC 8032)',
    kind: 'signature',
    quantumResistant: false,
    publicKeyBytes: 32,
    privateKeyBytes: 32,
    signatureBytes: 64,
    status: 'current',
    introducedInProofVersion: 1,
    notes:
      'Classical leg of the hybrid design. Broken by a cryptographically relevant quantum computer (Shor), so it must not be the only signature on long-lived proofs.'
  },
  'sphincs-plus-shake-256s': {
    id: 'sphincs-plus-shake-256s',
    name: 'SPHINCS+-SHAKE-256s-robust (hash-based, FIPS 205 family)',
    kind: 'signature',
    quantumResistant: true,
    publicKeyBytes: 64,
    privateKeyBytes: 128,
    // Measured with the `sphincs` npm package (WASM build) on 2026-12-28:
    // detached signatures are 29,794 bytes.
    signatureBytes: 29794,
    status: 'current',
    introducedInProofVersion: 2,
    notes:
      'Post-quantum leg of the hybrid design, via the `sphincs` npm package (default parameter set SPHINCS+-SHAKE-256s-robust). Signing is randomized and slow in WASM (~5s measured); verification is fast (~8ms measured). Legacy hybrid signatures tag this scheme as plain "sphincs".'
  }
};

/** Legacy identifiers used by the pre-v2 hybrid signature format. */
export const PHOENIX_ZERO_LEGACY_ALG_ALIASES: Record<string, PhoenixZeroSignatureAlgId> = {
  sphincs: 'sphincs-plus-shake-256s'
};

export function resolveSignatureAlgId(id: string): PhoenixZeroSignatureAlgId | undefined {
  if (id in PHOENIX_ZERO_SIGNATURE_ALGORITHMS) return id as PhoenixZeroSignatureAlgId;
  return PHOENIX_ZERO_LEGACY_ALG_ALIASES[id];
}

export function getSignatureAlgorithm(
  id: string
): PhoenixZeroAlgorithmDescriptor | undefined {
  const resolved = resolveSignatureAlgId(id);
  return resolved ? PHOENIX_ZERO_SIGNATURE_ALGORITHMS[resolved] : undefined;
}

export type PhoenixZeroProofV2Payload = {
  version: 2;
  createdAt: string;
  creatorId?: string;
  media: {
    mimeType?: string;
    byteLength: number;
  };
  features: PhoenixZeroFeatures;
};

export type PhoenixZeroProofSignature = {
  alg: PhoenixZeroSignatureAlgId | string;
  publicKeyB64Url: string;
  signatureB64Url: string;
};

export type PhoenixZeroProofV2 = PhoenixZeroProofV2Payload & {
  signatures: PhoenixZeroProofSignature[];
};

export type PhoenixZeroAnyProof = PhoenixZeroProof | PhoenixZeroProofV2;

export type PhoenixZeroVerifyPolicy = {
  /** Fail unless at least one post-quantum signature was present AND checked. */
  requirePostQuantum?: boolean;
  /** If set, only these algorithm identifiers are accepted. */
  allowAlgorithms?: string[];
};

export type PhoenixZeroSignatureCheck = {
  alg: string;
  ok: boolean;
  checked: boolean;
  quantumResistant: boolean;
  detail: string;
};

export type PhoenixZeroProofV2VerifyResult = {
  ok: boolean;
  reason?: string;
  checks: PhoenixZeroSignatureCheck[];
  postQuantumChecked: boolean;
};

export function phoenixZeroProofV2PayloadBytes(payload: PhoenixZeroProofV2Payload): Uint8Array {
  return utf8ToBytes(phoenixZeroStableStringify(payload));
}

function payloadOf(proof: PhoenixZeroProofV2): PhoenixZeroProofV2Payload {
  return {
    version: 2,
    createdAt: proof.createdAt,
    creatorId: proof.creatorId,
    media: proof.media,
    features: proof.features
  };
}

/**
 * Creates a v2 proof signed with Ed25519. Add a post-quantum signature with
 * `createHybridPhoenixZeroProofV2` from `@phoenix-zero/core/node`, or append
 * one manually with `addPhoenixZeroProofV2Signature`.
 */
export function createPhoenixZeroProofV2(params: {
  videoBytes: Uint8Array;
  keyPair: PhoenixZeroKeyPair;
  creatorId?: string;
  mimeType?: string;
  createdAt?: string;
}): PhoenixZeroProofV2 {
  const payload: PhoenixZeroProofV2Payload = {
    version: 2,
    createdAt: params.createdAt ?? new Date().toISOString(),
    creatorId: params.creatorId,
    media: {
      mimeType: params.mimeType,
      byteLength: params.videoBytes.byteLength
    },
    features: {
      type: 'sha256',
      valueB64Url: sha256B64Url(params.videoBytes)
    }
  };

  const signatureB64Url = signPhoenixZeroPayload({
    payload,
    privateKey: params.keyPair.privateKey
  });

  return {
    ...payload,
    signatures: [
      {
        alg: 'ed25519',
        publicKeyB64Url: bytesToBase64Url(params.keyPair.publicKey),
        signatureB64Url
      }
    ]
  };
}

export function addPhoenixZeroProofV2Signature(
  proof: PhoenixZeroProofV2,
  signature: PhoenixZeroProofSignature
): PhoenixZeroProofV2 {
  if (!getSignatureAlgorithm(signature.alg)) {
    throw new Error(`Unknown signature algorithm: ${signature.alg}`);
  }
  return { ...proof, signatures: [...proof.signatures, signature] };
}

export function phoenixZeroProofV2Id(proof: PhoenixZeroProofV2): string {
  const parts = proof.signatures.flatMap((s) => [
    base64UrlToBytes(s.publicKeyB64Url),
    base64UrlToBytes(s.signatureB64Url)
  ]);
  const total = parts.reduce((n, p) => n + p.byteLength, 0);
  const buf = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    buf.set(part, offset);
    offset += part.byteLength;
  }
  return sha256B64Url(buf).slice(0, 22);
}

function fingerprintCheck(
  videoBytes: Uint8Array,
  proof: PhoenixZeroProofV2
): string | undefined {
  if (proof.features?.type !== 'sha256') return 'Unsupported fingerprint type';
  if (sha256B64Url(videoBytes) !== proof.features.valueB64Url) {
    return 'Content fingerprint mismatch';
  }
  if (proof.media?.byteLength !== videoBytes.byteLength) {
    return 'Media byte length mismatch';
  }
  return undefined;
}

/**
 * Synchronous v2 verification. Ed25519 signatures are checked here;
 * SPHINCS+ signatures need the async verifier in `@phoenix-zero/core/node`
 * (`verifyPhoenixZeroProofV2`) and are reported as unchecked. With
 * `requirePostQuantum: true` this sync verifier therefore fails closed.
 */
export function verifyPhoenixZeroProofV2Sync(params: {
  videoBytes: Uint8Array;
  proof: PhoenixZeroProofV2;
  policy?: PhoenixZeroVerifyPolicy;
}): PhoenixZeroProofV2VerifyResult {
  const { proof } = params;
  const checks: PhoenixZeroSignatureCheck[] = [];

  if (proof.version !== 2) {
    return { ok: false, reason: 'Unsupported proof version', checks, postQuantumChecked: false };
  }
  const fpError = fingerprintCheck(params.videoBytes, proof);
  if (fpError) {
    return { ok: false, reason: fpError, checks, postQuantumChecked: false };
  }
  if (!Array.isArray(proof.signatures) || proof.signatures.length === 0) {
    return { ok: false, reason: 'Proof carries no signatures', checks, postQuantumChecked: false };
  }

  const payload = payloadOf(proof);
  for (const sig of proof.signatures) {
    const descriptor = getSignatureAlgorithm(sig.alg);
    if (!descriptor) {
      checks.push({
        alg: sig.alg,
        ok: false,
        checked: false,
        quantumResistant: false,
        detail: 'Unknown algorithm identifier (fail-closed)'
      });
      continue;
    }
    if (
      params.policy?.allowAlgorithms &&
      !params.policy.allowAlgorithms.includes(descriptor.id)
    ) {
      checks.push({
        alg: descriptor.id,
        ok: false,
        checked: false,
        quantumResistant: descriptor.quantumResistant,
        detail: 'Algorithm not allowed by verifier policy'
      });
      continue;
    }
    if (descriptor.id === 'ed25519') {
      let ok = false;
      try {
        ok = verifyPhoenixZeroPayloadSignature({
          payload,
          signatureB64Url: sig.signatureB64Url,
          publicKeyB64Url: sig.publicKeyB64Url
        });
      } catch {
        ok = false;
      }
      checks.push({
        alg: descriptor.id,
        ok,
        checked: true,
        quantumResistant: false,
        detail: ok ? 'Ed25519 signature valid' : 'Invalid Ed25519 signature'
      });
    } else {
      checks.push({
        alg: descriptor.id,
        ok: false,
        checked: false,
        quantumResistant: descriptor.quantumResistant,
        detail: 'Requires the async verifier (@phoenix-zero/core/node)'
      });
    }
  }

  const postQuantumChecked = checks.some((c) => c.quantumResistant && c.checked && c.ok);
  const anyUnchecked = checks.some((c) => !c.checked && c.detail.startsWith('Requires'));
  const allCheckedOk = checks.every((c) => (c.checked ? c.ok : anyUnchecked && c.detail.startsWith('Requires')));
  const hasCheckedOk = checks.some((c) => c.checked && c.ok);

  if (!hasCheckedOk || !allCheckedOk) {
    return {
      ok: false,
      reason: 'One or more signatures failed verification',
      checks,
      postQuantumChecked
    };
  }
  if (params.policy?.requirePostQuantum && !postQuantumChecked) {
    return {
      ok: false,
      reason: 'Post-quantum signature required but not checked (use the async verifier)',
      checks,
      postQuantumChecked
    };
  }
  return { ok: true, checks, postQuantumChecked };
}

/** Verifies a v1 or v2 proof synchronously (see v2 sync caveats above). */
export function verifyPhoenixZeroProofAnySync(params: {
  videoBytes: Uint8Array;
  proof: PhoenixZeroAnyProof;
  policy?: PhoenixZeroVerifyPolicy;
}): PhoenixZeroProofV2VerifyResult {
  if (params.proof.version === 1) {
    if (params.policy?.requirePostQuantum) {
      return {
        ok: false,
        reason: 'v1 proofs carry no post-quantum signature',
        checks: [],
        postQuantumChecked: false
      };
    }
    const res = verifyPhoenixZeroProof({
      videoBytes: params.videoBytes,
      proof: params.proof
    });
    return {
      ok: res.ok,
      reason: res.ok ? undefined : res.reason,
      checks: [
        {
          alg: 'ed25519',
          ok: res.ok,
          checked: true,
          quantumResistant: false,
          detail: res.ok ? 'Ed25519 signature valid (v1 proof)' : res.reason
        }
      ],
      postQuantumChecked: false
    };
  }
  return verifyPhoenixZeroProofV2Sync({
    videoBytes: params.videoBytes,
    proof: params.proof,
    policy: params.policy
  });
}
