import assert from 'node:assert/strict';

import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  base64UrlToBytes,
  bytesToBase64Url,
  createPhoenixZeroProof,
  createPhoenixZeroProofV2,
  decodeProofFromCompactString,
  ed25519KeyPairFromPrivateKey,
  encodeProofToCompactString,
  generateEd25519KeyPair,
  getSignatureAlgorithm,
  phoenixZeroProofId,
  phoenixZeroProofV2Id,
  phoenixZeroStableStringify,
  sha256B64Url,
  signPhoenixZeroPayload,
  verifyPhoenixZeroPayloadSignature,
  verifyPhoenixZeroProof,
  verifyPhoenixZeroProofAnySync,
  verifyPhoenixZeroProofV2Sync
} from '@phoenix-zero/core';
import { sphincsAvailable, sphincsVerify, verifyPhoenixZeroProofV2 } from '@phoenix-zero/core/node';

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}
async function checkAsync(name: string, fn: () => Promise<void>) {
  await fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

function randomBytes(len: number): Uint8Array {
  const g = globalThis as unknown as { crypto?: Crypto };
  if (!g.crypto?.getRandomValues) throw new Error('crypto.getRandomValues unavailable');
  const out = new Uint8Array(len);
  g.crypto.getRandomValues(out);
  return out;
}

async function main() {
  const keyPair = generateEd25519KeyPair();
  const videoBytes = randomBytes(4096);
  const proof = createPhoenixZeroProof({ videoBytes, keyPair, creatorId: '@test', mimeType: 'video/mp4' });

  check('keypair has 32-byte private and public keys', () => {
    assert.equal(keyPair.privateKey.length, 32);
    assert.equal(keyPair.publicKey.length, 32);
  });

  check('keypair derived from private key matches', () => {
    const derived = ed25519KeyPairFromPrivateKey(keyPair.privateKey);
    assert.deepEqual([...derived.publicKey], [...keyPair.publicKey]);
  });

  check('proofId is a non-empty stable string', () => {
    const id = phoenixZeroProofId(proof);
    assert.equal(typeof id, 'string');
    assert.ok(id.length > 0);
    assert.equal(phoenixZeroProofId(proof), id);
  });

  const compact = encodeProofToCompactString(proof);
  const decoded = decodeProofFromCompactString(compact);

  check('compact encode/decode round-trips the proof', () => {
    assert.equal(phoenixZeroProofId(decoded), phoenixZeroProofId(proof));
    assert.equal(decoded.creatorId, '@test');
  });

  check('valid proof verifies against original bytes', () => {
    const res = verifyPhoenixZeroProof({ videoBytes, proof: decoded });
    assert.equal(res.ok, true, res.ok ? '' : res.reason);
  });

  check('tampered bytes fail verification', () => {
    const tampered = new Uint8Array(videoBytes);
    tampered[0] = ((tampered[0] ?? 0) + 1) % 255;
    const res = verifyPhoenixZeroProof({ videoBytes: tampered, proof: decoded });
    assert.equal(res.ok, false);
  });

  check('proof signed by another key does not verify for these bytes', () => {
    const other = createPhoenixZeroProof({
      videoBytes: randomBytes(4096),
      keyPair: generateEd25519KeyPair(),
      creatorId: '@other',
      mimeType: 'video/mp4'
    });
    assert.equal(verifyPhoenixZeroProof({ videoBytes, proof: other }).ok, false);
  });

  check('base64url round-trips arbitrary bytes', () => {
    const bytes = randomBytes(257);
    assert.deepEqual([...base64UrlToBytes(bytesToBase64Url(bytes))], [...bytes]);
  });

  check('sha256B64Url is deterministic and input-sensitive', () => {
    const a = sha256B64Url(new Uint8Array([1, 2, 3]));
    assert.equal(sha256B64Url(new Uint8Array([1, 2, 3])), a);
    assert.notEqual(sha256B64Url(new Uint8Array([1, 2, 4])), a);
  });

  check('stable stringify ignores object key order', () => {
    assert.equal(
      phoenixZeroStableStringify({ b: 1, a: { d: 4, c: 3 } }),
      phoenixZeroStableStringify({ a: { c: 3, d: 4 }, b: 1 })
    );
  });

  check('payload signature verifies and rejects tampering', () => {
    const payload = { hello: 'world', n: 42 };
    const signature = signPhoenixZeroPayload({ payload, privateKey: keyPair.privateKey });
    assert.equal(
      verifyPhoenixZeroPayloadSignature({ payload, signatureB64Url: signature, publicKeyB64Url: bytesToBase64Url(keyPair.publicKey) }),
      true
    );
    assert.equal(
      verifyPhoenixZeroPayloadSignature({
        payload: { ...payload, n: 43 },
        signatureB64Url: signature,
        publicKeyB64Url: bytesToBase64Url(keyPair.publicKey)
      }),
      false
    );
  });

  // --- Algorithm agility: proof v2 + registry + backward compatibility ---
  const proofV2 = createPhoenixZeroProofV2({
    videoBytes,
    keyPair,
    creatorId: '@test',
    mimeType: 'video/mp4'
  });

  check('algorithm registry describes ed25519 and sphincs+', () => {
    assert.equal(getSignatureAlgorithm('ed25519')?.quantumResistant, false);
    assert.equal(getSignatureAlgorithm('sphincs-plus-shake-256s')?.quantumResistant, true);
    assert.equal(getSignatureAlgorithm('sphincs')?.id, 'sphincs-plus-shake-256s');
    assert.equal(getSignatureAlgorithm('rsa-4096'), undefined);
  });

  check('v2 proof verifies synchronously (ed25519 leg)', () => {
    const res = verifyPhoenixZeroProofV2Sync({ videoBytes, proof: proofV2 });
    assert.equal(res.ok, true, res.reason ?? '');
    assert.ok(phoenixZeroProofV2Id(proofV2).length > 0);
  });

  check('v2 proof rejects tampered bytes', () => {
    const tampered = new Uint8Array(videoBytes);
    tampered[0] = ((tampered[0] ?? 0) + 1) % 255;
    assert.equal(verifyPhoenixZeroProofV2Sync({ videoBytes: tampered, proof: proofV2 }).ok, false);
  });

  check('v2 proof with unknown algorithm fails closed', () => {
    const bogus = {
      ...proofV2,
      signatures: [
        ...proofV2.signatures,
        { alg: 'future-alg-x', publicKeyB64Url: bytesToBase64Url(keyPair.publicKey), signatureB64Url: bytesToBase64Url(new Uint8Array(64)) }
      ]
    };
    assert.equal(verifyPhoenixZeroProofV2Sync({ videoBytes, proof: bogus }).ok, false);
  });

  check('requirePostQuantum fails closed for ed25519-only and v1 proofs', () => {
    assert.equal(
      verifyPhoenixZeroProofV2Sync({ videoBytes, proof: proofV2, policy: { requirePostQuantum: true } }).ok,
      false
    );
    assert.equal(
      verifyPhoenixZeroProofAnySync({ videoBytes, proof: decoded, policy: { requirePostQuantum: true } }).ok,
      false
    );
  });

  check('v1 proof still verifies through the any-version verifier', () => {
    const res = verifyPhoenixZeroProofAnySync({ videoBytes, proof: decoded });
    assert.equal(res.ok, true, res.reason ?? '');
  });

  // --- Public test vectors (docs/test-vectors) ---
  const vectorsPath = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'docs',
    'test-vectors',
    'phoenix-zero-vectors.json'
  );
  const vectors = JSON.parse(await readFile(vectorsPath, 'utf8'));
  const vectorMedia = new TextEncoder().encode(vectors.media.utf8);

  check('published v1 vector proof verifies', () => {
    const res = verifyPhoenixZeroProof({ videoBytes: vectorMedia, proof: vectors.proofV1.proof });
    assert.equal(res.ok, true, res.ok ? '' : res.reason);
    assert.equal(phoenixZeroProofId(vectors.proofV1.proof), vectors.proofV1.proofId);
  });

  await checkAsync('published hybrid v2 vector proof verifies incl. SPHINCS+', async () => {
    if (!(await sphincsAvailable())) {
      console.log('skip - sphincs module unavailable');
      return;
    }
    const res = await verifyPhoenixZeroProofV2({
      videoBytes: vectorMedia,
      proof: vectors.proofV2Hybrid.proof,
      policy: { requirePostQuantum: true }
    });
    assert.equal(res.ok, true, res.reason ?? '');
    assert.equal(res.postQuantumChecked, true);
    assert.equal(phoenixZeroProofV2Id(vectors.proofV2Hybrid.proof), vectors.proofV2Hybrid.proofId);
  });

  await checkAsync('published SPHINCS+ vector signature verifies', async () => {
    if (!(await sphincsAvailable())) {
      console.log('skip - sphincs module unavailable');
      return;
    }
    const ok = await sphincsVerify({
      message: new TextEncoder().encode(vectors.sphincs.messageUtf8),
      signature: base64UrlToBytes(vectors.sphincs.signatureB64Url),
      publicKey: base64UrlToBytes(vectors.sphincs.publicKeyB64Url)
    });
    assert.equal(ok, true);
  });

  console.log(`OK (${passed} assertions groups passed)`);
  console.log('proofId:', phoenixZeroProofId(proof));
}

main().catch((e) => {
  console.error('FAIL:', e);
  process.exit(1);
});
