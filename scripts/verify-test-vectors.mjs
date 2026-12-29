#!/usr/bin/env node
/**
 * Third-party verification of the public Phoenix Zero test vectors.
 *
 * Deliberately independent of the Phoenix Zero codebase: Ed25519 and
 * SHA-256 use Node's built-in crypto, SPHINCS+ uses the public `sphincs`
 * npm package. If this script passes, the published vectors are valid
 * without trusting any Phoenix Zero code.
 *
 * Usage: node scripts/verify-test-vectors.mjs [path-to-vectors.json]
 * Exit code 0 = every vector verified, 1 = at least one failure.
 */
import { createHash, createPublicKey, verify as cryptoVerify } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vectorsPath =
  process.argv[2] ?? join(root, 'docs', 'test-vectors', 'phoenix-zero-vectors.json');

const b64urlToBytes = (s) => Buffer.from(s, 'base64url');
// Phoenix Zero emits padded base64url (with '='), unlike Node's default.
const bytesToB64url = (b) => {
  const s = Buffer.from(b).toString('base64url');
  return s + '='.repeat((4 - (s.length % 4)) % 4);
};

// Same canonical JSON Phoenix Zero signs: sorted keys, no whitespace,
// undefined fields dropped. Reimplemented here on purpose.
function stableStringify(value) {
  if (value === null) return 'null';
  const t = typeof value;
  if (t === 'number' || t === 'boolean' || t === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (t === 'object') {
    const keys = Object.keys(value).sort();
    const items = keys
      .filter((k) => value[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`);
    return `{${items.join(',')}}`;
  }
  return JSON.stringify(value);
}

function ed25519Verify(messageBytes, signatureB64Url, publicKeyB64Url) {
  // Wrap the raw 32-byte key in an SPKI DER envelope for Node crypto.
  const spkiPrefix = Buffer.from('302a300506032b6570032100', 'hex');
  const keyObject = createPublicKey({
    key: Buffer.concat([spkiPrefix, b64urlToBytes(publicKeyB64Url)]),
    format: 'der',
    type: 'spki'
  });
  return cryptoVerify(null, messageBytes, keyObject, b64urlToBytes(signatureB64Url));
}

let failures = 0;
function check(name, ok) {
  console.log(`${ok ? 'ok' : 'FAIL'} - ${name}`);
  if (!ok) failures += 1;
}

async function main() {
  const vectors = JSON.parse(await readFile(vectorsPath, 'utf8'));
  console.log(`Vectors: ${vectorsPath} (${vectors.format})`);

  const mediaBytes = Buffer.from(vectors.media.utf8, 'utf8');
  check(
    'media sha256 fingerprint',
    bytesToB64url(createHash('sha256').update(mediaBytes).digest()) ===
      vectors.media.sha256B64Url
  );

  const payloadBytes = Buffer.from(
    stableStringify(vectors.ed25519.payload),
    'utf8'
  );
  check(
    'ed25519 payload canonical form',
    payloadBytes.toString('utf8') === vectors.ed25519.payloadStableStringify
  );
  check(
    'ed25519 payload signature',
    ed25519Verify(
      payloadBytes,
      vectors.ed25519.payloadSignatureB64Url,
      vectors.ed25519.publicKeyB64Url
    )
  );
  check(
    'ed25519 rejects tampered payload',
    !ed25519Verify(
      Buffer.from(stableStringify({ ...vectors.ed25519.payload, n: 43 }), 'utf8'),
      vectors.ed25519.payloadSignatureB64Url,
      vectors.ed25519.publicKeyB64Url
    )
  );

  let sphincs = null;
  try {
    const mod = await import('sphincs');
    sphincs = (mod.default ?? mod).sphincs;
  } catch {
    console.log('skip - sphincs package not installed (npm i sphincs)');
  }
  if (sphincs) {
    const msg = Buffer.from(vectors.sphincs.messageUtf8, 'utf8');
    check(
      'sphincs+ signature',
      await sphincs.verifyDetached(
        b64urlToBytes(vectors.sphincs.signatureB64Url),
        msg,
        b64urlToBytes(vectors.sphincs.publicKeyB64Url)
      )
    );
    check(
      'sphincs+ rejects tampered message',
      !(await sphincs.verifyDetached(
        b64urlToBytes(vectors.sphincs.signatureB64Url),
        Buffer.from(vectors.sphincs.messageUtf8 + 'x', 'utf8'),
        b64urlToBytes(vectors.sphincs.publicKeyB64Url)
      ))
    );
  }

  const v1 = vectors.proofV1.proof;
  const { signatureB64Url: v1Sig, ...v1Payload } = v1;
  check(
    'proof v1 fingerprint matches media',
    v1.features.valueB64Url === vectors.media.sha256B64Url
  );
  check(
    'proof v1 ed25519 signature',
    ed25519Verify(
      Buffer.from(stableStringify(v1Payload), 'utf8'),
      v1Sig,
      v1.signerPublicKeyB64Url
    )
  );

  const v2 = vectors.proofV2Hybrid.proof;
  const { signatures, ...v2Payload } = v2;
  const v2PayloadBytes = Buffer.from(stableStringify(v2Payload), 'utf8');
  check(
    'proof v2 fingerprint matches media',
    v2.features.valueB64Url === vectors.media.sha256B64Url
  );
  for (const sig of signatures) {
    if (sig.alg === 'ed25519') {
      check(
        'proof v2 ed25519 signature',
        ed25519Verify(v2PayloadBytes, sig.signatureB64Url, sig.publicKeyB64Url)
      );
    } else if (sig.alg === 'sphincs-plus-shake-256s' && sphincs) {
      check(
        'proof v2 sphincs+ signature',
        await sphincs.verifyDetached(
          b64urlToBytes(sig.signatureB64Url),
          v2PayloadBytes,
          b64urlToBytes(sig.publicKeyB64Url)
        )
      );
    } else {
      check(`proof v2 signature alg ${sig.alg} recognized`, false);
    }
  }

  if (failures > 0) {
    console.error(`FAIL (${failures} vector checks failed)`);
    process.exit(1);
  }
  console.log('OK (all test vectors verified)');
}

main().catch((e) => {
  console.error('FAIL:', e);
  process.exit(1);
});
