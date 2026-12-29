import {
  addPhoenixZeroProofV2Signature,
  createPhoenixZeroProofV2,
  getSignatureAlgorithm,
  phoenixZeroProofV2PayloadBytes,
  type PhoenixZeroProofV2,
  type PhoenixZeroProofV2VerifyResult,
  type PhoenixZeroSignatureCheck,
  type PhoenixZeroVerifyPolicy
} from '../algorithms';
import {
  base64UrlToBytes,
  bytesToBase64Url,
  sha256B64Url,
  verifyPhoenixZeroPayloadSignature,
  type PhoenixZeroKeyPair
} from '../core';
import { sphincsAvailable, sphincsSign, sphincsVerify, type PqKeyPair } from './pq-sphincs';

/**
 * Hybrid (Ed25519 + SPHINCS+) v2 proofs. Both signatures cover the exact
 * same payload bytes, so either leg can be retired later without changing
 * what the other leg attests to.
 */
export async function createHybridPhoenixZeroProofV2(params: {
  videoBytes: Uint8Array;
  ed25519KeyPair: PhoenixZeroKeyPair;
  sphincsKeyPair: PqKeyPair;
  creatorId?: string;
  mimeType?: string;
  createdAt?: string;
}): Promise<PhoenixZeroProofV2> {
  const proof = createPhoenixZeroProofV2({
    videoBytes: params.videoBytes,
    keyPair: params.ed25519KeyPair,
    creatorId: params.creatorId,
    mimeType: params.mimeType,
    createdAt: params.createdAt
  });

  const payloadBytes = phoenixZeroProofV2PayloadBytes({
    version: 2,
    createdAt: proof.createdAt,
    creatorId: proof.creatorId,
    media: proof.media,
    features: proof.features
  });
  const pqSignature = await sphincsSign({
    message: payloadBytes,
    privateKey: params.sphincsKeyPair.privateKey
  });

  return addPhoenixZeroProofV2Signature(proof, {
    alg: 'sphincs-plus-shake-256s',
    publicKeyB64Url: bytesToBase64Url(params.sphincsKeyPair.publicKey),
    signatureB64Url: bytesToBase64Url(pqSignature)
  });
}

/**
 * Full async v2 verification: every signature is checked, unknown
 * algorithms fail closed, and `requirePostQuantum` demands at least one
 * checked post-quantum signature.
 */
export async function verifyPhoenixZeroProofV2(params: {
  videoBytes: Uint8Array;
  proof: PhoenixZeroProofV2;
  policy?: PhoenixZeroVerifyPolicy;
}): Promise<PhoenixZeroProofV2VerifyResult> {
  const { proof } = params;
  const checks: PhoenixZeroSignatureCheck[] = [];

  if (proof.version !== 2) {
    return { ok: false, reason: 'Unsupported proof version', checks, postQuantumChecked: false };
  }
  if (proof.features?.type !== 'sha256') {
    return { ok: false, reason: 'Unsupported fingerprint type', checks, postQuantumChecked: false };
  }
  if (sha256B64Url(params.videoBytes) !== proof.features.valueB64Url) {
    return { ok: false, reason: 'Content fingerprint mismatch', checks, postQuantumChecked: false };
  }
  if (proof.media?.byteLength !== params.videoBytes.byteLength) {
    return { ok: false, reason: 'Media byte length mismatch', checks, postQuantumChecked: false };
  }
  if (!Array.isArray(proof.signatures) || proof.signatures.length === 0) {
    return { ok: false, reason: 'Proof carries no signatures', checks, postQuantumChecked: false };
  }

  const payload = {
    version: 2 as const,
    createdAt: proof.createdAt,
    creatorId: proof.creatorId,
    media: proof.media,
    features: proof.features
  };
  const payloadBytes = phoenixZeroProofV2PayloadBytes(payload);
  const pqAvailable = await sphincsAvailable();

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
    } else if (!pqAvailable) {
      checks.push({
        alg: descriptor.id,
        ok: false,
        checked: false,
        quantumResistant: true,
        detail: 'SPHINCS+ module unavailable (install the `sphincs` package)'
      });
    } else {
      let ok = false;
      try {
        ok = await sphincsVerify({
          message: payloadBytes,
          signature: base64UrlToBytes(sig.signatureB64Url),
          publicKey: base64UrlToBytes(sig.publicKeyB64Url)
        });
      } catch {
        ok = false;
      }
      checks.push({
        alg: descriptor.id,
        ok,
        checked: true,
        quantumResistant: true,
        detail: ok ? 'SPHINCS+ signature valid' : 'Invalid SPHINCS+ signature'
      });
    }
  }

  const postQuantumChecked = checks.some((c) => c.quantumResistant && c.checked && c.ok);
  const allOk = checks.every((c) => c.checked && c.ok);
  if (!allOk) {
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
      reason: 'Post-quantum signature required by policy but none present',
      checks,
      postQuantumChecked
    };
  }
  return { ok: true, checks, postQuantumChecked };
}
