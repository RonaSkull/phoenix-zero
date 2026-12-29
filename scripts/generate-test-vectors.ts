/**
 * Maintainer-only: regenerates docs/test-vectors/phoenix-zero-vectors.json.
 *
 * The keys in the vector file are throwaway test keys, published on purpose
 * so third parties can reproduce and verify every vector. NEVER use them
 * to sign anything real. Regenerating replaces the keys and signatures;
 * only do it when the proof format changes, and say so in the commit.
 *
 * SPHINCS+ signing is randomized, so the SPHINCS+ vectors are
 * verify-vectors: message + public key + a valid signature.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  bytesToBase64Url,
  createPhoenixZeroProof,
  ed25519KeyPairFromPrivateKey,
  phoenixZeroProofId,
  phoenixZeroProofV2Id,
  phoenixZeroStableStringify,
  sha256B64Url,
  signPhoenixZeroPayload
} from '@phoenix-zero/core';
import {
  createHybridPhoenixZeroProofV2,
  generateSphincsKeyPair,
  sphincsSign
} from '@phoenix-zero/core/node';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outFile = join(root, 'docs', 'test-vectors', 'phoenix-zero-vectors.json');

// Fixed, published, throwaway Ed25519 test seed (bytes 0..31). Deterministic
// signatures make the Ed25519 vectors fully reproducible.
const edSeed = new Uint8Array(32).map((_, i) => i);
const edKeyPair = ed25519KeyPairFromPrivateKey(edSeed);

const mediaBytes = new TextEncoder().encode(
  'phoenix-zero test vector media bytes v1 - not a real video'
);

async function main() {
  const payload = { hello: 'phoenix-zero', n: 42, purpose: 'test-vector' };
  const payloadSignature = signPhoenixZeroPayload({
    payload,
    privateKey: edKeyPair.privateKey
  });

  const proofV1 = createPhoenixZeroProof({
    videoBytes: mediaBytes,
    keyPair: edKeyPair,
    creatorId: '@test-vector',
    mimeType: 'video/mp4'
  });
  // Pin createdAt so the fixture is stable to read; re-sign accordingly.
  const { signatureB64Url: _ignored, ...v1Payload } = proofV1;
  const v1PinnedPayload = { ...v1Payload, createdAt: '2026-12-28T00:00:00.000Z' };
  const proofV1Pinned = {
    ...v1PinnedPayload,
    signatureB64Url: signPhoenixZeroPayload({
      payload: v1PinnedPayload,
      privateKey: edKeyPair.privateKey
    })
  };

  const sphincsKeyPair = await generateSphincsKeyPair();
  const sphincsMessage = new TextEncoder().encode(
    'phoenix-zero sphincs test vector message'
  );
  const sphincsSignature = await sphincsSign({
    message: sphincsMessage,
    privateKey: sphincsKeyPair.privateKey
  });

  const proofV2Hybrid = await createHybridPhoenixZeroProofV2({
    videoBytes: mediaBytes,
    ed25519KeyPair: edKeyPair,
    sphincsKeyPair,
    creatorId: '@test-vector',
    mimeType: 'video/mp4',
    createdAt: '2026-12-28T00:00:00.000Z'
  });

  const vectors = {
    warning:
      'THROWAWAY TEST KEYS - published for verification only. Never sign real data with them.',
    generatedAt: '2026-12-28',
    format: 'phoenix-zero-test-vectors/1',
    media: {
      description: 'UTF-8 bytes the proof fixtures attest to',
      utf8: new TextDecoder().decode(mediaBytes),
      byteLength: mediaBytes.byteLength,
      sha256B64Url: sha256B64Url(mediaBytes)
    },
    ed25519: {
      alg: 'ed25519',
      privateKeySeedB64Url: bytesToBase64Url(edSeed),
      publicKeyB64Url: bytesToBase64Url(edKeyPair.publicKey),
      payload,
      payloadStableStringify: phoenixZeroStableStringify(payload),
      payloadSignatureB64Url: payloadSignature
    },
    sphincs: {
      alg: 'sphincs-plus-shake-256s',
      parameterSet: 'SPHINCS+-SHAKE-256s-robust (default of the `sphincs` npm package)',
      privateKeyB64Url: bytesToBase64Url(sphincsKeyPair.privateKey),
      publicKeyB64Url: bytesToBase64Url(sphincsKeyPair.publicKey),
      messageUtf8: new TextDecoder().decode(sphincsMessage),
      signatureB64Url: bytesToBase64Url(sphincsSignature),
      publicKeyBytes: sphincsKeyPair.publicKey.byteLength,
      privateKeyBytes: sphincsKeyPair.privateKey.byteLength,
      signatureBytes: sphincsSignature.byteLength
    },
    proofV1: {
      proof: proofV1Pinned,
      proofId: phoenixZeroProofId(proofV1Pinned)
    },
    proofV2Hybrid: {
      proof: proofV2Hybrid,
      proofId: phoenixZeroProofV2Id(proofV2Hybrid)
    }
  };

  await mkdir(dirname(outFile), { recursive: true });
  await writeFile(outFile, JSON.stringify(vectors, null, 2) + '\n', 'utf8');
  console.log('Wrote', outFile);
  console.log('proofV1 id:', vectors.proofV1.proofId);
  console.log('proofV2Hybrid id:', vectors.proofV2Hybrid.proofId);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
